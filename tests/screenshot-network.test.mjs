import { expect, it } from 'vitest';
import { allowScreenshotRequest } from '../scripts/screenshots/network.mjs';

it('allows YouTube dependencies only for the explicitly selected online example', () => {
  expect(allowScreenshotRequest('meaning-of-life', 'https://www.youtube.com/iframe_api')).toBe(
    true,
  );
  expect(
    allowScreenshotRequest('meaning-of-life', 'https://rr1.googlevideo.com/videoplayback'),
  ).toBe(true);
  expect(allowScreenshotRequest('reading', 'https://www.youtube.com/iframe_api')).toBe(false);
  expect(allowScreenshotRequest('meaning-of-life', 'http://www.youtube.com/iframe_api')).toBe(
    false,
  );
  expect(allowScreenshotRequest('meaning-of-life', 'https://youtube.com.example.org/')).toBe(false);
  expect(allowScreenshotRequest('meaning-of-life', 'https://example.org/')).toBe(false);
});
