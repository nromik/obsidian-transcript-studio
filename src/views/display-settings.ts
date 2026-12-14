import { SPEAKER_APPEARANCE, SPEAKER_STYLES } from './speaker-appearance';
import type { SpeakerAppearance } from './speaker-appearance';
import { TIMESTAMP_APPEARANCE, ENCLOSURES, MARKERS } from './timestamp-appearance';
import type { TimestampAppearance } from './timestamp-appearance';
import { PROFILES } from './projection';
import type { ViewOptions } from './projection';

export type DisplaySettings = ViewOptions &
  TimestampAppearance &
  SpeakerAppearance & {
    readonly followByDefault: boolean;
    transcriptWidth: 'obsidian' | 'custom' | 'full';
    transcriptMaxWidth: number;
    showTimestamps: boolean;
    timestampFormat: string;
    chapterTimestamps: boolean;
    paragraphTimestamps: boolean;
    segmentTimestamps: boolean;
  };
export const DEFAULT_DISPLAY_SETTINGS: DisplaySettings = {
  ...PROFILES.Reading,
  transcriptWidth: 'obsidian',
  transcriptMaxWidth: 700,
  annotationMode: 'markers',
  annotationCompactLayout: false,
  annotationObsidian: true,
  annotationHtml: true,
  annotationFootnotes: true,
  annotationCallouts: true,
  ...SPEAKER_APPEARANCE,
  speakers: true,
  ...TIMESTAMP_APPEARANCE,
  time: 'start',
  followByDefault: true,
  showTimestamps: false,
  timestampFormat: 'mm:ss',
  chapterTimestamps: true,
  paragraphTimestamps: false,
  segmentTimestamps: true,
};

export function readDisplayOverrides(value: unknown): Partial<DisplaySettings> {
  if (!value || typeof value !== 'object') return {};
  const result: Record<string, unknown> = {};
  for (const [key, fallback] of Object.entries(DEFAULT_DISPLAY_SETTINGS)) {
    const entry: unknown = Reflect.get(value, key);
    if (key === 'speakerColors' && entry && typeof entry === 'object' && !Array.isArray(entry)) {
      result[key] = Object.fromEntries(
        Object.entries(entry).filter(
          ([name, color]) =>
            name.trim() && typeof color === 'string' && /^#[0-9a-f]{6}$/i.test(color),
        ),
      );
      continue;
    }
    if (
      (key === 'transcriptWidth' && ['obsidian', 'custom', 'full'].includes(String(entry))) ||
      (key === 'transcriptMaxWidth' &&
        typeof entry === 'number' &&
        Number.isInteger(entry) &&
        entry >= 400 &&
        entry <= 1400 &&
        entry % 50 === 0) ||
      (typeof fallback === 'boolean' && typeof entry === 'boolean') ||
      (key === 'speakerDisplayMode' &&
        ['markdown', 'grouped', 'paragraph'].includes(String(entry))) ||
      (key === 'speakerStyle' &&
        typeof entry === 'string' &&
        Object.hasOwn(SPEAKER_STYLES, entry)) ||
      (key === 'speakerColorMode' && ['automatic', 'single', 'custom'].includes(String(entry))) ||
      (key === 'timestampColor' &&
        typeof entry === 'string' &&
        (entry === '' || /^#[0-9a-f]{6}$/i.test(entry))) ||
      (key === 'speakerColor' && typeof entry === 'string' && /^#[0-9a-f]{6}$/i.test(entry)) ||
      (key === 'timestampFormat' &&
        typeof entry === 'string' &&
        entry.trim().length > 0 &&
        entry.length <= 100 &&
        !/[\r\n]/.test(entry)) ||
      (['timestampOpening', 'timestampClosing', 'customDurationMarker'].includes(key) &&
        typeof entry === 'string') ||
      (key === 'timestampEnclosure' &&
        typeof entry === 'string' &&
        Object.hasOwn(ENCLOSURES, entry)) ||
      (key === 'durationMarker' && typeof entry === 'string' && Object.hasOwn(MARKERS, entry)) ||
      (key === 'markerPosition' && (entry === 'before' || entry === 'after')) ||
      (key === 'annotationMode' &&
        ['hidden', 'markers', 'compact', 'expanded'].includes(String(entry))) ||
      (key === 'mode' && (entry === 'paragraph' || entry === 'segment')) ||
      (key === 'time' && ['none', 'start', 'range', 'duration'].includes(String(entry)))
    )
      result[key] = entry;
  }
  if (!Object.hasOwn(value, 'showTimestamps') && Object.hasOwn(result, 'time'))
    result.showTimestamps = result.time !== 'none';
  if (result.time === 'none') result.time = 'start';
  return result;
}
