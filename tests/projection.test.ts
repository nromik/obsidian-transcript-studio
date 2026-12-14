import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { displayTime, PROFILES, projectTranscript, readProfiles } from '../src/views/projection';

const source =
  '[speaker: Speaker 1]\n[00:00:01.123-00:00:02.456]\n**first**\n[00:00:03.000-00:00:04.000]\nsecond\n\n[00:00:05.000-00:00:06.000]\nthird\n';

describe('view projection', () => {
  it('changes presentation without altering source or options', () => {
    const sample = readFileSync('examples/transcript.md', 'utf8');
    const snapshot = sample;
    for (const options of Object.values(PROFILES)) {
      const before = JSON.stringify(options);
      const result = projectTranscript(sample, undefined, options);
      expect(
        result.sections
          .flatMap((section) => section.chunks)
          .map((chunk) => chunk.markdown)
          .join(''),
      ).toContain('The discussion begins with a general idea.');
      expect(JSON.stringify(options)).toBe(before);
      expect(sample).toBe(snapshot);
    }
  });
  it('groups paragraphs and shows segment labels only when requested', () => {
    const reading = projectTranscript(source, undefined, PROFILES.Reading).sections[0];
    expect(reading?.chunks).toHaveLength(2);
    expect(reading?.chunks[0]?.markdown).toContain('**first** second');
    expect(reading?.chunks.every((chunk) => chunk.label === '')).toBe(true);
    const transcript = projectTranscript(source, undefined, PROFILES.Transcript).sections[0];
    expect(transcript?.chunks).toHaveLength(3);
    expect(transcript?.chunks[0]?.label).toBe('Speaker 1 · 00:00:01.123–00:00:02.456');
  });
  it('partitions chapters with prefix and preserves inherited speaker', () => {
    const result = projectTranscript(source, ['00:00:03.000 Second'], PROFILES.Transcript);
    expect(result.sections.map((section) => section.title)).toEqual(['Unassigned', 'Second']);
    expect(result.sections[1]?.chunks[0]?.label).toContain('Speaker 1');
    expect(result.sections[0]?.chunks).toHaveLength(1);
  });
  it.each([42, ['00:00:02.000 Unmatched'], ['00:00:03.000 A', '00:00:03.000 B']])(
    'warns and retains source order for invalid chapters %j',
    (chapters) => {
      const result = projectTranscript(source, chapters, PROFILES.Transcript);
      expect(result.warnings.length).toBeGreaterThan(0);
      expect(result.sections).toHaveLength(1);
      expect(result.sections[0]?.chunks).toHaveLength(3);
    },
  );
  it('preserves unknown Markdown and prevents grouping across it', () => {
    const sample = source.replace(
      'second\n',
      'second\n\n## Unknown heading\n\n> [!note]\n> Note\n',
    );
    const result = projectTranscript(sample, undefined, PROFILES.Reading);
    expect(
      result.sections
        .flatMap((section) => section.chunks)
        .map((chunk) => chunk.markdown)
        .join(''),
    ).toContain('## Unknown heading');
    expect(
      result.sections
        .flatMap((section) => section.chunks)
        .flatMap((chunk) => chunk.annotations ?? [])
        .map((note) => note.text)
        .join(''),
    ).toContain('> Note');
  });
  it('does not group speakers or chapter boundaries together', () => {
    const sample = source.replace('[00:00:03.000', '[speaker: Speaker Alice]\n[00:00:03.000');
    expect(projectTranscript(sample, undefined, PROFILES.Reading).sections[0]?.chunks).toHaveLength(
      3,
    );
    expect(
      projectTranscript(source, ['00:00:03.000 Second'], PROFILES.Reading).sections,
    ).toHaveLength(2);
  });
  it('reports malformed source and accepts empty documents', () => {
    expect(projectTranscript('', undefined, PROFILES.Reading).sections).toEqual([]);
    expect(
      projectTranscript('[00:99:00.000-00:00:01.000]', undefined, PROFILES.Reading).warnings[0],
    ).toContain('invalid-range');
  });
  it('retains all transcript content when the source repeats timestamps', () => {
    const repeated = `${source}\n${source}`;
    const result = projectTranscript(repeated, undefined, PROFILES.Transcript);
    expect(result.warnings.some((warning) => warning.includes('duplicate-start'))).toBe(false);
    expect(result.warnings.some((warning) => warning.includes('out-of-order'))).toBe(true);
    const text = result.sections
      .flatMap((section) => section.chunks)
      .map((chunk) => chunk.markdown)
      .join('');
    expect(text.match(/first/g)).toHaveLength(2);
    expect(text.match(/third/g)).toHaveLength(2);
    expect(repeated).toBe(`${source}\n${source}`);
  });
  it('can preserve segment line breaks instead of joining sentences', () => {
    const options = { ...PROFILES.Reading, joinSentences: false };
    expect(projectTranscript(source, undefined, options).sections[0]?.chunks[0]?.markdown).toBe(
      '**first**\nsecond\n\n',
    );
  });
  it.each(['- list item', '```\ncode\n```', 'line  '])(
    'preserves Markdown structure when joining %j',
    (body) => {
      const sample = `[00:00:01.000-00:00:02.000]\n${body}\n[00:00:03.000-00:00:04.000]\nend`;
      expect(
        projectTranscript(sample, undefined, PROFILES.Reading).sections[0]?.chunks[0]?.markdown,
      ).toContain(`${body}\nend`);
    },
  );
  it('round-trips custom profiles through JSON and rejects malformed entries', () => {
    const profiles = [
      { name: 'My reading', options: { ...PROFILES.Reading, joinSentences: false } },
    ];
    const json: unknown = JSON.parse(JSON.stringify(profiles));
    expect(readProfiles(json)).toEqual(profiles);
    expect(
      readProfiles([
        null,
        { name: 'Reading', options: PROFILES.Reading },
        { name: 'broken', options: { mode: 'bad' } },
        ...profiles,
        ...profiles,
      ]),
    ).toEqual(profiles);
    expect(readProfiles({})).toEqual([]);
  });
  it('places each start timestamp before its text inside a joined paragraph', () => {
    const options = { ...PROFILES.Reading, time: 'start' } as const;
    const result = projectTranscript(source, undefined, options);
    expect(result.sections[0]?.chunks[0]).toMatchObject({
      label: '',
      markdown: '(00:00:01) **first** (00:00:03) second\n\n',
    });
    expect(result.sections[0]?.chunks[1]?.markdown).toBe('(00:00:05) third\n');
    expect(source).toContain('[00:00:01.123-00:00:02.456]');
  });
  it('keeps speaker separate and supports inline ranges with precision', () => {
    const options = { ...PROFILES.Transcript, mode: 'paragraph' } as const;
    const chunk = projectTranscript(source, undefined, options).sections[0]?.chunks[0];
    expect(chunk?.label).toBe('Speaker 1');
    expect(chunk?.markdown).toBe(
      '(00:00:01.123–00:00:02.456) **first** (00:00:03.000–00:00:04.000) second\n\n',
    );
  });
  it('preserves block syntax when adding paragraph timestamps', () => {
    const sample = '[00:00:01.000-00:00:02.000]\n```\ncode\n```\n';
    const options = { ...PROFILES.Reading, time: 'start' } as const;
    expect(projectTranscript(sample, undefined, options).sections[0]?.chunks[0]?.markdown).toBe(
      '(00:00:01)\n\n```\ncode\n```\n',
    );
  });
  it('keeps inline times with line-break mode and long hours', () => {
    const sample = '[100:00:01.000-100:00:02.000]\nfirst\n[100:00:03.000-100:00:04.000]\nsecond';
    const options = { ...PROFILES.Reading, time: 'start', joinSentences: false } as const;
    expect(projectTranscript(sample, undefined, options).sections[0]?.chunks[0]?.markdown).toBe(
      '(100:00:01) first\n(100:00:03) second',
    );
  });
  it('formats precision including long hours', () => {
    expect(displayTime(360000001, true)).toBe('100:00:00.001');
    expect(displayTime(1123, false)).toBe('00:00:01');
  });
});

it('uses preserved chapter labels without duplicating canonical positioning time', () => {
  const options = PROFILES.Reading;
  const result = projectTranscript(source, ['00:00:03.000 Intro'], options, {
    '00:00:03.000': '[0:02.9–0:12] — Intro',
  });
  expect(result.sections[1]?.title).toBe('[0:02.9–0:12] — Intro');
  expect(result.sections[1]?.chunks[0]?.markdown).toContain('second');
  expect(
    projectTranscript(source, ['00:00:03.000 Intro'], options, { '00:00:03.000': 42 }).sections[1]
      ?.title,
  ).toBe('Intro');
});

it('labels only paragraph beginnings with the full paragraph range', () => {
  const result = projectTranscript(source, undefined, {
    ...PROFILES.Transcript,
    speakers: false,
    showTimestamps: true,
    paragraphTimestamps: true,
    segmentTimestamps: false,
  });
  expect(result.sections[0]?.chunks.map((chunk) => chunk.label)).toEqual([
    '00:00:01.123–00:00:04.000',
    '',
    '00:00:05.000–00:00:06.000',
  ]);
});

it('does not duplicate timestamps when both paragraph and segment placement are enabled', () => {
  const result = projectTranscript(source, undefined, {
    ...PROFILES.Transcript,
    speakers: false,
    showTimestamps: true,
    paragraphTimestamps: true,
    segmentTimestamps: true,
  });
  expect(result.sections[0]?.chunks.map((chunk) => chunk.label)).toEqual([
    '00:00:01.123–00:00:02.456',
    '00:00:03.000–00:00:04.000',
    '00:00:05.000–00:00:06.000',
  ]);
});
