import { expect, it } from 'vitest';
import { readChapterSettings } from '../src/chapters/dialog-settings';

it('loads valid partial settings and ignores malformed values without trusting stored input', () => {
  expect(
    readChapterSettings({ toleranceMs: 2500, nearest: false, debug: true, input: 'private' }),
  ).toEqual({ toleranceMs: 2500, nearest: false, debug: true, merge: false, sort: false });
  for (const toleranceMs of [-1, NaN, Infinity, 1.5, '5000', Number.MAX_SAFE_INTEGER + 1]) {
    expect(readChapterSettings({ toleranceMs, debug: 'true' }).toleranceMs).toBe(1000);
    expect(readChapterSettings({ toleranceMs, debug: 'true' }).debug).toBe(false);
  }
  expect(readChapterSettings(null)).toEqual(readChapterSettings(undefined));
  expect(readChapterSettings({ toleranceMs: 0 }).toleranceMs).toBe(0);
});
