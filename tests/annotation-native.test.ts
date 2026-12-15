import { expect, it } from 'vitest';
import { readAnnotations } from '../src/annotations/reader';
import type { Segment } from '../src/transcript/parser';
import { parseTranscript } from '../src/transcript/parser';
import {
  decodeCommentText,
  encodeCommentText,
  formatCommentCreationDate,
  readCommentHeader,
  writeComment,
} from '../src/annotations/native-format';
import { createAnnotation, editAnnotation, deleteAnnotation } from '../src/annotations/edit';
import { editSegment, segmentDraft } from '../src/proofreading/segment-edit';
import { annotationGroups } from '../src/annotations/groups';
import { markdownPointOffset } from '../src/annotations/markdown-selection';

function firstSegment(source: string): Segment {
  const segment = parseTranscript(source).segments[0];
  if (!segment) throw new Error('missing segment');
  return segment;
}

const notes = (source: string) => readAnnotations(parseTranscript(source));
const first = (source: string) => {
  const note = notes(source)[0];
  if (!note) throw new Error('missing note');
  return note;
};

it.each([
  ['Комментарий', {}],
  ['@Roman Комментарий', { displayName: 'Roman' }],
  ["@'Roman Smith' Комментарий", { displayName: 'Roman Smith' }],
  ['2026-12-10 Комментарий', { createdAt: '2026-12-10' }],
  [
    '@Roman 2026-12-10T16:23:00+02:00 Комментарий',
    { displayName: 'Roman', createdAt: '2026-12-10T16:23:00+02:00' },
  ],
  ['ts:17 Комментарий', { length: 17 }],
  [
    'ts:17 @Roman 2026-12-10T16:23:00+02:00 Комментарий',
    { length: 17, displayName: 'Roman', createdAt: '2026-12-10T16:23:00+02:00' },
  ],
])('reads optional prefix in %s', (body, metadata) => {
  const source = `[00:00] words%%${body}%%`;
  expect(first(source).text).toBe('Комментарий');
  expect(first(source).comment).toMatchObject(metadata);
});
it('only reads prefix metadata and honours explicit -- and invalid ISO dates', () => {
  for (const text of [
    '-- @Roman 2026-12-10 literal',
    'Text @Roman 2026-12-10',
    '2026-02-30 invalid',
  ]) {
    const header = readCommentHeader(text);
    expect(text.slice(header.bodyOffset)).toBe(text.startsWith('-- ') ? text.slice(3) : text);
    expect(header.displayName).toBeUndefined();
    expect(header.createdAt).toBeUndefined();
  }
  expect(writeComment('@Roman literal')).toBe('%%-- @Roman literal%%');
  expect(writeComment('2026-12-10 literal', { displayName: 'Roman Smith' })).toBe(
    "%%@'Roman Smith' -- 2026-12-10 literal%%",
  );
  expect(
    first(`[00:00] x${writeComment('Text', { displayName: "O'Neil Smith" })}`).comment?.displayName,
  ).toBe("O'Neil Smith");
});
it.each([0, 4, 11])(
  'inserts a point at exact body offset %i without changing source',
  (relative) => {
    const source = '[00:00] word phrase\r\n\r\n[00:10] next';
    const segment = firstSegment(source);
    const offset = segment.body.start + relative;
    const after = createAnnotation(source, 0, offset, 'obsidian', 'Note').after;
    expect(after).toBe(source.slice(0, offset) + '%%Note%%' + source.slice(offset));
    expect(first(after).anchor).toBeUndefined();
    expect(first(after).anchorTarget).toEqual({ start: offset, end: offset });
    expect(deleteAnnotation(after, first(after)).after).toBe(source);
  },
);
it('stores a selected range as ts:N and counts Unicode and formatted visible text', () => {
  const source = '[00:00] A **😀 слово** and more.';
  const start = source.indexOf('**');
  const end = source.indexOf(' and');
  const after = createAnnotation(source, 0, end, 'obsidian', 'Note', { start, end }).after;
  expect(after).toBe('[00:00] A **😀 слово**%%ts:7 Note%% and more.');
  expect(first(after).targetText).toBe('😀 слово');
  expect(after).not.toContain('<!--');
  expect(deleteAnnotation(after, first(after)).after).toBe(source);
});
it('excludes preceding hidden comments, groups same ranges and preserves repeated positions', () => {
  const source = '[00:00] word word%%ts:4 one%%%%ts:4 two%% then word%%ts:4 three%%';
  expect(notes(source).map((note) => note.targetText)).toEqual(['word', 'word', 'word']);
  expect(notes(source)[0]?.anchorTarget).toEqual(notes(source)[1]?.anchorTarget);
  expect(notes(source)[2]?.anchorTarget).not.toEqual(notes(source)[0]?.anchorTarget);
  expect(annotationGroups(notes(source)).map((group) => group.length)).toEqual([2, 1]);
});
it('uses explicit range then immediate highlight then point; invalid ranges fail to point', () => {
  expect(first('[00:00] A ==word==%%Note%%').targetText).toBe('word');
  expect(first('[00:00] A ==word==%%ts:2 Note%%').targetText).toBe('rd');
  for (const length of ['1000', '-1', '0', 'bad', '9007199254740992']) {
    const note = first(`[00:00] ==word==%%ts:${length} Note%%`);
    expect(note.anchorTarget?.start).toBe(note.anchorTarget?.end);
    expect(note.targetText).toBeUndefined();
  }
  expect(first('[00:00] ==word== space%%Note%%').targetText).toBeUndefined();
});
it('preserves author and exact creation time when editing a comment body', () => {
  const source = "[00:00] word%%ts:4 @'Roman Smith' 2026-12-10T16:23:00+02:00 Old%%";
  const after = editAnnotation(
    source,
    first(source),
    '@Other literal',
    '2027-01-01T00:00:00Z',
  ).after;
  expect(after).toBe(
    "[00:00] word%%ts:4 @'Roman Smith' 2026-12-10T16:23:00+02:00 -- @Other literal%%",
  );
  expect(first(after).text).toBe('@Other literal');
  expect(first(after).comment?.createdAt).toBe('2026-12-10T16:23:00+02:00');
});
it.each([
  ['[00:00] red word%%ts:4 Note%%.', 'word', 'long word', 9, 'long word'],
  ['[00:00] red word%%ts:4 Note%%.', 'red', 'long red', 4, 'word'],
  ['[00:00] 😀 word%%ts:6 Note%%.', '😀', '😀😀', 7, '😀😀 word'],
])('rebases ranges during inline speech edits: %s', (source, from, to, length, target) => {
  const draft = segmentDraft(source, 0);
  const after = editSegment(draft, draft.text.replace(from, to)).after;
  expect(first(after).comment?.length).toBe(length);
  expect(first(after).targetText).toBe(target);
  expect(first(after).text).toBe('Note');
});
it('maps a repeated click after the clicked word, not inside it or after the first match', () => {
  const source = '[00:00] word **word** again';
  const segment = firstSegment(source);
  const offset = markdownPointOffset(source, segment, 'word word again', 7, []);
  expect(offset).toBe(source.indexOf(' again'));
  if (offset === null) throw new Error('missing point');
  expect(createAnnotation(source, 0, offset, 'obsidian', 'Note').after).toBe(
    '[00:00] word **word**%%Note%% again',
  );
  expect(markdownPointOffset(source, segment, 'word word again', 0, [])).toBe(
    source.indexOf(' **word**'),
  );
  const unicode = '[00:00] до слово после';
  expect(markdownPointOffset(unicode, firstSegment(unicode), 'до слово после', 5, [])).toBe(
    unicode.indexOf(' после'),
  );
});
it('does not allow comment bodies to nest comments or legacy metadata', () => {
  expect(() => writeComment('bad%%nested%%')).toThrow();
  expect(() => writeComment('<!-- ts-annotation-anchor: {} -->')).toThrow();
});

it('round-trips multiline text and literal backslashes through one physical source line', () => {
  const text = 'First thought.\nSecond thought.\n\nPath C:\\notes\\new';
  const stored = writeComment(text, {
    displayName: 'Roman',
    createdAt: '2026-12-10T15:29:38Z',
  });
  expect(stored).toBe(
    '%%@Roman 2026-12-10T15:29:38Z First thought.\\nSecond thought.\\n\\nPath C:\\\\notes\\\\new%%',
  );
  expect(stored).not.toContain('\n');
  expect(first(`[00:00] Text${stored} continuation.`).text).toBe(text);
  expect(decodeCommentText(encodeCommentText(text))).toBe(text);
  expect(decodeCommentText('literal \\\\n and newline\\nnext')).toBe(
    'literal \\n and newline\nnext',
  );
});

it('retains physical multiline comments and omits milliseconds from generated creation times', () => {
  expect(first('[00:00] Text%%old\nmultiline\n\nparagraph%% continuation.').text).toBe(
    'old\nmultiline\n\nparagraph',
  );
  const date = new Date('2026-12-10T15:29:38.123Z');
  expect(formatCommentCreationDate(date, true)).toBe('2026-12-10T15:29:38Z');
  expect(formatCommentCreationDate(date, false)).toBe('2026-12-10');
});

it('counts inline code content but not its syntax or other comment bodies', () => {
  const source = '[00:00] `code`%%hidden **not speech**%%%%ts:4 Note%%';
  expect(notes(source).at(-1)?.targetText).toBe('code');
});
it('keeps two point comments at the same visible position together', () => {
  const source = '[00:00] word%%one%%%%two%% rest';
  expect(annotationGroups(notes(source))).toHaveLength(1);
});
it('rebases ranges independently on both sides of preserved comments', () => {
  const source = '[00:00] before word%%ts:4 One%% after term%%ts:4 Two%%.';
  const draft = segmentDraft(source, 0);
  const after = editSegment(
    draft,
    draft.text.replace('before', 'long before').replace('term', 'new term'),
  ).after;
  expect(notes(after).map((note) => note.targetText)).toEqual(['word', 'new term']);
  expect(notes(after).map((note) => note.comment?.length)).toEqual([4, 8]);
});

it('rejects insertion inside code, surrogate pairs and hidden comments', () => {
  const source = '[00:00] `code` 😀 word%%existing%%';
  for (const offset of [
    source.indexOf('code') + 1,
    source.indexOf('😀') + 1,
    source.indexOf('existing') + 1,
  ])
    expect(() => createAnnotation(source, 0, offset, 'obsidian', 'Note')).toThrow();
  expect(() => writeComment('Note', { displayName: 'Bad%%author' })).toThrow();
});

it('anchors only to the immediately preceding highlight, not earlier highlights', () => {
  expect(first('[00:00] ==one== and ==two==%%Note%%').targetText).toBe('two');
});
it('leaves equivalent range token spelling untouched during unrelated speech edits', () => {
  const source = '[00:00] word%%ts:04 Note%%.\n[00:10] Next.';
  const draft = segmentDraft(source, source.indexOf('[00:10]'));
  expect(editSegment(draft, 'Another.').after).toBe('[00:00] word%%ts:04 Note%%.\n[00:10]Another.');
});

it('does not confuse author names ending in -- with the explicit body separator', () => {
  const source = '[00:00] word%%@Roman-- old%%';
  const after = editAnnotation(source, first(source), '2026-12-10 literal').after;
  expect(first(after).text).toBe('2026-12-10 literal');
  expect(first(after).comment?.createdAt).toBeUndefined();
  expect(first(after).comment?.displayName).toBe('Roman--');
});
it('counts rendered whitespace without changing original whitespace', () => {
  const source = '[00:00] a   b%%ts:3 Note%%';
  expect(first(source).targetText).toBe('a b');
  expect(deleteAnnotation(source, first(source)).after).toBe('[00:00] a   b');
});

it.each([
  ['**bold *inner***', 'bold inner', 10],
  ['a &amp; b', '& b', 3],
  ['a &#128512; b', '😀 b', 3],
])('counts visible text in %s', (body, target, length) => {
  expect(first(`[00:00] ${body}%%ts:${length} Note%%`).targetText).toBe(target);
});
it('keeps unsupported named entities at a safe point', () => {
  const note = first('[00:00] a &copy; b%%ts:3 Note%%');
  expect(note.targetText).toBeUndefined();
  expect(note.anchorTarget?.start).toBe(note.anchorTarget?.end);
});
it('disables a cursor inside code before opening a creation dialog', () => {
  const source = '[00:00] before `code` after';
  expect(markdownPointOffset(source, firstSegment(source), 'before code after', 9, [])).toBeNull();
});

it('preserves literal leading whitespace and ambiguous text behind --', () => {
  const text = '  @Roman literal';
  const source = `[00:00] word${writeComment(text, { displayName: 'Author' })}`;
  expect(first(source).text).toBe(text);
  expect(first(editAnnotation(source, first(source), '  replacement').after).text).toBe(
    '  replacement',
  );
});

it('counts escaped Markdown punctuation and intraword underscores as visible text', () => {
  expect(first('[00:00] \\*word*%%ts:6 Note%%').targetText).toBe('*word*');
  expect(first('[00:00] foo_bar_baz%%ts:11 Note%%').targetText).toBe('foo_bar_baz');
});

it.each(['', 'prefix ', '\n'])(
  'anchors a native comment to an unescaped highlight after %j',
  (prefix) => {
    expect(first(`[00:00] ${prefix}==word==%%Note%%`).targetText).toBe('word');
    expect(first(`[00:00] ${prefix}\\==word==%%Note%%`).targetText).toBeUndefined();
  },
);
