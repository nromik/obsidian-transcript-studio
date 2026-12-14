import { expect, it } from 'vitest';
import { annotationGroups } from '../src/annotations/groups';
import type { Annotation } from '../src/annotations/reader';

const note: Annotation = {
  kind: 'obsidian',
  source: { start: 20, end: 30 },
  body: { start: 22, end: 28 },
  text: 'body',
  segmentStart: 0,
  anchor: { version: 1, startMs: 0, start: 1, end: 5, quote: 'word', prefix: '', suffix: '' },
  anchorTarget: { start: 9, end: 13 },
};
it('groups both comment syntaxes for one resolved text anchor while keeping footnotes distinct', () => {
  const groups = annotationGroups([
    note,
    { ...note, kind: 'html', source: { start: 30, end: 50 } },
    { ...note, kind: 'footnote' },
  ]);
  expect(groups.map((group) => group.length)).toEqual([2, 1]);
});
it('keeps orphaned or unrelated text anchors separate', () => {
  expect(
    annotationGroups([
      note,
      { ...note, anchorTarget: { start: 14, end: 18 } },
      { ...note, anchorTarget: null },
    ]),
  ).toHaveLength(3);
});

it('groups segment comments before text targets while keeping footnotes independent', () => {
  if (!note.anchor) throw new Error('missing fixture anchor');
  const first: Annotation = { ...note, anchor: { ...note.anchor, scope: 'segment' } };
  const second: Annotation = {
    ...first,
    kind: 'html',
    source: { start: 40, end: 50 },
    anchorTarget: null,
  };
  const footnote: Annotation = { ...first, kind: 'footnote', source: { start: 60, end: 70 } };
  const otherFootnote: Annotation = { ...footnote, source: { start: 80, end: 90 } };
  expect(annotationGroups([first, footnote, second, otherFootnote])).toEqual([
    [first, second],
    [footnote],
    [otherFootnote],
  ]);
});

it('groups native point comments without merging unrelated unmanaged comments', () => {
  const point: Annotation = {
    kind: 'obsidian',
    text: 'first',
    source: { start: 10, end: 20 },
    body: { start: 12, end: 18 },
    segmentStart: 0,
    comment: { bodyOffset: 0 },
    anchorTarget: { start: 8, end: 8 },
  };
  const adjacent: Annotation = { ...point, text: 'second', source: { start: 20, end: 30 } };
  const unmanaged: Annotation = {
    kind: 'html',
    text: 'legacy',
    source: { start: 30, end: 40 },
    body: { start: 34, end: 37 },
    segmentStart: 0,
    anchorTarget: { start: 8, end: 8 },
  };
  expect(annotationGroups([point, unmanaged, adjacent])).toEqual([[point, adjacent], [unmanaged]]);
});
