import { encodeCommentText, writeComment } from './native-format';
import type { CommentMetadata } from './native-format';
import { visibleCharacters } from './markdown-selection';
import { editableAnnotationText } from './content';
import { anchorMetadata } from './anchor';
import { writeCallout } from './callout';
import type { CalloutStyle } from './callout';
import { segmentEndOffset } from './placement';
import { t } from '../i18n';
import type { TextChange } from '../proofreading/segment-edit';
import type { SourceSpan, TranscriptDocument } from '../transcript/parser';
import { parseTranscript } from '../transcript/parser';
import type { Annotation, AnnotationKind } from './reader';
import { readAnnotations } from './reader';

function parseEditableDocument(source: string): TranscriptDocument {
  const document = parseTranscript(source);
  if (document.diagnostics.some((item) => item.code === 'conflict'))
    throw new Error(t('annotations.conflict'));
  return document;
}

function checked(source: string, note: Annotation): Annotation {
  const notes = readAnnotations(parseEditableDocument(source));
  if (note.anchor?.id && notes.filter((item) => item.anchor?.id === note.anchor?.id).length !== 1)
    throw new Error(t('annotations.stale'));
  const current = notes.find(
    (item) =>
      item.source.start === note.source.start &&
      item.source.end === note.source.end &&
      item.kind === note.kind &&
      item.text === note.text,
  );
  if (!current) throw new Error(t('annotations.stale'));
  return current;
}

function content(text: string): void {
  if (!text.trim()) throw new Error(t('annotations.empty'));
}

function escapeInlineFootnote(text: string): string {
  return text.replace(/\\/g, '\\\\').replace(/\[/g, '\\[').replace(/\]/g, '\\]');
}

function sameSegmentStartsAndSpeakers(
  before: TranscriptDocument,
  after: TranscriptDocument,
): boolean {
  return (
    before.segments.length === after.segments.length &&
    after.segments.every(
      (segment, index) =>
        segment.startMs === before.segments[index]?.startMs &&
        segment.speaker === before.segments[index]?.speaker,
    )
  );
}

function serialize(kind: AnnotationKind, text: string): string {
  content(text);
  if (kind === 'obsidian') {
    if (text.includes('%%')) throw new Error(t('annotations.delimiter'));
    return `%%${text}%%`;
  }
  if (kind === 'html') {
    if (text.includes('--')) throw new Error(t('annotations.delimiter'));
    return `<!--${text}-->`;
  }
  if (kind === 'footnote') {
    return `^[${escapeInlineFootnote(text)}]`;
  }
  throw new Error(t('annotations.invalidTarget'));
}

function isolatedBlock(prefix: string, block: string, suffix: string, newline: string): string {
  const before = /(?:\r?\n[ \t]*)*$/.exec(prefix)?.[0].match(/\n/g)?.length ?? 0;
  const after = /^(?:[ \t]*\r?\n)*/.exec(suffix)?.[0].match(/\n/g)?.length ?? 0;
  return (
    prefix +
    (prefix ? newline.repeat(Math.max(0, 2 - before)) : '') +
    block +
    (suffix ? newline.repeat(Math.max(0, 2 - after)) : '') +
    suffix
  );
}

/** Host save must additionally compare the entire captured source revision. */
export function editAnnotation(
  source: string,
  note: Annotation,
  text: string,
  editedAt?: string,
): TextChange {
  const current = checked(source, note);
  content(text);
  const newline = source.includes('\r\n') ? '\r\n' : '\n';
  const normalized = text.replace(/\r\n?/g, '\n').replace(/\n/g, newline);
  if (
    current.kind !== 'callout' &&
    editableAnnotationText(current).replace(/\r\n?/g, '\n') === text.replace(/\r\n?/g, '\n')
  )
    return { before: source, after: source };
  if (current.kind === 'callout') {
    // The callout header and quote prefixes belong to its Markdown envelope.
    if (
      !/^ {0,3}>[ \t]*\[![\w-]+\][+-]?(?:[^\r\n]*)/.test(normalized) ||
      normalized.split(/\r?\n/).some((line) => !/^ {0,3}>/.test(line))
    )
      throw new Error(t('annotations.delimiter'));
  } else if (!current.reference) serialize(current.kind, normalized);
  let replacement = normalized;
  if (current.comment) {
    if (current.comment.literal) replacement = encodeCommentText(normalized);
    else if (current.comment.bodyOffset > 0 && /^\s/.test(normalized))
      replacement = `-- ${encodeCommentText(normalized)}`;
    else replacement = writeComment(normalized).slice(2, -2);
  }
  if (current.reference) replacement = normalized.replace(/\r?\n/g, `${newline}    `);
  else if (current.kind === 'footnote') replacement = escapeInlineFootnote(normalized);
  let after =
    current.kind === 'callout'
      ? isolatedBlock(
          source.slice(0, current.body.start),
          replacement,
          source.slice(current.body.end),
          newline,
        )
      : source.slice(0, current.body.start) + replacement + source.slice(current.body.end);
  if (after === source) return { before: source, after };
  if (current.anchor?.id && editedAt) {
    if (!Number.isFinite(Date.parse(editedAt))) throw new Error(t('annotations.delimiter'));
    const metadataEnd = source.indexOf('-->', current.source.start) + 3;
    if (metadataEnd <= current.source.start) throw new Error(t('annotations.stale'));
    after =
      after.slice(0, current.source.start) +
      anchorMetadata({ ...current.anchor, editedAt }) +
      after.slice(metadataEnd);
  }
  return { before: source, after };
}

export function deleteAnnotation(source: string, note: Annotation): TextChange {
  const current = checked(source, note);
  // Shared definitions remain intact; deleting one reference must not destroy other users' notes.
  return {
    before: source,
    after: source.slice(0, current.source.start) + source.slice(current.source.end),
  };
}

export function createAnnotation(
  source: string,
  segmentStart: number,
  offset: number,
  kind: AnnotationKind,
  text: string,
  target?: SourceSpan,
  metadata?: CommentMetadata,
): TextChange {
  const document = parseEditableDocument(source);
  const segment = document.segments.find((item) => item.source.start === segmentStart);
  if (
    !segment ||
    !Number.isInteger(offset) ||
    (/[\uD800-\uDBFF]/.test(source[offset - 1] ?? '') &&
      /[\uDC00-\uDFFF]/.test(source[offset] ?? '')) ||
    offset < segment.body.start ||
    offset > segment.body.end
  )
    throw new Error(t('annotations.invalidTarget'));
  const notes = readAnnotations(document);
  if (notes.some((note) => offset > note.source.start && offset < note.source.end))
    throw new Error(t('annotations.invalidTarget'));
  const newline = source.includes('\r\n') ? '\r\n' : '\n';
  const normalized = text.replace(/\r\n?/g, '\n').replace(/\n/g, newline);
  content(normalized);
  if (kind !== 'obsidian' && kind !== 'footnote') throw new Error(t('annotations.invalidTarget'));
  const excluded = notes.flatMap((note) =>
    note.definition ? [note.source, note.definition] : [note.source],
  );
  if (
    target &&
    (target.start < segment.body.start ||
      target.end <= target.start ||
      target.end !== offset ||
      target.end > segment.body.end ||
      excluded.some(
        (span) =>
          (target.start > span.start && target.start < span.end) ||
          (target.end > span.start && target.end < span.end),
      ))
  )
    throw new Error(t('annotations.invalidTarget'));
  const length = target
    ? visibleCharacters(source, segment.body, excluded).filter(
        (item) => item.start >= target.start && item.end <= target.end,
      ).length
    : undefined;
  if (target && !length) throw new Error(t('annotations.invalidTarget'));
  const annotation =
    kind === 'obsidian'
      ? writeComment(normalized, { ...metadata, ...(length ? { length } : {}) })
      : serialize(kind, normalized);
  const after = source.slice(0, offset) + annotation + source.slice(offset);
  const parsed = parseTranscript(after);
  if (
    !readAnnotations(parsed).some(
      (note) =>
        note.kind === kind &&
        note.source.start === offset &&
        note.source.end === offset + annotation.length,
    ) ||
    !sameSegmentStartsAndSpeakers(document, parsed)
  )
    throw new Error(t('annotations.invalidTarget'));
  return { before: source, after };
}

export function createCalloutAnnotation(
  source: string,
  segmentStart: number,
  position: 'start' | 'end',
  text: string,
  style: CalloutStyle,
): TextChange {
  const document = parseEditableDocument(source);
  content(text);
  const segment = document.segments.find((item) => item.source.start === segmentStart);
  if (!segment) throw new Error(t('annotations.invalidTarget'));
  if (position !== 'start' && position !== 'end') throw new Error(t('annotations.invalidTarget'));
  const newline = source.includes('\r\n') ? '\r\n' : '\n';
  const offset = position === 'start' ? segment.source.start : segmentEndOffset(source, segment);
  const block = writeCallout(text, style, newline);
  const after = isolatedBlock(source.slice(0, offset), block, source.slice(offset), newline);
  const parsed = parseTranscript(after);
  if (
    !sameSegmentStartsAndSpeakers(document, parsed) ||
    !readAnnotations(parsed).some(
      (note) =>
        note.kind === 'callout' &&
        note.text === block &&
        note.body.start >= offset &&
        note.body.start <= offset + 4,
    )
  )
    throw new Error(t('annotations.invalidTarget'));
  return { before: source, after };
}
