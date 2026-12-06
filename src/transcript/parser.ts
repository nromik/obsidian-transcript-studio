import { maskTimestampMarkdown, timestampTokens } from './timestamp-tokens';

export interface SourceSpan {
  readonly start: number;
  readonly end: number;
}
export interface Chapter {
  readonly startMs: number;
  readonly title: string;
  readonly timestamp: string;
  readonly source?: SourceSpan;
  readonly content?: SourceSpan;
}
export interface Segment {
  readonly source: SourceSpan;
  readonly body: SourceSpan;
  readonly startMs: number;
  readonly endMs: number;
  readonly speaker: string | null;
  readonly paragraph: number;
  readonly timestamp?: SourceSpan;
  /** False only when a start-only anchor has no usable following boundary. */
  readonly endKnown?: boolean;
}
export interface SourceBlock extends SourceSpan {
  readonly speaker?: {
    readonly name: string;
    readonly nameSource: SourceSpan;
  };
  readonly kind: 'frontmatter' | 'speaker' | 'segment' | 'chapter' | 'unknown';
}
export interface Diagnostic {
  readonly code:
    | 'invalid-range'
    | 'zero-duration'
    | 'beyond-media'
    | 'timestamp-outlier'
    | 'reversed-range'
    | 'empty-body'
    | 'duplicate-start'
    | 'overlap'
    | 'out-of-order'
    | 'unclosed-frontmatter'
    | 'conflict'
    | 'duplicate-chapter'
    | 'out-of-order-chapter';
  readonly source: SourceSpan;
}
export interface TranscriptDocument {
  readonly source: string;
  readonly blocks: readonly SourceBlock[];
  readonly segments: readonly Segment[];
  readonly chapters: readonly Chapter[];
  readonly diagnostics: readonly Diagnostic[];
  /** Raw YAML, excluding delimiters. Decode with the host YAML API at the integration boundary. */
  readonly frontmatter: SourceSpan | null;
}

/** UTF-16 offsets always refer to the original string, including its original line endings. */
export function parseTranscript(
  source: string,
  options: { readonly mediaDurationMs?: number } = {},
): TranscriptDocument {
  const masked = maskTimestampMarkdown(source);
  const lines = [...source.matchAll(/[^\n]*\n|[^\n]+$/g)].map((match) => ({
    start: match.index,
    end: match.index + match[0].length,
    text: match[0].replace(/\r?\n$/, ''),
  }));
  const blocks: SourceBlock[] = [];
  const segments: Segment[] = [];
  const chapters: Chapter[] = [];
  const chapterStarts = new Set<number>();
  const diagnostics: Diagnostic[] = [];
  let frontmatter: SourceSpan | null = null;
  let index = 0;
  if (lines[0]?.text === '---') {
    const closing = lines.findIndex((line, i) => i > 0 && /^(---|\.\.\.)$/.test(line.text));
    const end = closing < 0 ? source.length : (lines[closing]?.end ?? source.length);
    frontmatter = {
      start: lines[0].end,
      end: closing < 0 ? source.length : (lines[closing]?.start ?? source.length),
    };
    blocks.push({ kind: 'frontmatter', start: 0, end });
    if (closing < 0) diagnostics.push({ code: 'unclosed-frontmatter', source: { start: 0, end } });
    index = closing < 0 ? lines.length : closing + 1;
  }
  let speaker: string | null = null;
  let pending: {
    start: number;
    bodyStart: number;
    startMs: number;
    endMs: number;
    timestamp: SourceSpan;
    explicitEnd: boolean;
  } | null = null;
  let unknownStart = lines[index]?.start ?? source.length;
  let paragraph = 0;
  let previousStartMs = -1;

  const finish = (end: number): void => {
    if (pending) {
      const body = { start: pending.bodyStart, end };
      const span = { start: pending.start, end };
      const text = source.slice(body.start, body.end);
      segments.push({
        source: span,
        body,
        startMs: pending.startMs,
        endMs: pending.endMs,
        speaker,
        paragraph,
        timestamp: pending.timestamp,
        ...(!pending.explicitEnd ? { endKnown: false } : {}),
      });
      blocks.push({ kind: 'segment', ...span });
      if (!text.trim()) diagnostics.push({ code: 'empty-body', source: span });
      if (/\r?\n[ \t]*\r?\n$/.test(text)) paragraph++;
      pending = null;
    } else if (unknownStart < end) blocks.push({ kind: 'unknown', start: unknownStart, end });
    unknownStart = end;
  };
  for (; index < lines.length; index++) {
    const line = lines[index];
    if (!line) continue;
    const visible = masked.slice(line.start, line.start + line.text.length);
    if (/^(<{7}|={7}|>{7})( |$)/.test(visible))
      diagnostics.push({ code: 'conflict', source: { start: line.start, end: line.end } });
    if (/^(?: {4}|\t)/.test(visible)) continue;
    const chapterHeading = /^ {0,3}##[ \t]/.test(visible)
      ? /^ {0,3}##[ \t]+(\[[^\]]+\]|\([^)]+\)|\S+)[ \t]+(.+)$/.exec(line.text)
      : null;
    const token = chapterHeading?.[1] ?? '';
    const timestamp = ['[', '(', '{', '<'].includes(token[0] ?? '') ? token.slice(1, -1) : token;
    const chapterToken = timestampTokens(token)[0];
    const chapterStart =
      chapterToken?.end === token.length && !chapterToken.explicitEnd ? chapterToken.startMs : null;
    const chapterTitle = chapterHeading?.[2]?.replace(/[ \t]+#+[ \t]*$/, '').trim();
    if (chapterHeading && chapterStart !== null && chapterTitle) {
      finish(line.start);
      const span = { start: line.start, end: line.end };
      if (chapterStarts.has(chapterStart))
        diagnostics.push({ code: 'duplicate-chapter', source: span });
      if (chapterStart < (chapters[chapters.length - 1]?.startMs ?? -1))
        diagnostics.push({ code: 'out-of-order-chapter', source: span });
      chapterStarts.add(chapterStart);
      chapters.push({ startMs: chapterStart, timestamp, title: chapterTitle, source: span });
      blocks.push({ kind: 'chapter', ...span });
      unknownStart = line.end;
      paragraph++;
      continue;
    }
    const speakerMarker = /^ {0,3}\[speaker[ \t]*:/.test(visible)
      ? /^ {0,3}\[speaker[ \t]*:[ \t]*([^\]\r\n]+)\][ \t]*$/.exec(line.text)
      : null;
    const speakerName = speakerMarker?.[1]?.trim();
    if (speakerName) {
      finish(line.start);
      speaker = speakerName;
      const prefix = /^ {0,3}\[speaker[ \t]*:[ \t]*/.exec(line.text)?.[0].length ?? 0;
      const nameStart = line.start + line.text.indexOf(speakerName, prefix);
      blocks.push({
        kind: 'speaker',
        start: line.start,
        end: line.end,
        speaker: {
          name: speakerName,
          nameSource: {
            start: nameStart,
            end: nameStart + speakerName.length,
          },
        },
      });
      unknownStart = line.end;
      paragraph++;
      continue;
    }
    // Managed callouts stay opaque; ordinary blockquotes may contain transcript anchors.
    if (/^ {0,3}>[ \t]*\[!/.test(visible)) {
      finish(line.start);
      unknownStart = line.start;
      while (lines[index + 1]?.text.match(/^ {0,3}>/)) index++;
      continue;
    }
    if (/^#{1,6} /.test(visible)) {
      finish(line.start);
      unknownStart = line.start;
      continue;
    }
    for (const token of timestampTokens(visible)) {
      const span = { start: line.start + token.start, end: line.start + token.end };
      finish(span.start);
      const { startMs } = token;
      if (startMs === null || (token.explicitEnd && token.endMs === null)) {
        diagnostics.push({ code: 'invalid-range', source: span });
        continue;
      }
      const endMs = token.endMs ?? startMs;
      if (endMs < startMs) diagnostics.push({ code: 'reversed-range', source: span });
      if (token.explicitEnd && endMs === startMs)
        diagnostics.push({ code: 'zero-duration', source: span });
      if (startMs < previousStartMs) diagnostics.push({ code: 'out-of-order', source: span });
      previousStartMs = startMs;
      // Keep the canonical standalone range body boundary unchanged.
      const standalone = !line.text.slice(token.end).trim();
      pending = {
        start: span.start,
        bodyStart: standalone ? line.end : span.end,
        startMs,
        endMs,
        timestamp: span,
        explicitEnd: token.explicitEnd,
      };
    }
  }
  finish(source.length);
  const mediaDuration = options.mediaDurationMs;
  const usableMedia =
    mediaDuration !== undefined && Number.isSafeInteger(mediaDuration) && mediaDuration >= 0
      ? mediaDuration
      : undefined;
  // Nearest strictly later start in source order, without copying every remaining suffix.
  const followingStarts: number[] = [];
  for (let i = segments.length - 1; i >= 0; i--) {
    const segment = segments[i];
    if (!segment) continue;
    while ((followingStarts.at(-1) ?? Infinity) <= segment.startMs) followingStarts.pop();
    const end = followingStarts.at(-1) ?? usableMedia;
    if (segment.endKnown === false && end !== undefined && end > segment.startMs)
      segments[i] = { ...segment, endMs: end, endKnown: true };
    followingStarts.push(segment.startMs);
  }
  for (let i = 0; i < segments.length; i++) {
    const segment = segments[i];
    if (!segment) continue;
    const current = segments[i] ?? segment;
    if (usableMedia !== undefined && (current.startMs > usableMedia || current.endMs > usableMedia))
      diagnostics.push({ code: 'beyond-media', source: current.timestamp ?? current.source });
    const previous = segments[i - 1];
    const next = segments[i + 1];
    if (
      previous &&
      next &&
      current.startMs > previous.startMs &&
      current.startMs > next.startMs &&
      next.startMs >= previous.startMs
    )
      diagnostics.push({ code: 'timestamp-outlier', source: current.timestamp ?? current.source });
  }
  let lastEndMs = -1;
  for (const segment of [...segments].sort((a, b) => a.startMs - b.startMs)) {
    if (segment.endMs < segment.startMs) continue;
    if (segment.startMs < lastEndMs) diagnostics.push({ code: 'overlap', source: segment.source });
    lastEndMs = Math.max(lastEndMs, segment.endMs);
  }
  return {
    source,
    blocks,
    segments,
    diagnostics,
    frontmatter,
    chapters: chapters.map((chapter, i) => ({
      ...chapter,
      content: {
        start: chapter.source?.end ?? source.length,
        end: chapters[i + 1]?.source?.start ?? source.length,
      },
    })),
  };
}
