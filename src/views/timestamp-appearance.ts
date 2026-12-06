import { t } from '../i18n';
export interface TimestampAppearance {
  timestampColor: string;
  timestampBold: boolean;
  timestampItalic: boolean;
  timestampUnderline: boolean;
  timestampEnclosure: string;
  timestampOpening: string;
  timestampClosing: string;
  durationMarker: string;
  customDurationMarker: string;
  markerPosition: string;
}
export const TIMESTAMP_APPEARANCE: TimestampAppearance = {
  timestampColor: '',
  timestampBold: false,
  timestampItalic: false,
  timestampUnderline: false,
  timestampEnclosure: 'round',
  timestampOpening: '',
  timestampClosing: '',
  durationMarker: 'timer',
  customDurationMarker: '',
  markerPosition: 'before',
};
export const ENCLOSURES: Record<string, string> = {
  get none() {
    return t('timestampAppearance.none');
  },
  get round() {
    return t('timestampAppearance.round');
  },
  get square() {
    return t('timestampAppearance.square');
  },
  get curly() {
    return t('timestampAppearance.curly');
  },
  get angle() {
    return t('timestampAppearance.angle');
  },
  get custom() {
    return t('timestampAppearance.custom');
  },
};
export const MARKERS: Record<string, string> = {
  get timer() {
    return t('timestampAppearance.timer');
  },
  get 'timer-reset'() {
    return t('timestampAppearance.timerReset');
  },
  get clock() {
    return t('timestampAppearance.clock');
  },
  get hourglass() {
    return t('timestampAppearance.hourglass');
  },
  get watch() {
    return t('timestampAppearance.watch');
  },
  get Δ() {
    return t('timestampAppearance.delta');
  },
  get D() {
    return t('timestampAppearance.duration');
  },
  get none() {
    return t('timestampAppearance.none');
  },
  get custom() {
    return t('timestampAppearance.custom');
  },
};

/** Numeric display only; legacy literal formats remain readable from saved settings. */
export function validTimestampFormat(value: string): boolean {
  return /^(?:hh?:)?mm?:ss?(?:[.,](?:SSS|f{1,7}))?$/.test(value);
}
export function parsePreviewTime(value: string): number | null {
  const match = /^(?:(\d+):)?(\d+):([0-5]\d)(?:[.,](\d{1,3}))?$/.exec(value);
  if (!match || (match[1] !== undefined && Number(match[2]) > 59)) return null;
  const ms =
    Number(match[1] ?? 0) * 3600000 +
    Number(match[2]) * 60000 +
    Number(match[3]) * 1000 +
    Number((match[4] ?? '').padEnd(3, '0'));
  return Number.isSafeInteger(ms) ? ms : null;
}
