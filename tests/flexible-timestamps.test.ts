import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { parseTimestamp } from '../src/core/time';
import { parseTranscript } from '../src/transcript/parser';
import { timestampTokens } from '../src/transcript/timestamp-tokens';

const formats = [
  ['0:05', 5000],
  ['00:05', 5000],
  ['00:05.1', 5100],
  ['00:05.12', 5120],
  ['00:05.123', 5123],
  ['00:05.001', 5001],
  ['00:05,123', 5123],
  ['1:02:35', 3755000],
  ['01:02:35.250', 3755250],
  ['125:30', 7530000],
] as const;
it.each(formats)('parses %s as %i ms with every enclosure', (raw, ms) => {
  expect(parseTimestamp(raw)).toBe(ms);
  for (const [open, close] of [
    ['', ''],
    ['[', ']'],
    ['(', ')'],
    ['{', '}'],
    ['<', '>'],
  ]) {
    const token = `${open}${raw}${close}`;
    expect(timestampTokens(`${token} Text`)).toEqual([
      { start: 0, end: token.length, startMs: ms, endMs: null, explicitEnd: false },
    ]);
  }
});
it.each(['-', '–', '—', '→', '-->', '+'])(
  'consumes %s ranges once with exact offsets',
  (separator) => {
    for (const gap of ['', ' ', '\t']) {
      const token = `[00:05${gap}${separator}${gap}00:10.5]`;
      const result = parseTranscript(`😀 ${token} Текст`);
      expect(result.segments).toHaveLength(1);
      expect(result.segments[0]).toMatchObject({
        startMs: 5000,
        endMs: separator === '+' ? 15500 : 10500,
        timestamp: { start: 3, end: 3 + token.length },
      });
    }
  },
);
it.each([
  '00:60',
  '01:60:00',
  '00:05.1234',
  '[00:05)',
  '-00:05',
  '00:',
  '[00:05 - ]',
  '[00:05 + ]',
  '[00:05 + -00:10]',
  '00:05-00:99',
  '00:05 + ',
  '999999999999999:00',
])('does not extract a usable prefix from %s', (bad) => {
  const result = parseTranscript(`${bad} Bad\n[00:20] Good`);
  expect(result.segments.map((segment) => segment.startMs)).toEqual([20000]);
});
it.each(['\n', '\r\n'])('preserves UTF-16 spans and multiple anchors with %j', (newline) => {
  const source = [
    '[speaker: 李]',
    '[00:05] Первый. (00:10) Второй. {00:15} Третий.',
    'Продолжение 😀',
    '- 00:20 List',
    '> [00:25] Quote',
    '**00:30** Emphasis',
    '00:35 One; 00:40 Two',
    'Text [00:45] End',
  ].join(newline);
  const result = parseTranscript(source);
  expect(result.segments.map((segment) => segment.startMs)).toEqual(
    [5, 10, 15, 20, 25, 30, 35, 40, 45].map((n) => n * 1000),
  );
  expect(result.segments.every((segment) => segment.speaker === '李')).toBe(true);
  for (const segment of result.segments) {
    const token = segment.timestamp;
    expect(token).toBeDefined();
    expect(source.slice(token?.start, token?.end)).toMatch(/00:\d\d/);
    expect(segment.source.start).toBe(token?.start);
  }
  expect(result.blocks.map((block) => source.slice(block.start, block.end)).join('')).toBe(source);
  expect(
    result.segments[2] && source.slice(result.segments[2].body.start, result.segments[2].body.end),
  ).toContain('Продолжение 😀');
  expect(result.segments.at(-1)).toMatchObject({ endKnown: false });
});
it.each([
  'Мы встречаемся в 09:00.',
  'Соотношение сторон 16:9.',
  '125 участников.',
  'Версия 1.2.3.',
  '---\ntime: 00:05\n---',
  '```md\n[00:05]\n```',
  '~~~\n00:05\n~~~',
  '    [00:05] Code',
  '\t00:05 Code',
  '`[00:05]`',
  '`` [00:05] ` ``',
  '[[00:05]]',
  '![[00:05]]',
  '[00:05](https://example.com)',
  '![00:05](x.png)',
  '[label [00:05]](url(foo))',
  '[label](\n00:05)',
  '[00:05][ref]',
  '<!--\n[00:05]\n-->',
  '%%\n00:05\n%%',
  '\\[00:05]',
  '<a title="[00:05]">',
  '<https://host/00:05>',
  '> [!note]\n> [00:05] Annotation',
])('excludes Markdown and ordinary prose: %s', (source) => {
  expect(parseTranscript(source).segments).toEqual([]);
  expect(
    parseTranscript(`${source}\n[00:10] Real`).segments.map((segment) => segment.startMs),
  ).toEqual([10000]);
});
it('infers only missing ends, retains explicit pauses and diagnoses local anomalies', () => {
  const result = parseTranscript(
    '00:05 A\n00:05 B\n[00:10-00:12] C\n07:30 Peak\n00:15 D\n[00:14] E\n[00:20+00:00] Zero\n[00:21-00:30] Overlap\n00:25 F\n[00:40-00:35] Reversed\n00:50 Last',
    { mediaDurationMs: 45000 },
  );
  expect(result.segments.slice(0, 3).map((segment) => segment.endMs)).toEqual([
    10000, 10000, 12000,
  ]);
  const codes = result.diagnostics.map((item) => item.code);
  expect(codes).toEqual(
    expect.arrayContaining([
      'out-of-order',
      'timestamp-outlier',
      'zero-duration',
      'overlap',
      'reversed-range',
      'beyond-media',
    ]),
  );
  expect(codes).not.toContain('duplicate-start');
  expect(parseTranscript('00:05 Final', { mediaDurationMs: 10000 }).segments[0]).toMatchObject({
    endMs: 10000,
    endKnown: true,
  });
  expect(parseTranscript('').segments).toEqual([]);
});
it('recognizes all 51 fixture anchors with exact values and excludes invalid operands', () => {
  const source = readFileSync('tests/fixtures/timestamp-parser-fixture.md', 'utf8');
  expect(readFileSync('tests/fixtures/timestamp-parser-expected.md', 'utf8')).toContain('7200000');
  const result = parseTranscript(source, { mediaDurationMs: 7200000 });
  const actual = new Map(
    result.segments.map((segment) => [
      source.slice(segment.body.start, segment.body.end).trim().split(/\s/)[0],
      segment,
    ]),
  );
  const expected = [
    0, 5000, 5001, 5010, 5100, 5120, 5123, 6100, 6120, 6123, 7000, 8100, 9120, 10123, 11000, 12100,
    13120, 14123, 15250, 16000, 17000, 18000, 20000, 26000, 31000, 36000, 41000, 46000, 51000,
    54000, 58000, 60000, 66000, 70100, 75000, 76000, 77000, 85000, 85000, 85001, 90000, 95000,
    100000, 115000, 121000, 3599999, 3600000, 3600000, 4530000, 4530000, 7199000,
  ];
  expected.forEach((ms, index) =>
    expect(actual.get(`T${String(index + 1).padStart(2, '0')}`)?.startMs).toBe(ms),
  );
  expect(result.segments).toHaveLength(57); // 51 anchors, five anomalies, one preserved reversed interval.
  expect(result.chapters.map((chapter) => chapter.startMs)).toEqual([0, 75000]);
  expect(result.blocks.map((block) => source.slice(block.start, block.end)).join('')).toBe(source);
});

it('keeps opaque contexts from leaking across fences and preserves rich chapter titles', () => {
  const source =
    '```\n<!-- [00:05]\n```\n[00:10] Real\n> ~~~\n> 00:15 Code\n> ~~~\n## [00:20] **Title** `code` [link](url)\n[00:25] Next';
  const result = parseTranscript(source);
  expect(result.segments.map((segment) => segment.startMs)).toEqual([10000, 25000]);
  expect(result.chapters[0]?.title).toBe('**Title** `code` [link](url)');
});
it('excludes resolved shortcut reference links without hiding unrelated explicit timestamps', () => {
  const source = '[00:05]\n[00:05]: https://example.com\n[00:10] Real';
  expect(parseTranscript(source).segments.map((segment) => segment.startMs)).toEqual([10000]);
});
it('recognizes bare anchors after an existing speaker marker and preserves marker semantics', () => {
  expect(parseTranscript('[speaker: Alice] 00:05 Text').segments[0]?.startMs).toBe(5000);
  expect(parseTranscript('[speaker: Alice] 00:05 Text').segments[0]?.speaker).toBeNull();
});
it('does not modify supplied fixtures while copying them into the test suite', () => {
  expect(readFileSync('tests/fixtures/timestamp-parser-fixture.md', 'utf8')).toBe(
    readFileSync('examples/transcript-timestamp-test.md', 'utf8'),
  );
  expect(readFileSync('tests/fixtures/timestamp-parser-expected.md', 'utf8')).toBe(
    readFileSync('examples/transcript-timestamp-expected.md', 'utf8'),
  );
});

it('recovers later inline anchors after incomplete markup', () => {
  for (const bad of ['[00:05 broken ', '[00:05 ', '(00:05 ', '{00:05 ']) {
    expect(
      parseTranscript(`${bad}[00:10] Good`).segments.map((segment) => segment.startMs),
    ).toEqual([10000]);
  }
});
it('returns exact source and body boundaries for several inline Unicode fragments', () => {
  const source = '😀 [00:05] Первый. (00:10) Второй. {00:15} Третий.';
  const result = parseTranscript(source);
  const tokens = ['[00:05]', '(00:10)', '{00:15}'];
  expect(result.segments.map((segment) => segment.timestamp)).toEqual(
    tokens.map((token) => ({
      start: source.indexOf(token),
      end: source.indexOf(token) + token.length,
    })),
  );
  expect(
    result.segments.map((segment) => source.slice(segment.body.start, segment.body.end)),
  ).toEqual([' Первый. ', ' Второй. ', ' Третий.']);
});
it('keeps raw speaker names and rejects mismatched chapter delimiters', () => {
  expect(parseTranscript('[speaker: `Alice`]\n00:05 Text').segments[0]?.speaker).toBe('`Alice`');
  expect(parseTranscript('## [00:05) Title').chapters).toHaveLength(0);
});

it('supports every enclosure around full ranges and durations', () => {
  for (const [open, close] of [
    ['', ''],
    ['[', ']'],
    ['(', ')'],
    ['{', '}'],
    ['<', '>'],
  ]) {
    for (const separator of ['-', '–', '—', '→', '-->', '+']) {
      const token = `${open}00:05${separator}00:10${close}`;
      const source = `${token} First\n[00:30] Next`;
      const result = parseTranscript(source);
      expect(result.segments.map((segment) => segment.startMs)).toEqual([5000, 30000]);
      expect(result.segments[0]).toMatchObject({
        timestamp: { start: 0, end: token.length },
        endMs: separator === '+' ? 15000 : 10000,
      });
    }
  }
});
it('ignores indented code inside quotes and incomplete HTML attributes', () => {
  for (const source of ['>     [00:05] Code', '<a title="[00:05]"']) {
    expect(
      parseTranscript(`${source}\n[00:10] Next`).segments.map((segment) => segment.startMs),
    ).toEqual([10000]);
  }
});
