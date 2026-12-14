import { expect, it } from 'vitest';
import { readCallout, writeCallout } from '../src/annotations/callout';
import { createLegacyAnnotation as createAnnotation } from './helpers/legacy-annotation';
import { createCalloutAnnotation, deleteAnnotation, editAnnotation } from '../src/annotations/edit';
import { parseTranscript } from '../src/transcript/parser';
import { readAnnotations } from '../src/annotations/reader';

it('round trips the collapsed callout title and multiline body through editable fields', () => {
  const raw = '> [!warning]- Check this\r\n> first\r\n>\r\n> second';
  const parsed = readCallout(raw);
  expect(parsed).toEqual({
    style: { type: 'warning', title: 'Check this', fold: '-' },
    text: 'first\n\nsecond',
  });
  expect(parsed && readCallout(writeCallout(parsed.text, parsed.style, '\r\n'))).toEqual(parsed);
});
it('rejects headers that can inject unquoted source lines', () => {
  expect(() => writeCallout('text', { type: 'note]\n[00:10]', title: '', fold: '' })).toThrow();
  expect(() => writeCallout('text', { type: 'note', title: 'bad\nheading', fold: '' })).toThrow();
  expect(readCallout('> [!note]\nunquoted')).toBeNull();
});
it('uses the selected callout type and title for source creation and editing', () => {
  const source = '[00:00] Speech\n\n[00:10] More';
  const style = { type: 'question', title: 'Verify?', fold: '+' } as const;
  const change = createAnnotation(
    source,
    0,
    source.indexOf('Speech') + 6,
    'callout',
    'body',
    style,
  );
  const note = readAnnotations(parseTranscript(change.after))[0];
  expect(note?.text).toBe('> [!question]+ Verify?\n> body');
  if (!note) throw new Error('missing callout');
  const edited = editAnnotation(change.after, note, writeCallout('new body', style));
  expect(edited.after).toContain('> [!question]+ Verify?\n> new body');
  expect(parseTranscript(edited.after).segments.map((segment) => segment.startMs)).toEqual([
    0, 10000,
  ]);
});

it.each(['\n', '\r\n'])(
  'removes its owned separator without changing the original blank lines with %j',
  (newline) => {
    const source = '[00:00] Speech.\n\n[00:10] More'.replace(/\n/g, newline);
    const after = createAnnotation(source, 0, source.indexOf('.') + 1, 'callout', 'Review').after;
    const note = readAnnotations(parseTranscript(after))[0];
    if (!note) throw new Error('missing note');
    expect(deleteAnnotation(after, note).after).toBe(source);
  },
);

it.each([
  ['start', '\n'],
  ['end', '\n'],
  ['start', '\r\n'],
  ['end', '\r\n'],
] as const)('creates and deletes a plain callout at %s with %j', (position, newline) => {
  const source = '[00:00] Speech.\n\n[00:10] More'.replace(/\n/g, newline);
  const change = createCalloutAnnotation(source, 0, position, 'First\n\nSecond', {
    type: 'note',
    title: '',
    fold: '',
  });
  const document = parseTranscript(change.after);
  expect(document.segments.map((segment) => [segment.startMs, segment.speaker])).toEqual([
    [0, null],
    [10000, null],
  ]);
  const note = readAnnotations(document).find((item) => item.kind === 'callout');
  expect(note && readCallout(note.text)?.text).toBe('First\n\nSecond');
  if (!note) throw new Error('missing callout');
  expect(note.anchor).toBeUndefined();
  expect(change.after).not.toContain('ts-annotation-anchor');
  const deleted = deleteAnnotation(change.after, note).after;
  expect(deleted.replace(/(?:\r?\n)+/g, '\n').trim()).toBe(
    source.replace(/(?:\r?\n)+/g, '\n').trim(),
  );
  expect(parseTranscript(deleted).segments.map((item) => item.startMs)).toEqual([0, 10000]);
});

it.each(['\n', '\r\n'])('isolates consecutive callouts without consuming speech with %j', (nl) => {
  const original = '[00:00] First paragraph.\n\nSecond paragraph.\n[00:10] Next.'.replace(
    /\n/g,
    nl,
  );
  const first = createCalloutAnnotation(original, 0, 'end', 'One', {
    type: 'note',
    title: '',
    fold: '',
  }).after;
  const second = createCalloutAnnotation(first, 0, 'end', 'Two', {
    type: 'note',
    title: '',
    fold: '',
  }).after;
  expect(second).toBe(
    `[00:00] First paragraph.${nl}${nl}Second paragraph.${nl}${nl}> [!note]${nl}> Two${nl}${nl}> [!note]${nl}> One${nl}${nl}[00:10] Next.`,
  );
  const notes = readAnnotations(parseTranscript(second));
  expect(notes.map((note) => readCallout(note.text)?.text)).toEqual(['Two', 'One']);
  const note = notes[0]!;
  const edited = editAnnotation(second, note, writeCallout('Changed'));
  const current = readAnnotations(parseTranscript(edited.after))[0]!;
  expect(editAnnotation(edited.after, current, writeCallout('Changed')).after).toBe(edited.after);
  const changedAgain = editAnnotation(edited.after, current, writeCallout('Again')).after;
  expect(changedAgain).toBe(second.replace('> Two', '> Again'));
  const deleted = deleteAnnotation(
    changedAgain,
    readAnnotations(parseTranscript(changedAgain))[0]!,
  ).after;
  expect(deleted).toContain(`First paragraph.${nl}${nl}Second paragraph.`);
  expect(deleted).toContain(`> One${nl}${nl}[00:10] Next.`);
  expect(readAnnotations(parseTranscript(deleted))).toHaveLength(1);
  expect(parseTranscript(deleted).segments.map((item) => item.startMs)).toEqual([0, 10000]);
});

it('reuses existing boundary separators without adding blank lines', () => {
  const source = '[00:00] Speech.\n\n\n[00:10] Next.';
  expect(
    createCalloutAnnotation(source, 0, 'end', 'Review', { type: 'note', title: '', fold: '' })
      .after,
  ).toBe('[00:00] Speech.\n\n> [!note]\n> Review\n\n\n[00:10] Next.');
});

it.each(['\n', '\r\n'])(
  'repairs old boundaries even when saving unchanged callout text with %j',
  (nl) => {
    const source = `[00:00] Speech.${nl}> [!note]${nl}> Review${nl}[00:10] Next.`;
    const note = readAnnotations(parseTranscript(source))[0];
    if (!note) throw new Error('missing callout');
    const repaired = editAnnotation(source, note, note.text).after;
    expect(repaired).toBe(`[00:00] Speech.${nl}${nl}> [!note]${nl}> Review${nl}${nl}[00:10] Next.`);
    const current = readAnnotations(parseTranscript(repaired))[0];
    if (!current) throw new Error('missing repaired callout');
    expect(editAnnotation(repaired, current, current.text).after).toBe(repaired);
    expect(deleteAnnotation(repaired, current).after).toBe(
      `[00:00] Speech.${nl}${nl}${nl}${nl}[00:10] Next.`,
    );
  },
);

it('serializes the current title and body without confusing title with type', () => {
  const style = { type: 'note', title: 'title', fold: '' } as const;
  const markdown = writeCallout('комент', style);
  expect(markdown).toBe('> [!note] title\n> комент');
  expect(readCallout(markdown)).toEqual({ style, text: 'комент' });
  expect(readCallout('> [!note] title\ninvalid body')).toBeNull();
});
