import { expect, it } from 'vitest';
import { createAnnotation, deleteAnnotation, editAnnotation } from '../src/annotations/edit';
import { readAnnotations } from '../src/annotations/reader';
import { parseTranscript } from '../src/transcript/parser';

function first(source: string) {
  const note = readAnnotations(parseTranscript(source))[0];
  if (!note) throw new Error('missing fixture annotation');
  return note;
}
it.each(['obsidian', 'html', 'footnote'] as const)(
  'creates and removes %s without changing surrounding source',
  (kind) => {
    const source = '[00:00] 😀 same same.\r\n[00:10] Next.';
    const offset = source.indexOf(' same.') + 5;
    const change = createAnnotation(source, 0, offset, kind, 'line one\nline two');
    const note = first(change.after);
    expect(note.kind).toBe(kind);
    if (kind === 'obsidian') {
      expect(change.after).toContain('%%line one\\nline two%%');
      expect(change.after.split(/\r?\n/)).toHaveLength(2);
      expect(note.text).toBe('line one\nline two');
    }
    expect(note.source.start).toBe(offset);
    expect(deleteAnnotation(change.after, note).after).toBe(source);
    expect(change.before).toBe(source);
  },
);
it('edits one comment while preserving every surrounding byte and line ending', () => {
  const source = '[00:00] word%%old%% rest\r\n[00:10] next';
  expect(editAnnotation(source, first(source), 'new\nline').after).toBe(
    '[00:00] word%%new\\nline%% rest\r\n[00:10] next',
  );
});
it('decodes stored escapes for editing and encodes them exactly once on save', () => {
  const source = '[00:00] word%%line one\\npath C:\\\\notes%% rest';
  const note = first(source);
  expect(note.text).toBe('line one\npath C:\\notes');
  expect(editAnnotation(source, note, note.text).after).toBe(source);
  const after = editAnnotation(source, note, `${note.text}\nnext`).after;
  expect(after).toBe('[00:00] word%%line one\\npath C:\\\\notes\\nnext%% rest');
  expect(first(after).text).toBe('line one\npath C:\\notes\nnext');
});
it('rejects stale targets and closing delimiters', () => {
  const source = '[00:00] word%%old%%';
  const note = first(source);
  expect(() => editAnnotation(source.replace('old', 'new'), note, 'replacement')).toThrow();
  expect(() => editAnnotation(source, note, 'bad%%tail')).toThrow();
  expect(() => createAnnotation(source, 0, 12, 'html', '-->')).toThrow();
  expect(() => createAnnotation(source, 0, 14, 'obsidian', 'inside')).toThrow();
});
it('deletes only one shared footnote reference and safely edits its shared definition', () => {
  const source = '[00:00] one[^a] two[^a].\n\n[^a]: old';
  expect(deleteAnnotation(source, first(source)).after).toBe('[00:00] one two[^a].\n\n[^a]: old');
  const after = editAnnotation(source, first(source), 'new\ncontinued').after;
  expect(after).toBe('[00:00] one[^a] two[^a].\n\n[^a]: new\n    continued');
  expect(readAnnotations(parseTranscript(after))).toHaveLength(2);
});
it('preserves the quote envelope when editing a callout and rejects unquoted injected anchors', () => {
  const source = '[00:00] words\n\n> [!note] Title\n> old\n[00:10] next';
  expect(editAnnotation(source, first(source), '> [!tip] New\n> changed').after).toBe(
    '[00:00] words\n\n> [!tip] New\n> changed\n\n[00:10] next',
  );
  expect(() => editAnnotation(source, first(source), '> [!note]\n[00:20] injected')).toThrow();
});

it('requires the block writer for callout creation', () => {
  expect(() => createAnnotation('[00:00] speech', 0, 14, 'callout', 'review')).toThrow();
});

it.each(['\n', '\r\n'])('round-trips plain HTML comments with %j line endings', (newline) => {
  const source = `[00:00] 😀 same same.${newline}[00:10] Next.`;
  const start = source.lastIndexOf('same');
  const end = start + 4;
  const text = 'Review **this**\n\n[00:30] literal timestamp\nC:\\notes @Roman';
  const change = createAnnotation(
    source,
    0,
    end,
    'html',
    text,
    { start, end },
    {
      displayName: 'Author',
      createdAt: '2026-12-14',
    },
  );
  const normalized = text.replace(/\n/g, newline);
  expect(change.after).toBe(source.slice(0, end) + `<!--${normalized}-->` + source.slice(end));
  const note = first(change.after);
  expect(note.text).toBe(normalized);
  expect(note.anchor).toBeUndefined();
  expect(note.comment).toBeUndefined();
  expect(parseTranscript(change.after).segments.map((segment) => segment.startMs)).toEqual([
    0, 10000,
  ]);
  expect(editAnnotation(change.after, note, 'Updated').after).toBe(
    source.slice(0, end) + '<!--Updated-->' + source.slice(end),
  );
  expect(deleteAnnotation(change.after, note).after).toBe(source);
});

it.each(['bad-->tail', '<!--nested', 'two--dashes'])(
  'rejects invalid HTML comment text %j',
  (text) => {
    expect(() => createAnnotation('[00:00] speech', 0, 14, 'html', text)).toThrow(
      'The annotation contains a closing delimiter or an invalid Markdown envelope.',
    );
  },
);
