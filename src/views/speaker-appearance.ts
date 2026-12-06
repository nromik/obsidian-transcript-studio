import { t } from '../i18n';
export const SPEAKER_STYLES = {
  get minimal() {
    return t('speakerAppearance.minimal');
  },
  get icon() {
    return t('speakerAppearance.icon');
  },
  get label() {
    return t('speakerAppearance.label');
  },
  get avatar() {
    return t('speakerAppearance.avatar');
  },
  get divider() {
    return t('speakerAppearance.divider');
  },
};
export interface SpeakerAppearance {
  readonly stickySpeakerHeader: boolean;
  readonly speakerDisplayMode: 'markdown' | 'grouped' | 'paragraph';
  readonly repeatSpeakerAtChapterStart: boolean;
  readonly speakerStyle: keyof typeof SPEAKER_STYLES;
  readonly boldSpeakerName: boolean;
  readonly speakerColorMode: 'automatic' | 'single' | 'custom';
  readonly speakerColor: string;
  readonly speakerColors: Readonly<Record<string, string>>;
}
export const SPEAKER_APPEARANCE: SpeakerAppearance = {
  stickySpeakerHeader: true,
  speakerDisplayMode: 'grouped',
  repeatSpeakerAtChapterStart: true,
  speakerStyle: 'divider',
  boldSpeakerName: true,
  speakerColorMode: 'automatic',
  speakerColor: '#7852cc',
  speakerColors: {},
};
export function speakerInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/u)
    .slice(0, 2)
    .map((word) => Array.from(word)[0] ?? '')
    .join('')
    .toLocaleUpperCase();
}
export function speakerColor(name: string, settings: SpeakerAppearance): string {
  if (Object.hasOwn(settings.speakerColors, name))
    return settings.speakerColors[name] ?? settings.speakerColor;
  if (settings.speakerColorMode === 'single') return settings.speakerColor;
  let hash = 0;
  for (const char of name) hash = (Math.imul(hash, 31) + (char.codePointAt(0) ?? 0)) | 0;
  const colors = [
    '--color-red',
    '--color-orange',
    '--color-yellow',
    '--color-green',
    '--color-cyan',
    '--color-blue',
    '--color-purple',
    '--color-pink',
  ];
  return `var(${colors[(hash >>> 0) % colors.length]})`;
}
