import { createLegacyAnnotation as createAnnotation } from './helpers/legacy-annotation';
import { expect, it } from 'vitest';
import {
  anchorMetadata,
  captureAnchor,
  readAnchor,
  selectionSpan,
} from '../src/annotations/anchor';
import { deleteAnnotation } from '../src/annotations/edit';
import { readAnnotations } from '../src/annotations/reader';
import { parseTranscript } from '../src/transcript/parser';

it.each(['obsidian', 'html', 'footnote', 'callout'] as const)(
  'persists and removes a precise %s anchor without modifying speech',
  (kind) => {
    const source = '[00:00] same word and same word.\n\n[00:10] Next.';
    const document = parseTranscript(source);
    const segment = document.segments[0];
    if (!segment) throw new Error('missing segment');
    const start = source.lastIndexOf('same');
    const anchor = captureAnchor(source, segment, { start, end: start + 4 });
    if (!anchor) throw new Error('missing anchor');
    const offset = kind === 'callout' ? source.indexOf('.\n') + 1 : start + 4;
    const after = createAnnotation(source, 0, offset, kind, 'Review', undefined, anchor).after;
    const note = readAnnotations(parseTranscript(after))[0];
    expect(note?.kind).toBe(kind);
    expect(note?.anchor).toEqual(
      kind === 'callout' ? { ...anchor, trailingLineBreak: true } : anchor,
    );
    expect(note?.anchorTarget).toEqual({ start, end: start + 4 });
    if (!note) throw new Error('missing note');
    expect(deleteAnnotation(after, note).after.replace(/\n+/g, '\n')).toBe(
      source.replace(/\n+/g, '\n'),
    );
  },
);
it('maps the selected repeated word by its ordinal and rejects syntax-induced ambiguity', () => {
  const source = '[00:00] word and word';
  const segment = parseTranscript(source).segments[0];
  if (!segment) throw new Error('missing segment');
  expect(selectionSpan(source, segment, 'word and word', 9, 13, [])).toEqual({
    start: 17,
    end: 21,
  });
  expect(selectionSpan(source, segment, 'word', 0, 4, [])).toBeNull();
});
it('marks a removed quotation as orphaned and never chooses a duplicate timestamp', () => {
  const source = '[00:00] unique phrase.';
  const segment = parseTranscript(source).segments[0];
  if (!segment) throw new Error('missing segment');
  const anchor = captureAnchor(source, segment, { start: 8, end: 14 });
  if (!anchor) throw new Error('missing anchor');
  const after = createAnnotation(source, 0, 14, 'obsidian', 'keep', undefined, anchor).after;
  expect(
    readAnnotations(parseTranscript(after.replace('unique', 'changed')))[0]?.anchorTarget,
  ).toBeNull();
  expect(
    readAnnotations(parseTranscript(after + '\n[00:00] duplicate'))[0]?.anchorTarget,
  ).toBeNull();
});
it('validates metadata and encodes comment delimiters in quotations', () => {
  expect(readAnchor('{"version":1}')).toBeNull();
  const anchor = {
    version: 1,
    startMs: 0,
    start: 0,
    end: 3,
    quote: '-->',
    prefix: '',
    suffix: '',
  } as const;
  const metadata = anchorMetadata(anchor);
  expect(metadata.slice(4, -3)).not.toContain('-->');
  expect(readAnchor(metadata.slice('<!-- ts-annotation-anchor: '.length, -4))).toEqual(anchor);
});

it('blocks transcript edits that delete or detach a managed annotation', async () => {
  const { editSegment, segmentDraft } = await import('../src/proofreading/segment-edit');
  const source = '[00:00] Unique phrase.';
  const segment = parseTranscript(source).segments[0];
  if (!segment) throw new Error('missing segment');
  const anchor = captureAnchor(source, segment, { start: 8, end: 14 });
  if (!anchor) throw new Error('missing anchor');
  const after = createAnnotation(source, 0, 14, 'obsidian', 'retain', undefined, anchor).after;
  const draft = segmentDraft(after, 0);
  expect(() => editSegment(draft, 'replacement')).toThrow('annotation');
  expect(() => editSegment(draft, draft.text.replace('Unique', 'Changed'))).toThrow('annotation');
});

it('keeps multiple comments attached to the same phrase without capturing each other’s metadata', () => {
  const original = '[00:00] A phrase and more speech.';
  let source = original;
  const start = original.indexOf('phrase');
  for (const kind of ['obsidian', 'html', 'footnote'] as const) {
    const document = parseTranscript(source);
    const segment = document.segments[0];
    if (!segment) throw new Error('missing segment');
    const anchor = captureAnchor(
      source,
      segment,
      { start, end: start + 6 },
      readAnnotations(document).map((note) => note.source),
    );
    if (!anchor) throw new Error('missing anchor');
    source = createAnnotation(source, 0, start + 6, kind, `Note ${kind}`, undefined, anchor).after;
    const notes = readAnnotations(parseTranscript(source));
    expect(
      notes.every(
        (note) => note.anchorTarget?.start === start && note.anchorTarget.end === start + 6,
      ),
    ).toBe(true);
    expect(notes.every((note) => note.anchor?.suffix === ' and more speech.')).toBe(true);
  }
});
