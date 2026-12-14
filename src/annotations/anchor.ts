import { maskTimestampMarkdown } from '../transcript/timestamp-tokens';
import { markdownSelectionSpan } from './markdown-selection';
import type { Segment, SourceSpan, TranscriptDocument } from '../transcript/parser';

export interface AnnotationIdentity {
  readonly id: string;
  readonly authorId: string;
  readonly displayName: string;
  readonly createdAt: string;
}

export interface AnnotationAnchor {
  readonly [key: string]: unknown;
  readonly version: 1;
  readonly startMs: number;
  readonly start: number;
  readonly end: number;
  readonly quote: string;
  readonly prefix: string;
  readonly suffix: string;
}

export function readAnchor(json: string): AnnotationAnchor | null {
  let value: unknown;
  try {
    value = JSON.parse(json);
  } catch {
    return null;
  }
  if (!value || typeof value !== 'object') return null;
  const get = (key: string): unknown => Reflect.get(value, key);
  const startMs = get('startMs');
  const start = get('start');
  const end = get('end');
  const quote = get('quote');
  const prefix = get('prefix');
  const suffix = get('suffix');
  if (
    get('version') !== 1 ||
    typeof startMs !== 'number' ||
    !Number.isSafeInteger(startMs) ||
    startMs < 0 ||
    typeof start !== 'number' ||
    !Number.isSafeInteger(start) ||
    start < 0 ||
    typeof end !== 'number' ||
    !Number.isSafeInteger(end) ||
    end <= start ||
    typeof quote !== 'string' ||
    !quote ||
    quote.length !== end - start ||
    typeof prefix !== 'string' ||
    prefix.length > 32 ||
    typeof suffix !== 'string' ||
    suffix.length > 32
  )
    return null;
  if (
    ['id', 'authorId', 'displayName', 'createdAt', 'editedAt'].some((key) =>
      Object.hasOwn(value, key),
    )
  ) {
    const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (
      typeof get('id') !== 'string' ||
      !uuid.test(String(get('id'))) ||
      typeof get('authorId') !== 'string' ||
      !uuid.test(String(get('authorId'))) ||
      typeof get('displayName') !== 'string' ||
      String(get('displayName')).length > 200 ||
      typeof get('createdAt') !== 'string' ||
      !Number.isFinite(Date.parse(String(get('createdAt')))) ||
      (Object.hasOwn(value, 'editedAt') &&
        (typeof get('editedAt') !== 'string' ||
          !Number.isFinite(Date.parse(String(get('editedAt'))))))
    )
      return null;
  }
  return { ...value, version: 1, startMs, start, end, quote, prefix, suffix };
}

export function anchorQuote(anchor: AnnotationAnchor): string {
  return typeof anchor.displayQuote === 'string' ? anchor.displayQuote : anchor.quote;
}

export function anchorMetadata(anchor: AnnotationAnchor): string {
  // Encode comment delimiters and Markdown punctuation without changing the JSON value.
  const json = JSON.stringify(anchor).replace(
    /[<>&%[\]-]/g,
    (char) => `\\u${char.charCodeAt(0).toString(16).padStart(4, '0')}`,
  );
  return `<!-- ts-annotation-anchor: ${json} -->`;
}

function sourceContext(
  source: string,
  start: number,
  end: number,
  excluded: readonly SourceSpan[],
): string {
  let result = '';
  let cursor = start;
  for (const span of excluded) {
    if (span.end <= cursor || span.start >= end) continue;
    result += source.slice(cursor, Math.max(cursor, span.start));
    cursor = Math.min(end, span.end);
  }
  return result + source.slice(cursor, end);
}

export function captureAnchor(
  source: string,
  segment: Segment,
  span: SourceSpan,
  excluded: readonly SourceSpan[] = [],
): AnnotationAnchor | null {
  if (span.start < segment.body.start || span.end > segment.body.end || span.end <= span.start)
    return null;
  if (excluded.some((item) => span.start < item.end && span.end > item.start)) return null;
  const quote = source.slice(span.start, span.end);
  if (!quote.trim()) return null;
  return {
    version: 1,
    startMs: segment.startMs,
    start: span.start - segment.body.start,
    end: span.end - segment.body.start,
    quote,
    prefix: sourceContext(source, segment.body.start, span.start, excluded).slice(-32).trimStart(),
    suffix: sourceContext(source, span.end, segment.body.end, excluded).slice(0, 32).trimEnd(),
  };
}

export function resolveAnchor(
  document: TranscriptDocument,
  anchor: AnnotationAnchor,
  excluded: readonly SourceSpan[] = [],
): SourceSpan | null {
  const matches = document.segments.filter((segment) => segment.startMs === anchor.startMs);
  const segment = matches.length === 1 ? matches[0] : undefined;
  if (!segment) return null;
  if (anchor.scope === 'segment') return segment.body;
  const body = document.source.slice(segment.body.start, segment.body.end);
  const context = (start: number, end: number): string =>
    sourceContext(document.source, start, end, excluded);
  const candidates: SourceSpan[] = [];
  for (
    let offset = body.indexOf(anchor.quote);
    offset >= 0;
    offset = body.indexOf(anchor.quote, offset + 1)
  ) {
    if (
      (anchor.prefix &&
        !context(segment.body.start, segment.body.start + offset).endsWith(anchor.prefix)) ||
      (anchor.suffix &&
        !context(segment.body.start + offset + anchor.quote.length, segment.body.end).startsWith(
          anchor.suffix,
        ))
    )
      continue;
    if (
      excluded.some(
        (span) =>
          segment.body.start + offset < span.end &&
          segment.body.start + offset + anchor.quote.length > span.start,
      )
    )
      continue;
    candidates.push({
      start: segment.body.start + offset,
      end: segment.body.start + offset + anchor.quote.length,
    });
  }
  return candidates.length === 1 ? (candidates[0] ?? null) : null;
}

/** Matching occurrence counts prevent Markdown syntax or hidden content from shifting the target. */
export function selectionSpan(
  source: string,
  segment: Segment,
  rendered: string,
  from: number,
  to: number,
  excluded: readonly SourceSpan[],
): (SourceSpan & { readonly insertionOffset?: number }) | null {
  if (from < 0 || to <= from || to > rendered.length) return null;
  const mapped = markdownSelectionSpan(source, segment, rendered, from, to, excluded);
  if (mapped) return mapped;
  const quote = rendered.slice(from, to);
  const positions = (text: string): number[] => {
    const result: number[] = [];
    for (let at = text.indexOf(quote); at >= 0; at = text.indexOf(quote, at + 1)) result.push(at);
    return result;
  };
  const visible = positions(rendered);
  const ordinal = visible.indexOf(from);
  const raw = positions(source.slice(segment.body.start, segment.body.end))
    .map((at) => at + segment.body.start)
    .filter((at) => !excluded.some((span) => at < span.end && at + quote.length > span.start));
  const start = raw[ordinal];
  return ordinal >= 0 &&
    raw.length === visible.length &&
    start !== undefined &&
    !maskTimestampMarkdown(source)
      .slice(start, start + quote.length)
      .includes('\uFFFC')
    ? { start, end: start + quote.length }
    : null;
}
