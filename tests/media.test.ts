import { expect, it } from 'vitest';
import { activeSegment, youtubeId } from '../src/media/timing';
import { PROFILES, projectTranscript } from '../src/views/projection';

it.each([
  'https://www.youtube.com/watch?v=M7lc1UVf-VE&t=3s',
  'https://youtu.be/M7lc1UVf-VE',
  'https://youtube.com/embed/M7lc1UVf-VE',
  'https://m.youtube.com/shorts/M7lc1UVf-VE',
  'https://youtube.com/live/M7lc1UVf-VE',
])('accepts supported YouTube URL %s', (url) => {
  expect(youtubeId(url)).toBe('M7lc1UVf-VE');
});
it.each([
  null,
  42,
  'javascript:alert(1)',
  'http://youtube.com/watch?v=M7lc1UVf-VE',
  'https://youtube.com.evil.org/watch?v=M7lc1UVf-VE',
  'https://youtube.com@evil.org/watch?v=M7lc1UVf-VE',
  'https://user@youtube.com/watch?v=M7lc1UVf-VE',
  'https://youtu.be/invalid',
  'https://youtube.com/playlist?list=M7lc1UVf-VE',
])('rejects unsupported or unsafe video property %j', (value) => {
  expect(youtubeId(value)).toBeNull();
});
it('tracks boundaries, gaps, overlaps and backwards seeks without changing source order', () => {
  const segments = [
    { startMs: 1000, endMs: 6000 },
    { startMs: 2000, endMs: 3000 },
    { startMs: 7000, endMs: 8000 },
  ];
  expect(activeSegment(segments, 999)).toBeUndefined();
  expect(activeSegment(segments, 1000)).toBe(segments[0]);
  expect(activeSegment(segments, 2000)).toBe(segments[1]);
  expect(activeSegment(segments, 3000)).toBe(segments[0]);
  expect(activeSegment(segments, 6000)).toBeUndefined();
  expect(activeSegment(segments, 7500)).toBe(segments[2]);
  expect(activeSegment(segments, 1200)).toBe(segments[0]);
  expect(activeSegment([], 0)).toBeUndefined();
});
it('keeps each segment timing when reading paragraphs hide timestamps', () => {
  const source = '[00:00:01.000-00:00:02.000]\nfirst\n[00:00:03.000-00:00:04.000]\nsecond';
  const chunk = projectTranscript(source, undefined, PROFILES.Reading).sections[0]?.chunks[0];
  expect(chunk?.markdown).toBe('first second');
  expect(chunk?.parts?.map(({ startMs, endMs }) => [startMs, endMs])).toEqual([
    [1000, 2000],
    [3000, 4000],
  ]);
  expect(chunk?.parts?.map((part) => source.slice(part.sourceStart, part.sourceStart + 1))).toEqual(
    ['[', '['],
  );
});
