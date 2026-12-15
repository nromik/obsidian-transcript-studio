import { describe, expect, it } from 'vitest';
import sharp from 'sharp';
import { validateImage } from '../scripts/screenshots/validate.mjs';
import { profiles, scenarios, blocked } from '../scripts/screenshots/scenarios.mjs';

describe('screenshot output contract', () => {
  it.each(Object.entries(profiles))(
    'validates native %s dimensions and WebP encoding',
    async (_, size) => {
      const image = sharp({ create: { ...size, channels: 3, background: '#123456' } });
      await expect(validateImage(await image.webp().toBuffer(), size)).resolves.toBeUndefined();
      await expect(validateImage(await image.png().toBuffer(), size)).rejects.toThrow();
      await expect(
        validateImage(await image.webp().toBuffer(), { width: 900, height: 1600 }),
      ).rejects.toThrow();
    },
  );
  it('keeps unsupported playback out of publishable scenarios', () => {
    expect(blocked.playback).toBeTruthy();
    expect(blocked['active-highlighting']).toBeTruthy();
    expect(scenarios.playback).toBeUndefined();
  });
});
