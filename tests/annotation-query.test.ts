import { expect, it } from 'vitest';
import { annotationEntries } from '../src/annotations/query';

const source =
  '[speaker: Alice]\n[00:10] first%%Review%% phrase.\n[speaker: Bob]\n[00:00] second<!--Check--> thought.';
it('orders annotation results chronologically without rewriting source order', () => {
  expect(
    annotationEntries(source).map((entry) => [entry.startMs, entry.speaker, entry.annotation.text]),
  ).toEqual([
    [0, 'Bob', 'Check'],
    [10000, 'Alice', 'Review'],
  ]);
});
it('searches annotation text, spoken context and speaker, independently of format filtering', () => {
  expect(annotationEntries(source, ' alice ').map((entry) => entry.annotation.text)).toEqual([
    'Review',
  ]);
  expect(annotationEntries(source, 'thought').map((entry) => entry.annotation.text)).toEqual([
    'Check',
  ]);
  expect(annotationEntries(source, 'review', 'html')).toEqual([]);
  expect(annotationEntries(source, '', 'html')).toHaveLength(1);
});
it('does not leak comment contents into the spoken excerpt', () => {
  expect(annotationEntries(source)[0]?.excerpt).toBe('second thought.');
});

it('shows a managed callout time and speaker independently of its physical placement', async () => {
  const { createLegacyAnnotation: createAnnotation } = await import('./helpers/legacy-annotation');
  const original = '[speaker: Alice]\n[00:04] spoken phrase.\n\n[00:10] Next.';
  const start = original.indexOf('[00:04]');
  const after = createAnnotation(
    original,
    start,
    original.indexOf('.\n') + 1,
    'callout',
    'review',
  ).after;
  expect(
    annotationEntries(after).map((entry) => [entry.startMs, entry.speaker, entry.excerpt]),
  ).toEqual([[4000, 'Alice', 'spoken phrase.']]);
});

it('locates plain callouts by physical position without JSON metadata', () => {
  expect(
    annotationEntries('> [!note]\n> Before\n\n[00:04] Speech.\n\n> [!note]\n> After').map(
      (entry) => [entry.startMs, entry.excerpt],
    ),
  ).toEqual([
    [4000, 'Speech.'],
    [4000, 'Speech.'],
  ]);
});
