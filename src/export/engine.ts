import { t } from '../i18n';
import { parseTranscript } from '../transcript/parser';
import { legacyChapters } from '../chapters/chapters';
import { displayTime } from '../views/projection';

export type ExportFormat = 'md' | 'txt' | 'json' | 'youtube' | 'media';
export interface ExportOptions {
  format: ExportFormat;
  chapters: boolean;
  speakers: boolean;
  start: boolean;
  end: boolean;
  milliseconds: boolean;
  metadata: boolean;
  original: boolean;
  selectedChapters: readonly number[] | null;
  mediaUrl: string;
  clip: boolean;
}
export const DEFAULT_EXPORT: ExportOptions = {
  format: 'md',
  chapters: true,
  speakers: true,
  start: true,
  end: true,
  milliseconds: true,
  metadata: false,
  original: true,
  selectedChapters: null,
  mediaUrl: '',
  clip: false,
};
export interface ExportResult {
  text: string;
  extension: string;
  diagnostics: readonly string[];
}

export function exportTranscript(
  source: string,
  options: ExportOptions,
  metadata: Record<string, unknown> = {},
): ExportResult {
  const doc = parseTranscript(source);
  const chapters = doc.chapters.length
    ? doc.chapters
    : legacyChapters(source, metadata.chapters, metadata['chapter-labels']);
  const selected = options.selectedChapters;
  if (
    selected?.some(
      (start) =>
        !Number.isSafeInteger(start) || !chapters.some((chapter) => chapter.startMs === start),
    )
  )
    throw new Error(t('export.engine.selectExistingChapterStartTimes'));
  const included = (startMs: number): boolean => {
    if (selected === null) return true;
    let boundary: number | undefined;
    for (const chapter of chapters) {
      if (chapter.startMs <= startMs) boundary = chapter.startMs;
      else break;
    }
    return boundary !== undefined && selected.includes(boundary);
  };
  const segments = doc.segments.filter((segment) => included(segment.startMs));
  const chosen = chapters.filter(
    (chapter) => selected === null || selected.includes(chapter.startMs),
  );
  const diagnostics = doc.diagnostics.map((item) => item.code as string);
  const time = (ms: number): string => displayTime(ms, options.milliseconds);
  const rows = segments.map((segment) => ({
    ...(options.start ? { startMs: segment.startMs } : {}),
    ...(options.end ? { endMs: segment.endMs } : {}),
    ...(options.speakers ? { speaker: segment.speaker } : {}),
    ...(options.original
      ? { text: source.slice(segment.body.start, segment.body.end).trim() }
      : {}),
  }));
  if (options.format === 'json')
    return {
      text: JSON.stringify(
        {
          ...(options.metadata ? { metadata } : {}),
          ...(options.chapters
            ? { chapters: chosen.map(({ startMs, title }) => ({ startMs, title })) }
            : {}),
          segments: rows,
        },
        null,
        2,
      ),
      extension: 'json',
      diagnostics,
    };
  if (options.format === 'youtube') {
    const endMs = doc.segments.reduce((end, item) => Math.max(end, item.endMs), 0);
    if (
      chosen.length < 3 ||
      chosen[0]?.startMs !== 0 ||
      chosen.some(
        (chapter, i) =>
          Math.floor((chosen[i + 1]?.startMs ?? endMs) / 1000) -
            Math.floor(chapter.startMs / 1000) <
          10,
      )
    )
      diagnostics.push(t('export.engine.youTubeRequiresAtLeastThreeChaptersStarting'));
    return {
      text: chosen
        .map(
          (chapter) =>
            `${displayTime(chapter.startMs, false).replace(/^00:/, '')} ${chapter.title}`,
        )
        .join('\n'),
      extension: 'txt',
      diagnostics,
    };
  }
  if (options.format === 'media') {
    const url = new URL(options.mediaUrl);
    if (!['https:', 'http:', 'file:', 'app:'].includes(url.protocol))
      throw new Error(t('export.engine.unsupportedMediaURL'));
    return {
      text: segments
        .map((segment) => {
          const link = new URL(url.href);
          link.hash = `t=${segment.startMs / 1000}${options.clip ? `,${segment.endMs / 1000}` : ''}`;
          return link.href;
        })
        .join('\n'),
      extension: 'txt',
      diagnostics,
    };
  }
  const output: string[] = [];
  if (options.metadata && doc.frontmatter)
    output.push(`---\n${source.slice(doc.frontmatter.start, doc.frontmatter.end).trimEnd()}\n---`);
  const byStart = new Map(doc.segments.map((segment) => [segment.source.start, segment]));
  for (const block of doc.blocks) {
    if (block.kind === 'frontmatter') continue;
    if (block.kind === 'chapter') {
      const chapter = chapters.find((item) => item.source?.start === block.start);
      if (options.chapters && chapter && included(chapter.startMs))
        output.push(`## ${chapter.title}`);
      continue;
    }
    if (block.kind === 'speaker') continue;
    const segment = byStart.get(block.start);
    if (segment) {
      if (!included(segment.startMs)) continue;
      if (!doc.chapters.length && options.chapters) {
        const chapter = chosen.find((item) => item.startMs === segment.startMs);
        if (chapter) output.push(`## ${chapter.title}`);
      }
      const label = [
        options.speakers ? segment.speaker : null,
        options.start ? time(segment.startMs) : null,
        options.end ? time(segment.endMs) : null,
      ]
        .filter(Boolean)
        .join(' · ');
      output.push(
        [label, options.original ? source.slice(segment.body.start, segment.body.end).trim() : '']
          .filter(Boolean)
          .join('\n'),
      );
    } else if (options.original && selected === null)
      output.push(source.slice(block.start, block.end).trim());
  }
  return { text: output.filter(Boolean).join('\n\n'), extension: options.format, diagnostics };
}

export function exportPath(directory: string, name: string, extension: string): string {
  const parts = directory.split('/');
  if ([...directory, ...name].some((char) => char.charCodeAt(0) < 32))
    throw new Error(t('export.engine.controlCharactersAreNotAllowedInPaths'));
  if (
    !directory ||
    parts.some((part) => !part || part === '.' || part === '..' || /[\\:]/.test(part)) ||
    !/^[^/\\:]+$/.test(name) ||
    name === '.' ||
    name === '..' ||
    !['md', 'txt', 'json'].includes(extension)
  )
    throw new Error(t('export.engine.useARelativeVaultDirectoryAndA'));
  return `${directory}/${name}.${extension}`;
}
