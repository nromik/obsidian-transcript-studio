import { expect, it } from 'vitest';
import { PROFILES, projectTranscript } from '../src/views/projection';

it('keeps annotation display and format filters independent without modifying speech or source', () => {
  const source = '[00:00] word%%note%% and phrase<!--review-->.';
  const project = (annotationMode: 'hidden' | 'markers' | 'expanded', annotationHtml = true) =>
    projectTranscript(source, undefined, {
      ...PROFILES.Transcript,
      annotationMode,
      annotationHtml,
    });
  const part = (projection: ReturnType<typeof project>) =>
    projection.sections[0]?.chunks[0]?.parts?.[0];
  expect(part(project('hidden'))?.annotations).toEqual([]);
  expect(part(project('markers'))?.annotations).toHaveLength(2);
  expect(part(project('expanded', false))?.annotations?.map((note) => note.text)).toEqual(['note']);
  for (const mode of ['hidden', 'markers', 'expanded'] as const)
    expect(part(project(mode))?.bodyMarkdown).toBe(' word and phrase.');
  expect(source).toBe('[00:00] word%%note%% and phrase<!--review-->.');
});

it('filters standalone callouts and removes shared definitions from derived speech', () => {
  const source = '[00:00] Speech[^a].\n\n> [!note]\n> review\n\n[00:10] next.\n\n[^a]: evidence';
  const visible = projectTranscript(source, undefined, {
    ...PROFILES.Transcript,
    annotationMode: 'markers',
  });
  expect(
    visible.sections
      .flatMap((section) => section.chunks)
      .flatMap((chunk) => chunk.annotations ?? [])
      .map((note) => note.kind),
  ).toEqual(['callout']);
  const hidden = projectTranscript(source, undefined, {
    ...PROFILES.Transcript,
    annotationMode: 'hidden',
  });
  const markdown = hidden.sections
    .flatMap((section) => section.chunks)
    .map((chunk) => chunk.markdown)
    .join('');
  expect(markdown).not.toContain('evidence');
  expect(markdown).not.toContain('review');
  expect(markdown).toContain('Speech.');
});

it('renders a managed callout whose metadata starts inside the preceding speech block', async () => {
  const { createLegacyAnnotation: createAnnotation } = await import('./helpers/legacy-annotation');
  const original = '[00:00] Speech.\n\n[00:10] Next.';
  const after = createAnnotation(
    original,
    0,
    original.indexOf('.\n') + 1,
    'callout',
    'Review',
  ).after;
  const projection = projectTranscript(after, undefined, {
    ...PROFILES.Transcript,
    annotationMode: 'markers',
  });
  const notes = projection.sections
    .flatMap((section) => section.chunks)
    .flatMap((chunk) => chunk.annotations ?? []);
  expect(notes.map((note) => note.kind)).toEqual(['callout']);
  expect(notes[0]?.text).toContain('Review');
});

it.each([2, 4, 8])(
  'does not project %i boundary line breaks as annotation padding or empty chunks',
  (count) => {
    const separator = '\n'.repeat(count);
    const source = `[00:00] First paragraph.\n\nSecond paragraph.${separator}> [!note]\n> Review${separator}[00:10] Next.`;
    const chunks = projectTranscript(source, undefined, {
      ...PROFILES.Transcript,
      annotationMode: 'expanded',
    }).sections.flatMap((section) => section.chunks);
    const callouts = chunks.filter((chunk) =>
      chunk.annotations?.some((note) => note.kind === 'callout'),
    );
    expect(callouts).toHaveLength(1);
    expect(callouts[0]?.markdown).toBe('');
    expect(
      chunks.filter((chunk) => !chunk.markdown.trim() && !chunk.annotations?.length),
    ).toHaveLength(0);
    expect(chunks[0]?.parts?.[0]?.bodyMarkdown).toContain('First paragraph.\n\nSecond paragraph.');
  },
);
