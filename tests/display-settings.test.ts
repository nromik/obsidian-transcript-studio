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

it('validates annotation modes and retains format filters independently', () => {
  expect(readDisplayOverrides({ annotationMode: 'expanded', annotationHtml: false })).toEqual({
    annotationMode: 'expanded',
    annotationHtml: false,
  });
  expect(readDisplayOverrides({ annotationMode: 'invalid', annotationHtml: 'true' })).toEqual({});
  expect(DEFAULT_DISPLAY_SETTINGS.annotationMode).toBe('markers');
});

it('retains annotation mode and filters in saved display profiles', async () => {
  const { PROFILES, readProfiles } = await import('../src/views/projection');
  const options = {
    ...PROFILES.Reading,
    annotationMode: 'expanded',
    annotationObsidian: true,
    annotationHtml: false,
    annotationFootnotes: false,
    annotationCallouts: true,
  };
  expect(readProfiles(JSON.parse(JSON.stringify([{ name: 'Annotations', options }])))).toEqual([
    { name: 'Annotations', options },
  ]);
  expect(
    readProfiles([
      {
        name: 'Bad optional values',
        options: { ...PROFILES.Reading, annotationMode: 'invalid', annotationHtml: 'false' },
      },
    ])[0]?.options,
  ).toEqual(PROFILES.Reading);
});

it('accepts Compact without migrating or replacing existing annotation modes', () => {
  for (const annotationMode of ['hidden', 'markers', 'compact', 'expanded'])
    expect(readDisplayOverrides({ annotationMode })).toEqual({ annotationMode });
  expect(DEFAULT_DISPLAY_SETTINGS.annotationMode).toBe('markers');
});

it('persists annotation density independently of visibility and rejects non-boolean values', async () => {
  expect(readDisplayOverrides({ annotationMode: 'hidden', annotationCompactLayout: true })).toEqual(
    { annotationMode: 'hidden', annotationCompactLayout: true },
  );
  expect(readDisplayOverrides({ annotationCompactLayout: 'true' })).toEqual({});
  expect(DEFAULT_DISPLAY_SETTINGS.annotationCompactLayout).toBe(false);
  const { PROFILES, readProfiles } = await import('../src/views/projection');
  const options = { ...PROFILES.Reading, annotationCompactLayout: true };
  expect(readProfiles([{ name: 'Dense', options }])).toEqual([{ name: 'Dense', options }]);
});
