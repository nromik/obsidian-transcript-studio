import { expect, it } from 'vitest';
import { selectionSpan } from '../src/annotations/anchor';
import { createAnnotation, deleteAnnotation } from '../src/annotations/edit';
import { readAnnotations } from '../src/annotations/reader';
import { parseTranscript } from '../src/transcript/parser';

it.each([
  [
    'Hello **bold** and *italic* words.',
    'Hello bold and italic words.',
    'bold and italic',
    '**bold** and *italic*',
  ],
  [
    'A [linked phrase](https://example.com) here.',
    'A linked phrase here.',
    'linked phrase',
    '[linked phrase](https://example.com)',
  ],
  [
    'A [[Topic|visible phrase]] here.',
    'A visible phrase here.',
    'visible phrase',
    '[[Topic|visible phrase]]',
  ],
  ['A ==key phrase== here.', 'A key phrase here.', 'key phrase', '==key phrase=='],
  [
    'same **word** then same **word**.',
    'same word then same word.',
    'same word.',
    'same **word**.',
  ],
])('maps a formatted selection safely in %s', (markdown, rendered, selected, expected) => {
  const original = '[00:00] ' + markdown;
  const segment = parseTranscript(original).segments[0];
  if (!segment) throw new Error('missing segment');
  const from = rendered.lastIndexOf(selected);
  const span = selectionSpan(original, segment, rendered, from, from + selected.length, []);
  expect(span && original.slice(span.start, span.end)).toBe(expected);
  if (!span) throw new Error('missing span');
  const after = createAnnotation(original, 0, span.end, 'obsidian', 'Review', span).after;
  const note = readAnnotations(parseTranscript(after))[0];
  expect(note?.targetText).toBe(selected);
  expect(note?.anchor).toBeUndefined();
  expect(note?.comment?.length).toBe(Array.from(selected).length);
  if (!note) throw new Error('missing annotation');
  expect(deleteAnnotation(after, note).after).toBe(original);
});
it('keeps unsupported code positions unavailable rather than guessing an offset', () => {
  const source = '[00:00] A [linked phrase](https://example.com) and `code`.';
  const segment = parseTranscript(source).segments[0];
  if (!segment) throw new Error('missing segment');
  expect(selectionSpan(source, segment, 'A linked phrase and code.', 21, 23, [])).toBeNull();
});

it('stores a partial link selection in place without changing its Markdown envelope', () => {
  const source = '[00:00] A [linked phrase](https://example.com) here.';
  const segment = parseTranscript(source).segments[0];
  if (!segment) throw new Error('missing segment');
  const span = selectionSpan(source, segment, 'A linked phrase here.', 2, 8, []);
  expect(span && source.slice(span.start, span.end)).toBe('linked');
  expect(span?.insertionOffset).toBe(source.indexOf(' here.'));
  if (!span) throw new Error('missing span');
  const after = createAnnotation(source, 0, span.end, 'obsidian', 'Review', span).after;
  expect(after).toContain('[linked%%ts:6 Review%% phrase](https://example.com)');
  const note = readAnnotations(parseTranscript(after))[0];
  expect(note?.targetText).toBe('linked');
  if (!note) throw new Error('missing note');
  expect(deleteAnnotation(after, note).after).toBe(source);
});
