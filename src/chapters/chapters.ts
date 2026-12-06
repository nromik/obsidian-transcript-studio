import { t } from '../i18n';
import { parseTranscript } from '../transcript/parser';

import type { Chapter } from '../transcript/parser';
export type { Chapter } from '../transcript/parser';

export interface ChapterPreview {
  readonly chapters: readonly Chapter[];
  readonly errors: readonly string[];
  readonly warnings: readonly string[];
  readonly prefixSegments: number;
}
export function previewChapters(
  source: string,
  input: string,
  options: {
    readonly nearest?: boolean;
    readonly toleranceMs?: number;
    readonly sort?: boolean;
  } = {},
): ChapterPreview {
  const document = parseTranscript(source);
  const errors = document.diagnostics
    .filter((item) => item.code !== 'overlap')
    .map((item) => t('chapters.transcript', { code: item.code }));
  const toleranceMs = options.toleranceMs ?? 1000;
  if (options.nearest && (!Number.isSafeInteger(toleranceMs) || toleranceMs < 0))
    errors.push(t('chapters.nearestToleranceMustBeANonnegativeSafe'));
  const warnings: string[] = [];
  const chapters: Chapter[] = [];
  const boundaries = new Set<number>();
  const starts = new Map<number, number>();
  for (const segment of document.segments)
    starts.set(segment.startMs, (starts.get(segment.startMs) ?? 0) + 1);
  for (const [index, line] of input.split(/\r?\n/).entries()) {
    if (!line.trim()) continue;
    const parsed = parseChapterLine(line);
    if (!parsed) {
      errors.push(t('chapters.lineNoValidTimeOrTitleFound', { line: index + 1 }));
      continue;
    }
    const { time, title } = parsed;
    if (parsed.normalized)
      warnings.push(
        t('chapters.lineFirstTimeUsedFormattingNormalized', {
          line: index + 1,
          rangeNote: parsed.range ? t('chapters.rangeEndIgnored') : '',
        }),
      );
    let startMs = time;
    if (!starts.has(time) && options.nearest) {
      const candidates = [...starts.keys()].filter(
        (start) => Math.abs(start - time) <= toleranceMs,
      );
      const distance = Math.min(...candidates.map((start) => Math.abs(start - time)));
      const closest = candidates.filter((start) => Math.abs(start - time) === distance);
      if (closest.length === 1 && closest[0] !== undefined) startMs = closest[0];
    }
    if (startMs !== time)
      warnings.push(
        t('chapters.lineMatchedTo', {
          line: index + 1,
          requested: formatTime(time),
          matched: formatTime(startMs),
        }),
      );
    if (!starts.has(startMs))
      errors.push(t('chapters.lineNoUnambiguousMatchingSegment', { line: index + 1 }));
    if ((starts.get(startMs) ?? 0) > 1)
      errors.push(t('chapters.lineDuplicateSegmentStart', { line: index + 1 }));
    if (boundaries.has(startMs))
      errors.push(t('chapters.lineDuplicateChapterBoundary', { line: index + 1 }));
    boundaries.add(startMs);
    chapters.push({ startMs, title, timestamp: formatTime(startMs) });
  }
  if (!input.trim()) errors.push(t('chapters.noChaptersSupplied'));
  if (
    !options.sort &&
    chapters.some(
      (chapter, index) => index > 0 && chapter.startMs < (chapters[index - 1]?.startMs ?? 0),
    )
  )
    errors.push(t('chapters.chapterOrderChangedExplicitlyAllowSorting'));
  if (options.sort) chapters.sort((a, b) => a.startMs - b.startMs);
  const first = chapters[0]?.startMs ?? Infinity;
  return {
    chapters,
    errors,
    warnings,
    prefixSegments: document.segments.filter((segment) => segment.startMs < first).length,
  };
}
function formatTime(ms: number): string {
  return `${String(Math.floor(ms / 3600000)).padStart(2, '0')}:${String(Math.floor(ms / 60000) % 60).padStart(2, '0')}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}.${String(ms % 1000).padStart(3, '0')}`;
}

/** Replace only the YAML envelope; the suffix after its closing delimiter is immutable. */
export function patchFrontmatter(source: string, expected: string, yaml: string): string {
  if (source !== expected) throw new Error(t('chapters.sourceChangedPreviewAgain'));
  if (/^(<{7}|={7}|>{7})( |$)/m.test(source))
    throw new Error(t('chapters.resolveGitConflictsFirst'));
  const document = parseTranscript(source);
  if (document.diagnostics.some((item) => item.code === 'unclosed-frontmatter'))
    throw new Error(t('chapters.unclosedFrontmatter'));
  const newline = source.includes('\r\n') ? '\r\n' : '\n';
  const block = document.blocks[0];
  const suffix = block?.kind === 'frontmatter' ? source.slice(block.end) : source;
  return `---${newline}${yaml.trimEnd().replace(/\r?\n/g, newline)}${newline}---${newline}${suffix}`;
}

// Prefer colon/unit timestamps over bare numbers so list indices are not mistaken for time.
const TIME_TOKEN =
  /\d+(?::\d{1,2}){1,2}(?:[.,]\d+)?|\d+(?:[.,]\d+)?\s*(?:hours?|hrs?|h|час(?:а|ов)?|ч|minutes?|mins?|m|мин(?:ут[аы]?)?|seconds?|secs?|s|сек(?:унд[аы]?)?|с)(?![\p{L}\p{N}])/iu;

function looseTime(token: string): number | null {
  const normalized = token.trim().replace(',', '.');
  const parts = normalized.split(':');
  let seconds: number;
  if (parts.length > 1) {
    if (parts.some((part, index) => index < parts.length - 1 && !/^\d+$/.test(part))) return null;
    if (parts.slice(1).some((part) => Number(part) >= 60)) return null;
    seconds = parts.reduce((total, part) => total * 60 + Number(part), 0);
  } else {
    const value = /^(\d+(?:\.\d+)?)(.*)$/.exec(normalized);
    if (!value) return null;
    const unit = value[2]?.trim() ?? '';
    const factor = /^(h|ч)/i.test(unit) ? 3600 : /^(m|мин)/i.test(unit) ? 60 : 1;
    seconds = Number(value[1]) * factor;
  }
  const ms = Math.round(seconds * 1000);
  return Number.isSafeInteger(ms) && ms >= 0 ? ms : null;
}

function parseChapterLine(
  line: string,
): { time: number; title: string; normalized: boolean; range: boolean } | null {
  const text = line.trim().replace(/^(?:(?:#{1,6}|[-+*]|\d+[.)])\s+)+/, '');
  const match = TIME_TOKEN.exec(text) ?? /\d+(?:[.,]\d+)?/.exec(text);
  if (!match) return null;
  const time = looseTime(match[0]);
  if (time === null) return null;
  let before = text.slice(0, match.index).trimEnd();
  let after = text.slice(match.index + match[0].length);
  const rangeEnd = /^\s*[-–—]\s*(\d+(?::\d{1,2}){1,2}(?:[.,]\d+)?|\d+(?:[.,]\d+)?(?:s|с)?)/i.exec(
    after,
  );
  if (rangeEnd) after = after.slice(rangeEnd[0].length);
  // Tolerate paired or incomplete wrappers without stripping punctuation in the title itself.
  before = before.replace(/[[({<«]\s*$/, '');
  after = after.replace(/^\s*[\])}>»]/, '').replace(/^\s*[-–—:|]\s*/, '');
  const title = `${before} ${after}`.trim();
  if (!title || [...title].some((char) => char.charCodeAt(0) < 32 || char.charCodeAt(0) === 127))
    return null;
  return {
    time,
    title,
    range: rangeEnd !== null,
    normalized: line.trim() !== `${formatTime(time)} ${title}`,
  };
}

export function restoreChapterImport(current: string, applied: string, original: string): string {
  if (current !== applied) throw new Error(t('chapters.sourceChangedSinceImportUndoRefusedTo'));
  return original;
}

/** The same Chapter model is used for legacy reads, heading writes and rendering. */
export function legacyChapters(source: string, value: unknown, labels?: unknown): Chapter[] {
  if (value === undefined) {
    if (labels !== undefined)
      throw new Error(t('chapters.orphanLegacyChapterLabelsRequireManualReview'));
    return [];
  }
  if (!Array.isArray(value) || !value.every((item: unknown) => typeof item === 'string'))
    throw new Error(t('chapters.legacyChaptersMustBeAListOf'));
  if (!value.length && labels === undefined) return [];
  if (labels !== undefined && (!labels || typeof labels !== 'object' || Array.isArray(labels)))
    throw new Error(t('chapters.invalidLegacyChapterLabels'));
  if (!value.length) {
    if (labels && Object.keys(labels).length)
      throw new Error(t('chapters.orphanLegacyChapterLabelsRequireManualReview'));
    return [];
  }
  const preview = previewChapters(source, value.join('\n'));
  if (preview.errors.length) throw new Error(preview.errors.join('\n'));
  const known = new Set(preview.chapters.map((chapter) => chapter.timestamp));
  if (labels && Object.keys(labels).some((key) => !known.has(key)))
    throw new Error(t('chapters.orphanLegacyChapterLabelsRequireManualReview'));
  return preview.chapters.map((chapter) => {
    const label: unknown =
      labels && typeof labels === 'object'
        ? Object.getOwnPropertyDescriptor(labels, chapter.timestamp)?.value
        : undefined;
    if (label !== undefined && typeof label !== 'string')
      throw new Error(t('chapters.invalidLegacyChapterLabel'));
    const title =
      typeof label === 'string' && label !== `${chapter.timestamp} ${chapter.title}`
        ? label.includes(chapter.title)
          ? label
          : `${chapter.title} — ${label}`
        : chapter.title;
    if (/[\r\n]/.test(title) || !title.trim())
      throw new Error(t('chapters.legacyChapterLabelMustBeANonempty'));
    return { ...chapter, title };
  });
}

export function writeChapterHeadings(
  source: string,
  chapters: readonly Chapter[],
  mode: 'replace' | 'merge' | 'clear',
): string {
  const document = parseTranscript(source);
  if (/^(<{7}|={7}|>{7})( |$)/m.test(source))
    throw new Error(t('chapters.resolveGitConflictsFirst'));
  if (mode !== 'clear' && document.diagnostics.some((item) => item.code !== 'overlap'))
    throw new Error(t('chapters.transcriptDiagnosticsBlockChapterChanges'));
  const patches: { start: number; end: number; text: string }[] = [];
  if (mode === 'replace' || mode === 'clear') {
    for (const chapter of document.chapters)
      if (chapter.source) patches.push({ ...chapter.source, text: '' });
  }
  const starts = new Map<number, (typeof document.segments)[number][]>();
  for (const segment of document.segments)
    starts.set(segment.startMs, [...(starts.get(segment.startMs) ?? []), segment]);
  const seen = new Set<number>();
  const newline = source.includes('\r\n') ? '\r\n' : '\n';
  for (const chapter of mode === 'clear' ? [] : chapters) {
    if (seen.has(chapter.startMs)) throw new Error(t('chapters.duplicateChapterBoundary'));
    seen.add(chapter.startMs);
    if (!chapter.title.trim() || /[\r\n]/.test(chapter.title))
      throw new Error(t('chapters.invalidChapterTitle'));
    const matches = starts.get(chapter.startMs) ?? [];
    const segment = matches[0];
    if (matches.length !== 1 || !segment)
      throw new Error(t('chapters.chapterRequiresAUniqueExactSegmentStart'));
    const existing = document.chapters.find((item) => item.startMs === chapter.startMs);
    if (existing && mode === 'merge') {
      if (
        existing.title !== chapter.title ||
        !existing.content ||
        segment.source.start < existing.content.start ||
        segment.source.start >= existing.content.end
      )
        throw new Error(t('chapters.markdownAndImportedChaptersConflictResolveManually'));
      continue;
    }
    const before = source.slice(Math.max(0, segment.source.start - 4), segment.source.start);
    const prefix =
      segment.source.start === 0 || before.endsWith(`${newline}${newline}`) ? '' : newline;
    patches.push({
      start: segment.source.start,
      end: segment.source.start,
      text: `${prefix}## ${formatTime(chapter.startMs)} ${chapter.title}${newline}${newline}`,
    });
  }
  let output = source;
  for (const patch of patches.sort((a, b) => b.start - a.start || b.end - a.end))
    output = output.slice(0, patch.start) + patch.text + output.slice(patch.end);
  return output;
}
