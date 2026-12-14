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
