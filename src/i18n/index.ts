import { de } from './locales/de';
import { fr } from './locales/fr';
import { es } from './locales/es';
import { uk } from './locales/uk';
import { ja } from './locales/ja';
import { zhCN } from './locales/zh-CN';
import { ru } from './locales/ru';
import { en } from './locales/en';
import type {
  Dictionary,
  Message,
  Parameters,
  Translator,
  TranslationArguments,
  TranslationKey,
} from './types';

export function normalizeLocale(locale: string): string {
  try {
    return Intl.getCanonicalLocales(locale.trim().replaceAll('_', '-'))[0] ?? 'en';
  } catch {
    return 'en';
  }
}

/** Pure translator. A supplied dictionary belongs to the supplied locale; missing entries use English rules. */
export function createTranslator(locale = 'en', translations: Dictionary = {}): Translator {
  const language = normalizeLocale(locale);
  const rules = new Intl.PluralRules(language);
  const englishRules = new Intl.PluralRules('en');
  const translate = (key: TranslationKey, parameters: Parameters = {}): string => {
    if (!Object.hasOwn(en, key)) throw new Error(`Unknown translation key: ${key}`);
    const fallback: Message = en[key];
    const translated = Object.hasOwn(translations, key) ? translations[key] : undefined;
    const message = translated || fallback;
    const count = parameters.count;
    const template =
      typeof message === 'string'
        ? message
        : (message[
            (translated ? rules : englishRules).select(typeof count === 'number' ? count : 0)
          ] ?? message.other);
    return template.replace(/\{(\w+)\}/g, (_token: string, name: string) => {
      const value = parameters[name];
      if (value === undefined) throw new Error(`Missing translation parameter: ${name} (${key})`);
      return String(value);
    });
  };
  return translate;
}

export const languageNames = {
  en: 'English',
  ru: 'Русский',
  de: 'Deutsch',
  fr: 'Français',
  es: 'Español',
  uk: 'Українська',
  ja: '日本語',
  'zh-CN': '简体中文',
} as const;

export type SupportedLocale = keyof typeof languageNames;
const dictionaries = { en, ru, de, fr, es, uk, ja, 'zh-CN': zhCN };

export function isSupportedLocale(value: unknown): value is SupportedLocale {
  return typeof value === 'string' && Object.hasOwn(languageNames, value);
}

let translate = createTranslator();
let locale = 'en';

export function getLocale(): string {
  return locale;
}

/** Called at plugin load; manual override can use this boundary without a new settings store. */
export function setLocale(language: string): void {
  locale = normalizeLocale(language);
  const resolved = resolveLocale(locale);
  translate = createTranslator(resolved, dictionaries[resolved]);
}

export function t<K extends TranslationKey>(key: K, ...args: TranslationArguments<K>): string {
  return translate(key, ...args);
}

export function resolveLocale(locale: string): SupportedLocale {
  const normalized = normalizeLocale(locale);
  const language = normalized.split('-')[0] ?? 'en';
  if (language === 'zh') {
    // Explicit script wins over region; Traditional Chinese is not shipped.
    const parts = normalized.split('-');
    if (parts.includes('Hant')) return 'en';
    if (parts.includes('Hans')) return 'zh-CN';
    return parts.includes('TW') || parts.includes('HK') || parts.includes('MO') ? 'en' : 'zh-CN';
  }
  return isSupportedLocale(language) ? language : 'en';
}
