import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { readAnnotations } from '../src/annotations/reader';
import { parseTranscript } from '../src/transcript/parser';

const read = (source: string) => readAnnotations(parseTranscript(source));

describe('annotation reader', () => {
  it('reads every playground format without changing source', () => {
    const source = readFileSync('examples/annotation-playground.md', 'utf8');
    const notes = read(source);
    expect(notes.map((note) => note.kind)).toEqual([
      'obsidian',
      'html',
      'obsidian',
      'obsidian',
      'html',
      'footnote',
      'footnote',
      'footnote',
      'footnote',
      'html',
      'callout',
      'callout',
      'callout',
      'callout',
      'callout',
    ]);
    for (const note of notes) expect(source.slice(note.body.start, note.body.end)).toBe(note.text);
    expect(notes[0]?.segmentStart).toBe(parseTranscript(source).segments[1]?.source.start);
  });
  it.each(['\n', '\r\n'])('keeps exact Unicode and multiline coordinates with %j', (newline) => {
    const source = `[00:00] 😀 same%%first${newline}second%% same<!--other-->`;
    const notes = read(source);
    expect(notes.map((note) => note.text)).toEqual([`first${newline}second`, 'other']);
    expect(notes.map((note) => source.slice(note.source.start, note.source.end))).toEqual([
      `%%first${newline}second%%`,
      '<!--other-->',
    ]);
  });
  it('ignores frontmatter, escapes and code, including longer backtick fences', () => {
    expect(
      read(
        '---\nnote: %%hidden%%\n---\n```md\n%%code%%\n```\n`<!--code-->` \\%%escaped\\%%\n    %%indented%%\n',
      ),
    ).toEqual([]);
  });
  it('resolves shared definitions while preserving distinct reference positions', () => {
    const notes = read('[00:00] claim[^a] and claim[^a].\n\n[^a]: evidence\n    continued');
    expect(notes).toHaveLength(2);
    expect(notes[0]?.body).toEqual(notes[1]?.body);
    expect(notes[0]?.source).not.toEqual(notes[1]?.source);
    expect(notes[0]?.text).toBe('evidence\n    continued');
  });
  it('does not guess duplicate definitions or unfinished comments', () => {
    expect(read('[00:00] x[^a]\n[^a]: one\n[^a]: two\n%%unfinished')).toEqual([]);
  });
  it('handles nested and escaped brackets in inline footnotes', () => {
    expect(read('[00:00] word^[a [link](x) and \\] bracket].')[0]?.text).toBe(
      'a [link](x) and \\] bracket',
    );
  });
});

it('never interprets inline footnote content as speech anchors or speaker boundaries', () => {
  const document = parseTranscript(
    '[00:00] Speech^[review [12:34] nested [link](url)\n[speaker: Fake]\n[00:48] more review] continues.\n[00:10] Next.',
  );
  expect(document.segments.map((segment) => segment.startMs)).toEqual([0, 10000]);
  expect(document.segments.map((segment) => segment.speaker)).toEqual([null, null]);
});
