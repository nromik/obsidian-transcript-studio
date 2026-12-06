import { describe, expect, it } from 'vitest';
import { parsePreviewTime, validTimestampFormat } from '../src/views/timestamp-appearance';
import { formatDisplayTime } from '../src/views/projection';
import { readDisplayOverrides } from '../src/views/display-settings';

describe('timestamp appearance', () => {
  it('validates numeric formats without enclosure syntax', () => {
    for (const value of ['m:ss', 'mm:ss', 'hh:mm:ss', 'mm:ss.SSS', 'hh:mm:ss.SSS'])
      expect(validTimestampFormat(value)).toBe(true);
    for (const value of ['', 'mm:', '(mm:ss)', 'hello'])
      expect(validTimestampFormat(value)).toBe(false);
  });
  it('parses transient preview times without changing source precision', () => {
    expect(parsePreviewTime('02:51')).toBe(171000);
    expect(parsePreviewTime('1:02:03.004')).toBe(3723004);
    expect(parsePreviewTime('61:00')).toBe(3660000);
    for (const value of ['', '-01:00', '02:', '1:60:00'])
      expect(parsePreviewTime(value)).toBeNull();
    expect(formatDisplayTime(3723004, false, 'mm:ss.SSS')).toBe('62:03.004');
  });
  it('preserves custom whitespace and validates saved choices', () => {
    expect(
      readDisplayOverrides({
        timestampOpening: '| ',
        timestampClosing: ' |',
        durationMarker: 'custom',
      }),
    ).toEqual({ timestampOpening: '| ', timestampClosing: ' |', durationMarker: 'custom' });
    expect(readDisplayOverrides({ durationMarker: '<script>' })).toEqual({});
    expect(readDisplayOverrides({ time: 'duration' })).toEqual({
      time: 'duration',
      showTimestamps: true,
    });
  });
});

it('inherits timestamp typography while persisting only validated explicit overrides', () => {
  const local = readDisplayOverrides({
    timestampBold: true,
    timestampItalic: 'true',
    timestampUnderline: false,
  });
  expect(local).toEqual({ timestampBold: true, timestampUnderline: false });
  expect({
    timestampBold: false,
    timestampItalic: true,
    timestampUnderline: true,
    ...local,
  }).toEqual({ timestampBold: true, timestampItalic: true, timestampUnderline: false });
  expect(readDisplayOverrides({})).toEqual({});
});

it('validates custom timestamp colors and preserves explicit theme overrides', () => {
  expect(readDisplayOverrides({ timestampColor: '#12abEF' })).toEqual({
    timestampColor: '#12abEF',
  });
  expect(readDisplayOverrides({ timestampColor: '' })).toEqual({ timestampColor: '' });
  for (const timestampColor of ['red', '#fff', 'url(unsafe)', null, 42])
    expect(readDisplayOverrides({ timestampColor })).toEqual({});
  expect({ timestampColor: '#123456', ...readDisplayOverrides({ timestampColor: '' }) }).toEqual({
    timestampColor: '',
  });
});
