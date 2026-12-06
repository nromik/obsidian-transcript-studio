import { describe, expect, it } from 'vitest';
import { parseTimestamp } from '../src/core/time';

describe('parseTimestamp', () => {
  it('preserves milliseconds', () => {
    expect(parseTimestamp('00:01:38.123')).toBe(98_123);
    expect(parseTimestamp('01:02:03.456')).toBe(3_723_456);
  });
  it('rejects invalid timestamps', () => {
    expect(parseTimestamp('00:60:00.000')).toBeNull();
    expect(parseTimestamp('00:01:38')).toBe(98_000);
  });
});
