import { expect, it } from 'vitest';
import { screenshotReadme } from '../scripts/screenshots/report.mjs';

it('embeds successful captures and reports unavailable scenarios without broken images', () => {
  const markdown = screenshotReadme({
    captures: [{ profile: 'readme', scenario: 'annotations', theme: 'dark' }],
    blocked: [
      { profile: 'community', scenario: 'playback', theme: 'light', reason: 'Unavailable' },
    ],
    failures: [{ profile: 'readme', scenario: 'reading', theme: 'light' }],
  });
  expect(markdown).toContain('![annotations-dark](readme/annotations-dark.webp)');
  expect(markdown).toContain('community / playback-light: Unavailable');
  expect(markdown).toContain('readme / reading-light');
  expect(markdown.match(/!\[/g)).toHaveLength(1);
  expect(markdown).toContain('[Capture details](report.json)');
});
