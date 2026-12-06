import { expect, it } from 'vitest';
import { SPEAKER_APPEARANCE, speakerColor, speakerInitials } from '../src/views/speaker-appearance';
import { DEFAULT_DISPLAY_SETTINGS, readDisplayOverrides } from '../src/views/display-settings';

it('uses Unicode code points for initials', () => {
  expect(speakerInitials('  Виталий Присяжнюк ')).toBe('ВП');
  expect(speakerInitials('😀 Speaker')).toBe('😀S');
  expect(speakerInitials('Alice')).toBe('A');
});
it('assigns stable automatic colors and respects single color', () => {
  expect(speakerColor('Alice', SPEAKER_APPEARANCE)).toBe(speakerColor('Alice', SPEAKER_APPEARANCE));
  expect(
    speakerColor('Alice', {
      ...SPEAKER_APPEARANCE,
      speakerColorMode: 'single',
      speakerColor: '#123456',
    }),
  ).toBe('#123456');
});
it('validates sparse appearance overrides without filling defaults', () => {
  expect(
    readDisplayOverrides({
      speakerStyle: 'avatar',
      boldSpeakerName: false,
      speakerColor: '#abcdef',
    }),
  ).toEqual({ speakerStyle: 'avatar', boldSpeakerName: false, speakerColor: '#abcdef' });
  expect(
    readDisplayOverrides({
      speakerStyle: 'invalid',
      speakerColorMode: 'invalid',
      speakerColor: 'url(unsafe)',
    }),
  ).toEqual({});
  expect(DEFAULT_DISPLAY_SETTINGS.speakerStyle).toBe('divider');
  expect(DEFAULT_DISPLAY_SETTINGS.speakers).toBe(true);
});

it('validates and restores individual color maps, including arbitrary speaker keys', () => {
  const colors = JSON.parse(
    '{"Alice":"#abcdef","李":"#123456","__proto__":"#987654","Bad":"url(unsafe)"}',
  ) as unknown;
  const result = readDisplayOverrides({ speakerColors: colors });
  expect(result.speakerColors).toEqual(
    JSON.parse('{"Alice":"#abcdef","李":"#123456","__proto__":"#987654"}'),
  );
  const settings = { ...SPEAKER_APPEARANCE, ...result, speakerColorMode: 'single' as const };
  expect(speakerColor('李', settings)).toBe('#123456');
  expect(speakerColor('__proto__', settings)).toBe('#987654');
  expect(speakerColor('Unassigned', settings)).toBe(SPEAKER_APPEARANCE.speakerColor);
  expect(readDisplayOverrides({ speakerColors: [] })).toEqual({});
});
