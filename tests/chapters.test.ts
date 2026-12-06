import { describe, expect, it } from 'vitest';
import { patchFrontmatter, previewChapters, restoreChapterImport } from '../src/chapters/chapters';
const source =
  '[00:00:01.000-00:00:02.000]\nfirst\n[00:00:03.000-00:00:04.000]\nsecond\n[00:00:05.000-00:00:06.000]\nthird';

describe('chapter preview', () => {
  it('matches exact starts and retains unassigned prefix', () => {
    const result = previewChapters(source, '00:00:03.000 Chapter');
    expect(result.errors).toEqual([]);
    expect(result.prefixSegments).toBe(1);
    expect(result.chapters[0]).toEqual({
      startMs: 3000,
      title: 'Chapter',
      timestamp: '00:00:03.000',
    });
  });
  it.each([
    '00:00:02.500 Missing',
    '00:00:03.000 A\n00:00:03.000 B',
    '00:60:00.000 Invalid',
    '00:00:01.000',
    '',
  ])('blocks invalid input %s', (input) => {
    expect(previewChapters(source, input).errors.length).toBeGreaterThan(0);
  });
  it('requires explicit nearest matching within tolerance', () => {
    expect(
      previewChapters(source, '00:00:03.100 Nearby', { nearest: true }).chapters[0]?.timestamp,
    ).toBe('00:00:03.000');
    expect(
      previewChapters(source, '00:00:07.001 Far', { nearest: true }).errors.length,
    ).toBeGreaterThan(0);
    expect(
      previewChapters(source, '00:00:02.000 Tie', { nearest: true }).errors.length,
    ).toBeGreaterThan(0);
  });
  it('blocks ambiguous duplicate segment starts', () => {
    expect(
      previewChapters(`${source}\n[00:00:03.000-00:00:04.000]\nduplicate`, '00:00:03.000 Chapter')
        .errors,
    ).toContain('Line 1: duplicate segment start');
  });
  it('sorts only with explicit confirmation', () => {
    const input = '00:00:05.000 Last\n00:00:01.000 First';
    expect(previewChapters(source, input).errors.length).toBeGreaterThan(0);
    const result = previewChapters(source, input, { sort: true });
    expect(result.errors).toEqual([]);
    expect(result.chapters.map((chapter) => chapter.startMs)).toEqual([1000, 5000]);
  });
  it('blocks unsafe transcript diagnostics', () => {
    expect(
      previewChapters(`${source}\n[00:99:00.000-00:00:00.000]\ninvalid`, '00:00:01.000 Title')
        .errors,
    ).toContain('Transcript: invalid-range');
  });
});
describe('guarded frontmatter patch', () => {
  it.each(['\n', '\r\n'])('preserves exact body bytes with %j', (newline) => {
    const body = `\n[speaker: Speaker 1]\n${source}\n> [!note] unknown\n😀`.replaceAll(
      '\n',
      newline,
    );
    const original = `---${newline}custom: retained${newline}---${newline}${body}`;
    const output = patchFrontmatter(
      original,
      original,
      'custom: retained\nchapters:\n  - 00:00:01.000 First\n',
    );
    expect(
      output.slice(output.indexOf(`${newline}---${newline}`) + `${newline}---${newline}`.length),
    ).toBe(body);
    expect(output).toContain(`custom: retained${newline}`);
  });
  it('adds frontmatter without changing an existing body', () => {
    expect(patchFrontmatter(source, source, 'chapters: []')).toBe(
      `---\nchapters: []\n---\n${source}`,
    );
  });
  it('rejects revision changes, conflict markers and malformed frontmatter', () => {
    expect(() => patchFrontmatter(`${source}changed`, source, '')).toThrow('Source changed');
    expect(() => patchFrontmatter('<<<<<<< ours', '<<<<<<< ours', '')).toThrow('Git conflicts');
    expect(() => patchFrontmatter('---\nunclosed', '---\nunclosed', '')).toThrow('Unclosed');
  });
});

describe('permissive chapter lines', () => {
  it.each([
    '0:03 Intro',
    '(00:03) Intro',
    '[00:03] Intro',
    '{00:03} Intro',
    '<00:03> Intro',
    '00:03 - Intro',
    '00:03 — Intro',
    '00:03: Intro',
    '- [00:03] Intro',
    '1. (00:03) Intro',
    '## [00:03] Intro',
    'Intro [00:03]',
    '[00:03–00:05] Intro',
    '(00:03-00:05) Intro',
    '3s Intro',
    '3 сек Intro',
    '3 Intro',
    '00:00:03,000 Intro',
    '0:03.0 Intro',
  ])('extracts first time from %s', (line) => {
    const result = previewChapters(source, line);
    expect(result.errors).toEqual([]);
    expect(result.chapters[0]).toEqual({
      startMs: 3000,
      timestamp: '00:00:03.000',
      title: 'Intro',
    });
    expect(result.warnings.length).toBeGreaterThan(0);
  });
  it('uses the first time and warns about ignored range end', () => {
    const result = previewChapters(source, '[0:01–0:05] Full title');
    expect(result.chapters[0]?.startMs).toBe(1000);
    expect(result.warnings.join(' ')).toContain('range end ignored');
  });
  it('warns about nearest matching without losing the title', () => {
    const result = previewChapters(source, '0:02.9 Intro', { nearest: true });
    expect(result.errors).toEqual([]);
    expect(result.warnings.join(' ')).toContain('00:00:02.900 matched to 00:00:03.000');
  });
  it('accepts long minutes, hours and explicit seconds', () => {
    const long = '[01:30:00.500-01:30:01.000]\nbody';
    for (const input of ['90:00.5 Intro', '1:30:00,5 Intro', '5400.5s Intro']) {
      expect(previewChapters(long, input).chapters[0]?.startMs).toBe(5400500);
      expect(previewChapters(long, input).errors).toEqual([]);
    }
  });
  it.each(['No time here', '00:99 Bad', '0:03', '999999999999999999999999999999s Huge'])(
    'reports invalid lines without silently dropping them: %s',
    (line) => {
      expect(previewChapters(source, line).errors.length).toBeGreaterThan(0);
    },
  );
  it('preserves canonical titles containing other times across reimport', () => {
    const input = '00:00:03.000 Discuss 0:05 later';
    const result = previewChapters(source, input);
    expect(result.chapters[0]?.title).toBe('Discuss 0:05 later');
    expect(result.warnings).toEqual([]);
  });
});
describe('chapter undo', () => {
  it.each(['\n', '\r\n'])(
    'restores exact original text including YAML and newlines %j',
    (newline) => {
      const before = `---${newline}# keep comment${newline}custom: yes${newline}---${newline}${source}`;
      const after = patchFrontmatter(before, before, 'custom: yes\nchapters: []');
      expect(restoreChapterImport(after, after, before)).toBe(before);
      expect(() => restoreChapterImport(`${after}new edit`, after, before)).toThrow('Undo refused');
    },
  );
});

describe('configurable nearest tolerance', () => {
  const distant = '[00:00:10.000-00:00:11.000]\nbody';
  it('can match farther than one second only with a supplied tolerance', () => {
    expect(previewChapters(distant, '0:07 Intro', { nearest: true }).errors.length).toBeGreaterThan(
      0,
    );
    const result = previewChapters(distant, '0:07 Intro', { nearest: true, toleranceMs: 3000 });
    expect(result.errors).toEqual([]);
    expect(result.chapters[0]?.startMs).toBe(10000);
    expect(result.warnings.join(' ')).toContain('matched to');
    expect(
      previewChapters(distant, '0:07 Intro', { nearest: false, toleranceMs: 3000 }).errors.length,
    ).toBeGreaterThan(0);
  });
  it.each([-1, NaN, Infinity, 0.5, Number.MAX_SAFE_INTEGER + 1])(
    'blocks invalid tolerance %s',
    (toleranceMs) => {
      expect(
        previewChapters(distant, '0:10 Intro', { nearest: true, toleranceMs }).errors.join(' '),
      ).toContain('Nearest tolerance');
    },
  );
  it('supports zero tolerance and keeps ties ambiguous at a wider tolerance', () => {
    expect(
      previewChapters(distant, '0:10 Intro', { nearest: true, toleranceMs: 0 }).errors,
    ).toEqual([]);
    expect(
      previewChapters(distant, '0:09.9 Intro', { nearest: true, toleranceMs: 0 }).errors.length,
    ).toBeGreaterThan(0);
    const tie = '[00:00:01.000-00:00:02.000]\none\n[00:00:09.000-00:00:10.000]\ntwo';
    expect(
      previewChapters(tie, '0:05 Intro', { nearest: true, toleranceMs: 5000 }).errors.join(' '),
    ).toContain('no unambiguous');
  });
});

describe('canonical chapter input', () => {
  it('normalizes soft input to precise matched times and titles', () => {
    const result = previewChapters(source, '## [0:02.9–0:12] — Intro', { nearest: true });
    expect(result.errors).toEqual([]);
    expect(result.chapters[0]).toEqual({
      startMs: 3000,
      timestamp: '00:00:03.000',
      title: 'Intro',
    });
  });
});
