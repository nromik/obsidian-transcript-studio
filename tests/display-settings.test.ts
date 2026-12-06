import { describe, expect, it } from 'vitest';
import { DEFAULT_DISPLAY_SETTINGS, readDisplayOverrides } from '../src/views/display-settings';

describe('display overrides', () => {
  it('keeps only explicit valid fields without filling defaults', () => {
    expect(
      readDisplayOverrides({ speakers: true, time: 'bad', mode: 'chapter', extra: 1 }),
    ).toEqual({ speakers: true });
    expect(readDisplayOverrides(null)).toEqual({});
  });
  it('inherits global fields and retains inactive values', () => {
    const local = readDisplayOverrides({ milliseconds: true, time: 'none' });
    const global = { ...DEFAULT_DISPLAY_SETTINGS, speakers: true };
    expect({ ...global, ...local }).toMatchObject({
      speakers: true,
      milliseconds: true,
      time: 'start',
      showTimestamps: false,
    });
    expect(global.milliseconds).toBe(false);
    expect(local.milliseconds).toBe(true);
  });
});
