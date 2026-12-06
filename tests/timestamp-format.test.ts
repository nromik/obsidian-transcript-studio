import { expect, it } from 'vitest';
import { formatDisplayTime, projectTranscript, PROFILES } from '../src/views/projection';
import { readDisplayOverrides } from '../src/views/display-settings';

it('formats padded, compact, long, literal and millisecond times consistently', () => {
  expect(formatDisplayTime(90123, false, 'm:ss')).toBe('1:30');
  expect(formatDisplayTime(90123, true, 'hh:mm:ss')).toBe('00:01:30');
  expect(formatDisplayTime(90123, false, 'm мин s сек')).toBe('1 мин 30 сек');
  expect(formatDisplayTime(360000001, true, 'h:mm:ss')).toBe('100:00:00');
  expect(formatDisplayTime(3690000, false, 'm:ss')).toBe('61:30');
  expect(formatDisplayTime(90000, false, 'm [minutes] s [seconds]')).toBe('1 minutes 30 seconds');
});

it('uses the same format in paragraphs and segment labels and preserves source', () => {
  const source = '[00:01:30.123-00:01:32.456]\nText\n';
  const options = {
    ...PROFILES.Reading,
    time: 'range',
    timestampFormat: 'm:ss',
    showTimestamps: true,
  } as const;
  const paragraph = projectTranscript(source, undefined, options).sections[0]?.chunks[0];
  const segment = projectTranscript(source, undefined, { ...options, mode: 'segment' }).sections[0]
    ?.chunks[0];
  expect(paragraph?.markdown).toBe('(1:30–1:32) Text\n');
  expect(segment?.label).toBe('1:30–1:32');
  expect(
    projectTranscript(source, undefined, { ...options, time: 'duration' }).sections[0]?.chunks[0]
      ?.markdown,
  ).toBe('(0:02) Text\n');
  expect(
    projectTranscript(source, undefined, { ...options, showTimestamps: false }).sections[0]
      ?.chunks[0]?.markdown,
  ).toBe('Text\n');
  expect(source).toBe('[00:01:30.123-00:01:32.456]\nText\n');
});

it('migrates hidden legacy times and validates saved format values', () => {
  expect(readDisplayOverrides({ time: 'none', milliseconds: true })).toEqual({
    time: 'start',
    showTimestamps: false,
    milliseconds: true,
  });
  expect(readDisplayOverrides({ time: 'range' })).toEqual({ time: 'range', showTimestamps: true });
  expect(readDisplayOverrides({ timestampFormat: '' })).toEqual({});
  expect(readDisplayOverrides({ timestampFormat: 'm:ss' })).toEqual({ timestampFormat: 'm:ss' });
});

it('uses explicit fractional precision independently of the legacy milliseconds preference', () => {
  expect(formatDisplayTime(90123, true, 'm:ss.f')).toBe('1:30.1');
  expect(formatDisplayTime(90123, true, 'm:ss.ff')).toBe('1:30.12');
  expect(formatDisplayTime(90123, true, 'm:ss.fff')).toBe('1:30.123');
  expect(formatDisplayTime(90123, true, 'm:ss,ff')).toBe('1:30,12');
  expect(formatDisplayTime(90123, true, 'm:ss.fffffff')).toBe('1:30.1230000');
  expect(formatDisplayTime(90001, true, 'm:ss.ff')).toBe('1:30.00');
  expect(formatDisplayTime(90999, true, 'm:ss.ff')).toBe('1:30.99');
  expect(formatDisplayTime(90123, false, 'm:ss.ff')).toBe('1:30.12');
  expect(formatDisplayTime(90123, false, 'm:ss,ff')).toBe('1:30,12');
  expect(formatDisplayTime(90123, true, 'm:ss [fff]')).toBe('1:30 fff');
});

it('omits hours when absent from the format and ignores tokens inside literal text', () => {
  expect(formatDisplayTime(3690123, false, 'mm:ss')).toBe('61:30');
  expect(formatDisplayTime(3690123, false, 'm [hours] ss')).toBe('61 hours 30');
});

it('shows one timestamp for a whole paragraph or no body timestamps for chapters only', () => {
  const source =
    '[00:00:01.000-00:00:02.000]\nFirst\n[00:00:03.000-00:00:04.000]\nSecond\n\n[00:00:05.000-00:00:06.000]\nThird\n';
  const options = {
    ...PROFILES.Reading,
    showTimestamps: true,
    time: 'range',
    timestampFormat: 'm:ss',
    segmentTimestamps: false,
    paragraphTimestamps: true,
  } as const;
  const chunks = projectTranscript(source, undefined, options).sections[0]?.chunks;
  expect(chunks?.[0]?.markdown).toBe('(0:01–0:04) First Second\n\n');
  expect(chunks?.[1]?.markdown).toBe('(0:05–0:06) Third\n');
  expect(
    projectTranscript(source, undefined, { ...options, paragraphTimestamps: false }).sections[0]
      ?.chunks[0]?.markdown,
  ).toBe('First Second\n\n');
});

it('escapes token characters without affecting hour detection or fractions', () => {
  expect(formatDisplayTime(3690123, false, String.raw`m \h ss`)).toBe('61 h 30');
  expect(formatDisplayTime(90123, false, String.raw`m \m s \s \f`)).toBe('1 m 30 s f');
  expect(formatDisplayTime(90123, true, String.raw`ss.fff [ms]`)).toBe('30.123 ms');
});

it('preserves precision for legacy callers without an explicit format', () => {
  expect(formatDisplayTime(90123, true)).toBe('00:01:30.123');
  expect(formatDisplayTime(90123, false)).toBe('00:01:30');
});
