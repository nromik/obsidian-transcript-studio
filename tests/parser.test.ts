import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseTranscript } from '../src/transcript/parser';

const range = '[00:00:01.123-00:00:02.456]';
function preserved(source: string): void {
  const document = parseTranscript(source);
  expect(document.source).toBe(source);
  expect(document.blocks.map((block) => source.slice(block.start, block.end)).join('')).toBe(
    source,
  );
  let end = 0;
  for (const block of document.blocks) {
    expect(block.start).toBe(end);
    end = block.end;
  }
  expect(end).toBe(source.length);
}

describe('transcript parser', () => {
  it('preserves all six example segments and raw metadata', () => {
    const source = readFileSync('examples/transcript.md', 'utf8');
    const result = parseTranscript(source);
    expect(result.segments).toHaveLength(6);
    expect(result.segments.map((segment) => segment.speaker)).toEqual(Array(6).fill('Speaker 1'));
    expect(result.segments[0]?.startMs).toBe(2180);
    expect(result.diagnostics).toEqual([]);
    expect(
      result.frontmatter && source.slice(result.frontmatter.start, result.frontmatter.end),
    ).toContain('language: en');
    preserved(source);
  });
  it.each(['\n', '\r\n'])('preserves multiline Markdown and paragraphs with %j', (newline) => {
    const source = [
      '[speaker: Speaker Alice]',
      range,
      '😀 **first**',
      'continued',
      '',
      range,
      'second',
    ].join(newline);
    const result = parseTranscript(source);
    expect(result.segments.map((segment) => segment.paragraph)).toEqual([1, 2]);
    const first = result.segments[0];
    expect(first && source.slice(first.body.start, first.body.end)).toBe(
      ['😀 **first**', 'continued', '', ''].join(newline),
    );
    preserved(source);
  });
  it('ignores fenced and quoted timestamps, retains unknown headings and callouts', () => {
    const source = [
      '### Alice',
      '```md',
      range,
      'fake',
      '```',
      '~~~~',
      range,
      '~~~~',
      '> [!note]',
      `> ${range}`,
      '> body',
      range,
      'real',
    ].join('\n');
    const result = parseTranscript(source);
    expect(result.segments).toHaveLength(1);
    expect(result.segments[0]?.speaker).toBeNull();
    preserved(source);
  });
  it('diagnoses invalid, reversed, empty, overlapping and out-of-order ranges', () => {
    const source = [
      '[00:99:00.000-00:00:00.000]',
      '[00:00:03.000-00:00:02.000]',
      range,
      'body',
      range,
    ].join('\n');
    const result = parseTranscript(source);
    expect(result.diagnostics.map((diagnostic) => diagnostic.code)).toEqual(
      expect.arrayContaining([
        'invalid-range',
        'reversed-range',
        'empty-body',
        'overlap',
        'out-of-order',
      ]),
    );
    preserved(source);
  });
  it.each([
    '',
    'ordinary note',
    '---\nkey: value\n',
    `${range}\n`,
    `~~~\n${range}\n`,
    '<<<<<<< ours\n=======\n>>>>>>> theirs',
  ])('preserves edge input %j', preserved);
  it('preserves frontmatter timestamps without interpreting them', () => {
    const result = parseTranscript(`---\ntext: |\n  ${range}\n---\n${range}\nbody`);
    expect(result.segments).toHaveLength(1);
  });
  it('does not confuse source order with overlap', () => {
    const result = parseTranscript(
      '[00:00:10.000-00:00:11.000]\nlater\n[00:00:01.000-00:00:02.000]\nearlier',
    );
    expect(result.diagnostics.map((diagnostic) => diagnostic.code)).toEqual(['out-of-order']);
  });
  it('accepts long hours and rejects unsafe time integers', () => {
    expect(parseTranscript('[100:00:00.001-100:00:01.002]\nbody').segments[0]?.startMs).toBe(
      360000001,
    );
    expect(
      parseTranscript('[999999999999:00:00.000-999999999999:00:01.000]\nbody').diagnostics[0]?.code,
    ).toBe('invalid-range');
  });
});

describe('explicit speaker markers', () => {
  it('retains Unicode identities across headings and repeated markers', () => {
    const source = `[speaker :  Виталий Присяжнюк  ]\n${range}\nOne\n## Chapter\n${range}\nTwo\n[speaker: Alice]\n${range}\nThree\n[speaker: Виталий Присяжнюк]\n${range}\nFour`;
    expect(parseTranscript(source).segments.map((segment) => segment.speaker)).toEqual([
      'Виталий Присяжнюк',
      'Виталий Присяжнюк',
      'Alice',
      'Виталий Присяжнюк',
    ]);
    preserved(source);
  });
  it.each([
    '[speaker: ]',
    '[speaker: Alice',
    'text [speaker: Alice]',
    '    [speaker: Alice]',
    '```\n[speaker: Alice]\n```',
    '~~~\n[speaker: Alice]\n~~~',
  ])('ignores invalid or code markers: %s', (marker) => {
    const source = `${marker}\n${range}\nText`;
    expect(parseTranscript(source).segments[0]?.speaker).toBeNull();
    preserved(source);
  });
});

it('treats all Speaker headings as ordinary Markdown without assigning or changing speakers', () => {
  const source = `### Speaker Alice\n${range}\nUnassigned\n[speaker: 李]\n${range}\nAssigned\n### Speaker Bob\n${range}\nStill assigned`;
  const result = parseTranscript(source);
  expect(result.segments.map((segment) => segment.speaker)).toEqual([null, '李', '李']);
  expect(result.blocks.filter((block) => block.kind === 'speaker')).toHaveLength(1);
  preserved(source);
});
