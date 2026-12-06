import { expect, it } from 'vitest';
import { editSegment, segmentDraft } from '../src/proofreading/segment-edit';
import { parseTranscript } from '../src/transcript/parser';

const source =
  '---\ntranscript-studio: true\ncustom: keep\n---\n## 00:00:01.000 Intro\n[speaker: Speaker Alice]\n[00:00:01.000-00:00:02.000]\nПервый **текст** 🐱\n\n[00:00:03.000-00:00:04.000]\nNext\n\n> [!note]\n> Preserve this\n';
function first(value = source) {
  return segmentDraft(value, value.indexOf('[00:00:01.000'));
}
it('patches only selected text and preserves metadata, timing, speaker, separators and unknown Markdown', () => {
  const draft = first();
  expect(draft.text).toBe('Первый **текст** 🐱');
  const { after } = editSegment(draft, 'Исправленный **текст** 🙂');
  expect(after).toBe(source.replace(draft.text, 'Исправленный **текст** 🙂'));
  expect(source).toContain(draft.text);
});
it.each(['\n', '\r\n'])(
  'preserves %j line endings and trailing paragraph separators',
  (newline) => {
    const value = source.replace(/\n/g, newline);
    const change = editSegment(first(value), 'New\nsecond line');
    expect(change.after).toBe(value.replace('Первый **текст** 🐱', `New${newline}second line`));
  },
);
it('does not rewrite a no-op or mixed original newlines', () => {
  const mixed = source.replace('Next\n', 'Next\r\n');
  const draft = first(mixed);
  expect(editSegment(draft, draft.text).after).toBe(mixed);
});
it('edits duplicate timestamps by exact source span, not matching time or text', () => {
  const value = '[00:00:01.000-00:00:02.000]\nsame\n[00:00:01.000-00:00:02.000]\nsame';
  const second = parseTranscript(value).segments[1];
  if (!second) throw new Error('Missing segment');
  expect(editSegment(segmentDraft(value, second.source.start), 'changed').after).toBe(
    value.replace(/same$/, 'changed'),
  );
});
it.each([
  '',
  '   ',
  'text\n[00:00:09.000-00:00:10.000]\ninjected',
  'text\n[speaker: Speaker Bob]\nchanged',
  'text\n## 00:00:02.000 New chapter',
  'text\n> [!note]\ninjected',
  'text\n```\nunclosed fence',
  'text\n<<<<<<< branch',
])('blocks empty text and structural changes %j', (text) => {
  expect(() => editSegment(first(), text)).toThrow();
});
it('allows closed Markdown fences and ordinary multiline prose', () => {
  const text = 'Edited\n\n```ts\nconst x = 1;\n```\nMore text';
  expect(editSegment(first(), text).after).toBe(source.replace(first().text, text));
});
it('preserves hard-break spaces and handles a final segment without newline', () => {
  const value = '[00:00:01.000-00:00:02.000]\nfirst  \nsecond';
  const draft = first(value);
  expect(draft.text).toBe('first  \nsecond');
  expect(editSegment(draft, 'first  \nfixed').after).toBe(value.replace('second', 'fixed'));
});
it('refuses missing anchors and files with unresolved conflicts', () => {
  expect(() => segmentDraft(source, 3)).toThrow('Segment changed');
  expect(() => first(`${source}\n<<<<<<< branch\n`)).toThrow('conflict');
});

it('rejects adding a paragraph boundary between originally adjacent segments', () => {
  const value = '[00:00:01.000-00:00:02.000]\nfirst\n[00:00:03.000-00:00:04.000]\nsecond';
  expect(() => editSegment(first(value), 'changed\n\n')).toThrow('paragraph boundaries');
});
