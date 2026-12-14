import { createLegacyAnnotation as createAnnotation } from './helpers/legacy-annotation';
import { expect, it } from 'vitest';
import { anchorMetadata, readAnchor } from '../src/annotations/anchor';
import { editAnnotation, deleteAnnotation } from '../src/annotations/edit';
import { parseTranscript } from '../src/transcript/parser';
import { readAnnotations } from '../src/annotations/reader';

const identity = {
  id: '00000000-0000-4000-8000-000000000001',
  authorId: '00000000-0000-4000-8000-000000000002',
  displayName: 'Writer',
  createdAt: '2026-12-09T00:00:00.000Z',
};
function managed() {
  return createAnnotation(
    '[00:00] speech',
    0,
    14,
    'obsidian',
    'old',
    undefined,
    undefined,
    identity,
  ).after;
}
function first(source: string) {
  const note = readAnnotations(parseTranscript(source))[0];
  if (!note) throw new Error('missing note');
  return note;
}
it('creates a stable identity and segment anchor and preserves author/time during edits', () => {
  const source = managed();
  const note = first(source);
  expect(note.anchor).toMatchObject({ ...identity, scope: 'segment' });
  expect(note.anchorTarget).not.toBeNull();
  const change = editAnnotation(source, note, 'new', '2026-12-09T01:00:00.000Z');
  expect(first(change.after).anchor).toMatchObject({
    ...identity,
    editedAt: '2026-12-09T01:00:00.000Z',
  });
});
it('preserves future metadata fields when recording editedAt', () => {
  const source = managed();
  const note = first(source);
  if (!note.anchor) throw new Error('missing anchor');
  const extended = { ...note.anchor, future: { flag: true, value: '<!-- retained -->' } };
  const updated = anchorMetadata(extended) + source.slice(source.indexOf('-->') + 3);
  const after = editAnnotation(updated, first(updated), 'new', '2026-12-09T02:00:00.000Z').after;
  expect(first(after).anchor?.future).toEqual(extended.future);
});
it('blocks edits and deletion when a UUID occurs more than once', () => {
  const source = managed();
  const duplicate = source + '\n[00:10] other' + source.slice(source.indexOf('<!--'));
  expect(() => editAnnotation(duplicate, first(duplicate), 'new')).toThrow();
  expect(() => deleteAnnotation(duplicate, first(duplicate))).toThrow();
});
it('rejects incomplete identity metadata instead of adopting it', () => {
  expect(
    readAnchor(JSON.stringify({ ...first(managed()).anchor, authorId: 'invalid' })),
  ).toBeNull();
});
