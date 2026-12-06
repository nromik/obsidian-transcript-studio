export interface ChapterDialogSettings {
  nearest: boolean;
  toleranceMs: number;
  sort: boolean;
  merge: boolean;
  debug: boolean;
}

export function readChapterSettings(value: unknown): ChapterDialogSettings {
  const settings = { nearest: true, toleranceMs: 1000, sort: false, merge: false, debug: false };
  if (!value || typeof value !== 'object') return settings;
  for (const key of ['nearest', 'sort', 'merge', 'debug'] as const) {
    const candidate: unknown = Object.getOwnPropertyDescriptor(value, key)?.value;
    if (typeof candidate === 'boolean') settings[key] = candidate;
  }
  if (
    'toleranceMs' in value &&
    typeof value.toleranceMs === 'number' &&
    Number.isSafeInteger(value.toleranceMs) &&
    value.toleranceMs >= 0
  )
    settings.toleranceMs = value.toleranceMs;
  return settings;
}
