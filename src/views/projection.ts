import { readAnnotations } from '../annotations/reader';
import type { Annotation } from '../annotations/reader';
import { visibleAnnotations, withoutAnnotations } from '../annotations/display';
import { t } from '../i18n';
import type { SpeakerAppearance } from './speaker-appearance';
import type { TimestampAppearance } from './timestamp-appearance';
import type { Chapter } from '../transcript/parser';
import { parseTranscript } from '../transcript/parser';
import { legacyChapters } from '../chapters/chapters';

export type Profile = 'Reading' | 'Transcript' | 'Outline' | 'Chapters';
export interface ViewOptions extends Partial<TimestampAppearance>, Partial<SpeakerAppearance> {
  readonly mode: 'paragraph' | 'segment';
  readonly time: 'none' | 'start' | 'range' | 'duration';
  readonly showTimestamps?: boolean;
  readonly timestampFormat?: string;
  readonly chapterTimestamps?: boolean;
  readonly paragraphTimestamps?: boolean;
  readonly segmentTimestamps?: boolean;
  readonly annotationMode?: 'hidden' | 'markers' | 'compact' | 'expanded';
  readonly annotationCompactLayout?: boolean;
  readonly annotationObsidian?: boolean;
  readonly annotationHtml?: boolean;
  readonly annotationFootnotes?: boolean;
  readonly annotationCallouts?: boolean;
  readonly milliseconds: boolean;
  readonly speakers: boolean;
  readonly joinSentences: boolean;
  readonly collapsed: boolean;
}
export const PROFILES: Readonly<Record<Profile, ViewOptions>> = {
  Reading: {
    mode: 'paragraph',
    time: 'none',
    milliseconds: false,
    speakers: false,
    joinSentences: true,
    collapsed: false,
  },
  Transcript: {
    mode: 'segment',
    time: 'range',
    milliseconds: true,
    speakers: true,
    joinSentences: true,
    collapsed: false,
  },
  Outline: {
    mode: 'paragraph',
    time: 'none',
    milliseconds: false,
    speakers: false,
    joinSentences: true,
    collapsed: true,
  },
  Chapters: {
    mode: 'paragraph',
    time: 'start',
    milliseconds: false,
    speakers: true,
    joinSentences: true,
    collapsed: false,
  },
};
export interface ViewPart {
  readonly annotations?: readonly Annotation[];
  readonly markdown: string;
  readonly startMs: number;
  readonly endMs: number;
  readonly sourceStart: number;
  readonly timestampEndMs?: number;
  readonly bodyMarkdown?: string;
}
export interface ViewChunk {
  readonly annotations?: readonly Annotation[];
  readonly speaker?: string | null;
  readonly showSpeaker?: boolean;
  readonly parts?: readonly ViewPart[];
  readonly markdown: string;
  readonly label: string;
}
export interface ViewSection {
  readonly key: string;
  readonly title: string;
  readonly startMs?: number;
  readonly chunks: readonly ViewChunk[];
}
export interface ViewProjection {
  readonly sections: readonly ViewSection[];
  readonly warnings: readonly string[];
}

export function displayTime(ms: number, milliseconds: boolean): string {
  const seconds = Math.floor(ms / 1000);
  const time = `${String(Math.floor(seconds / 3600)).padStart(2, '0')}:${String(Math.floor(seconds / 60) % 60).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
  return milliseconds ? `${time}.${String(ms % 1000).padStart(3, '0')}` : time;
}

export function formatDisplayTime(ms: number, milliseconds: boolean, format?: string): string {
  const seconds = Math.floor(ms / 1000);
  if (format === undefined) format = milliseconds ? 'hh:mm:ss.fff' : 'hh:mm:ss';
  format = format.replace(/SSS/g, 'fff');
  const hasHours = /h/.test(format.replace(/\\[\s\S]|\[[^\]]*\]/g, ''));
  const values: Record<string, number> = {
    h: Math.floor(seconds / 3600),
    m: hasHours ? Math.floor(seconds / 60) % 60 : Math.floor(seconds / 60),
    s: seconds % 60,
  };
  const fraction = String(ms % 1000).padStart(3, '0');
  const result = format.replace(
    /\\[\s\S]|\[([^\]]*)\]|[.,]?f{1,7}|hh|mm|ss|h|m|s/g,
    (token, literal: string | undefined) => {
      if (token.startsWith('\\')) return token.slice(1);
      if (literal !== undefined) return literal;
      if (token.includes('f')) {
        const separator = token.startsWith('.') || token.startsWith(',') ? token[0] : '';
        const digits = token.replace(/[.,]/, '').length;
        return separator + fraction.padEnd(digits, '0').slice(0, digits);
      }
      return String(values[token[0] ?? ''] ?? 0).padStart(token.length, '0');
    },
  );
  return result;
}

export function timestampsVisible(options: ViewOptions): boolean {
  return options.showTimestamps ?? options.time !== 'none';
}

/** Display projection only; every string comes from a snapshot and no source is written. */
export function projectTranscript(
  source: string,
  chapters: unknown,
  options: ViewOptions,
  chapterLabels?: unknown,
): ViewProjection {
  const document = parseTranscript(source);
  const annotations = readAnnotations(document);
  const warnings = document.diagnostics.map((item) =>
    t('view.warningAt', { code: item.code, offset: item.source.start }),
  );
  const boundaries = new Map<number, { title: string; key: string; startMs: number }>();
  if (document.chapters.length) {
    for (const chapter of document.chapters)
      if (chapter.source)
        boundaries.set(chapter.source.start, {
          title: chapter.title,
          key: String(chapter.startMs),
          startMs: chapter.startMs,
        });
    if (chapters !== undefined)
      warnings.push(t('projection.markdownChaptersTakePrecedenceOverYAMLChapter'));
  } else {
    let legacy: readonly Chapter[] = [];
    try {
      legacy = legacyChapters(source, chapters, chapterLabels);
    } catch (error) {
      warnings.push(String(error));
      if (chapterLabels !== undefined) {
        try {
          legacy = legacyChapters(source, chapters);
        } catch {
          /* Chapter errors already reported above. */
        }
      }
    }
    for (const chapter of legacy) {
      const segment = document.segments.find((item) => item.startMs === chapter.startMs);
      if (segment)
        boundaries.set(segment.source.start, {
          title: chapter.title,
          key: String(chapter.startMs),
          startMs: chapter.startMs,
        });
    }
  }

  const sections: { key: string; title: string; startMs?: number; chunks: ViewChunk[] }[] = [];
  let section: (typeof sections)[number] = {
    key: 'prefix',
    title: boundaries.size ? t('projection.unassigned') : t('ui.transcript'),
    chunks: [],
  };
  sections.push(section);
  const byStart = new Map(document.segments.map((segment) => [segment.source.start, segment]));
  let previousParagraph = -1;
  let previousSpeaker: string | null = null;
  let explicitSpeaker = false;
  let displayedSpeaker: string | null = null;
  for (const block of document.blocks) {
    if (block.kind === 'speaker') explicitSpeaker = true;
    if (block.kind === 'frontmatter' || block.kind === 'speaker') continue;
    const boundary = boundaries.get(block.start);
    if (boundary) {
      section = { ...boundary, chunks: [] };
      sections.push(section);
      previousParagraph = -1;
      if (options.repeatSpeakerAtChapterStart ?? true) displayedSpeaker = null;
    }
    if (block.kind === 'chapter') continue;
    const segment = byStart.get(block.start);
    if (!segment) {
      const markdown = withoutAnnotations(source, block, annotations);
      const blockAnnotations = visibleAnnotations(
        annotations.filter(
          (note) =>
            note.segmentStart === null &&
            note.body.start >= block.start &&
            note.source.end <= block.end,
        ),
        options,
      );
      if (markdown.trim() || blockAnnotations.length) {
        section.chunks.push({
          annotations: blockAnnotations,
          markdown: markdown.trim() ? markdown : '',
          label: '',
        });
        previousParagraph = -1;
      }
      continue;
    }
    const paragraphStart =
      previousParagraph !== segment.paragraph || previousSpeaker !== segment.speaker;
    const showTime =
      timestampsVisible(options) &&
      ((options.segmentTimestamps ?? true) ||
        ((options.paragraphTimestamps ?? false) && paragraphStart));
    const inlineTime = options.mode === 'paragraph' && showTime;
    let endMs = segment.endMs;
    if (!(options.segmentTimestamps ?? true) && paragraphStart) {
      const index = document.segments.indexOf(segment);
      for (let i = index + 1; i < document.segments.length; i++) {
        const next = document.segments[i];
        if (
          !next ||
          next.paragraph !== segment.paragraph ||
          next.speaker !== segment.speaker ||
          [...boundaries.keys()].some(
            (start) => start > segment.source.start && start <= next.source.start,
          )
        )
          break;
        endMs = next.endMs;
      }
    }
    let time = '';
    if (showTime) {
      const format = (ms: number): string =>
        formatDisplayTime(ms, options.milliseconds, options.timestampFormat);
      time = format(options.time === 'duration' ? endMs - segment.startMs : segment.startMs);
      if (options.time === 'range') time += `–${format(endMs)}`;
    }
    const label = [options.speakers ? segment.speaker : null, inlineTime ? null : time]
      .filter(Boolean)
      .join(' · ');
    const body = withoutAnnotations(source, segment.body, annotations);
    // A timestamp before a Markdown block needs its own paragraph to preserve block syntax.
    const markdown = inlineTime
      ? `(${time.replace(/[\\`*_{}[\]()<>!|]/g, '\\$&')})${MARKDOWN_BLOCK.test(body) ? '\n\n' : ' '}${body}`
      : body;
    const part = {
      markdown,
      startMs: segment.startMs,
      endMs: segment.endMs,
      sourceStart: segment.source.start,
      ...(showTime ? { timestampEndMs: endMs } : {}),
      bodyMarkdown: body,
      annotations: visibleAnnotations(
        annotations.filter((note) => note.segmentStart === segment.source.start),
        options,
      ),
    };
    const last = section.chunks[section.chunks.length - 1];
    if (
      options.mode === 'paragraph' &&
      previousParagraph === segment.paragraph &&
      previousSpeaker === segment.speaker &&
      last
    ) {
      section.chunks[section.chunks.length - 1] = {
        label: last.label,
        speaker: last.speaker ?? null,
        showSpeaker: last.showSpeaker ?? false,
        parts: [...(last.parts ?? []), part],
        markdown: joinSegmentText(last.markdown, markdown, options.joinSentences),
      };
    } else
      section.chunks.push({
        markdown,
        speaker: segment.speaker,
        showSpeaker:
          options.speakerDisplayMode === 'markdown'
            ? explicitSpeaker
            : options.speakerDisplayMode === 'paragraph'
              ? paragraphStart
              : displayedSpeaker !== segment.speaker,
        label,
        parts: [part],
      });
    explicitSpeaker = false;
    displayedSpeaker = segment.speaker;
    previousParagraph = segment.paragraph;
    previousSpeaker = segment.speaker;
  }
  return {
    sections: sections.filter((item) => item.chunks.length || item.key !== 'prefix'),
    warnings,
  };
}

const MARKDOWN_BLOCK =
  /^(?: {4}|\t| {0,3}(?:[`~]{3}|#{1,6}(?: |$)|>|[-+*] |\d+[.)] |[-*_]{3,}\s*$))/m;

/** Join only segment boundaries; explicit Markdown blocks and internal line breaks stay intact. */
function joinSegmentText(left: string, right: string, join: boolean): string {
  const hardBreak = /(?: {2,}|\\)\r?\n$/.test(left);
  const separator =
    join && !hardBreak && !MARKDOWN_BLOCK.test(left) && !MARKDOWN_BLOCK.test(right) ? ' ' : '\n';
  return separator === ' '
    ? `${left.trimEnd()} ${right.trimStart()}`
    : `${left.replace(/\r?\n$/, '')}\n${right}`;
}

export interface SavedProfile {
  readonly name: string;
  readonly options: ViewOptions;
}
export function readProfiles(value: unknown): SavedProfile[] {
  if (!Array.isArray(value)) return [];
  const result: SavedProfile[] = [];
  const items: readonly unknown[] = value;
  for (const item of items) {
    if (
      !item ||
      typeof item !== 'object' ||
      !('name' in item) ||
      typeof item.name !== 'string' ||
      !item.name.trim() ||
      item.name.length > 80 ||
      Object.hasOwn(PROFILES, item.name) ||
      result.some((profile) => profile.name === item.name) ||
      !('options' in item)
    )
      continue;
    const options = item.options;
    if (
      !options ||
      typeof options !== 'object' ||
      !('mode' in options) ||
      !('time' in options) ||
      !('speakers' in options) ||
      !('milliseconds' in options) ||
      !('joinSentences' in options) ||
      !('collapsed' in options)
    )
      continue;
    if (
      (options.mode !== 'paragraph' && options.mode !== 'segment') ||
      (options.time !== 'none' && options.time !== 'start' && options.time !== 'range') ||
      typeof options.speakers !== 'boolean' ||
      typeof options.milliseconds !== 'boolean' ||
      typeof options.joinSentences !== 'boolean' ||
      typeof options.collapsed !== 'boolean'
    )
      continue;
    result.push({
      name: item.name,
      options: {
        mode: options.mode,
        time: options.time,
        speakers: options.speakers,
        milliseconds: options.milliseconds,
        joinSentences: options.joinSentences,
        collapsed: options.collapsed,
        ...('annotationMode' in options &&
        (options.annotationMode === 'hidden' ||
          options.annotationMode === 'markers' ||
          options.annotationMode === 'compact' ||
          options.annotationMode === 'expanded')
          ? { annotationMode: options.annotationMode }
          : {}),
        ...('annotationCompactLayout' in options &&
        typeof options.annotationCompactLayout === 'boolean'
          ? { annotationCompactLayout: options.annotationCompactLayout }
          : {}),
        ...('annotationObsidian' in options && typeof options.annotationObsidian === 'boolean'
          ? { annotationObsidian: options.annotationObsidian }
          : {}),
        ...('annotationHtml' in options && typeof options.annotationHtml === 'boolean'
          ? { annotationHtml: options.annotationHtml }
          : {}),
        ...('annotationFootnotes' in options && typeof options.annotationFootnotes === 'boolean'
          ? { annotationFootnotes: options.annotationFootnotes }
          : {}),
        ...('annotationCallouts' in options && typeof options.annotationCallouts === 'boolean'
          ? { annotationCallouts: options.annotationCallouts }
          : {}),
      },
    });
  }
  return result;
}
