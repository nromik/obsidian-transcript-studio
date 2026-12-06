import { getLanguage } from 'obsidian';
import { normalizeLocale } from './index';

/** getLanguage is public since 1.8.7; keep the existing 1.8.0 minimum without private APIs. */
export function appLocale(override?: string): string {
  return normalizeLocale(override ?? (typeof getLanguage === 'function' ? getLanguage() : 'en'));
}
