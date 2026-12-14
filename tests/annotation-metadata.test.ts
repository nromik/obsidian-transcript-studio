import { afterEach, expect, it } from 'vitest';
import { annotationHoverText, annotationMetadata } from '../src/annotations/metadata';
import { getLocale, setLocale } from '../src/i18n';
import { parseTranscript } from '../src/transcript/parser';
import { readAnnotations } from '../src/annotations/reader';
import { anchorMetadata } from '../src/annotations/anchor';

function note(prefix = '', body = 'Comment') {
  const item = readAnnotations(parseTranscript(`[00:00] word%%${prefix}${body}%%`))[0];
  if (!item) throw new Error('missing annotation');
  return item;
}
afterEach(() => setLocale('en'));

it.each([
  ['', '', ''],
  ['@Roman ', 'Roman', ''],
  ['2026-12-10 ', '', 'Dec 10, 2026'],
  ["@'Roman Smith' 2026-12-10 ", 'Roman Smith', 'Dec 10, 2026'],
])('formats only metadata present in %s', (prefix, author, date) => {
  expect(annotationMetadata(note(prefix), 'en-US', 'America/Los_Angeles')).toEqual({
    author,
    date,
    savedDate: date ? '2026-12-10' : '',
  });
  expect(note(prefix).text).toBe('Comment');
});
it('converts datetimes to the chosen zone while keeping calendar-only dates unchanged', () => {
  expect(
    annotationMetadata(note('2026-12-10T00:30:00Z '), 'en-US', 'America/Los_Angeles').date,
  ).toBe('Dec 9, 2026, 4:30 PM');
  expect(annotationMetadata(note('2026-12-10T00:30:00Z '), 'en-US', 'Asia/Tokyo').date).toBe(
    'Dec 10, 2026, 9:30 AM',
  );
  expect(annotationMetadata(note('2026-12-10 '), 'en-US', 'America/Los_Angeles').date).toBe(
    'Dec 10, 2026',
  );
});
it('uses the current UI locale and retains regional locale information', () => {
  setLocale('ru-RU');
  expect(getLocale()).toBe('ru-RU');
  expect(annotationMetadata(note('2026-12-10 ')).date).toContain('дек');
  setLocale('en-GB');
  expect(annotationMetadata(note('2026-12-10 ')).date).toBe('10 Dec 2026');
});
it('displays original legacy author and creation time, not editedAt', () => {
  const source =
    '[00:00] word' +
    anchorMetadata({
      version: 1,
      startMs: 0,
      start: 0,
      end: 4,
      quote: 'word',
      prefix: '',
      suffix: '',
      id: '00000000-0000-4000-8000-000000000001',
      authorId: '00000000-0000-4000-8000-000000000002',
      displayName: 'Legacy author',
      createdAt: '2026-12-10T00:30:00Z',
      editedAt: '2026-12-11T00:30:00Z',
    }) +
    '%%Comment%%';
  const legacy = readAnnotations(parseTranscript(source))[0];
  if (!legacy) throw new Error('missing legacy note');
  expect(annotationMetadata(legacy, 'en-US', 'America/Los_Angeles')).toEqual({
    author: 'Legacy author',
    savedDate: '2026-12-10T00:30:00Z',
    date: 'Dec 9, 2026, 4:30 PM',
  });
});
it('keeps no-metadata tooltips free of empty headings or separators', () => {
  expect(annotationHoverText([note()])).toBe('Comment');
  expect(annotationHoverText([note('@Roman ')])).toBe('Roman\nComment');
});
it('bounds long Unicode and grouped hover content while retaining the full stored text', () => {
  const long = note('@Roman 2026-12-10 ', '😀'.repeat(1000));
  const hover = annotationHoverText([long, long, long]);
  expect(Array.from(hover).length).toBeLessThan(500);
  expect(hover).toContain('Roman');
  expect(hover).toContain('…');
  expect(hover).toContain('+1 more annotations');
  expect(long.text).toBe('😀'.repeat(1000));
});

it('preserves soft lines and paragraph breaks in the bounded plain-text hover preview', () => {
  const annotation = note('', 'First\nSecond\nThird\n\nNew paragraph');
  expect(annotationHoverText([annotation])).toBe('First\nSecond\nThird\n\nNew paragraph');
  expect(annotation.text).toBe('First\nSecond\nThird\n\nNew paragraph');
});
