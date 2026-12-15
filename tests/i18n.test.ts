import { describe, expect, it } from 'vitest';
import type { Locale } from '../src/i18n/types';
import { createTranslator, normalizeLocale, resolveLocale, setLocale, t } from '../src/i18n';

describe('i18n foundation', () => {
  it('looks up English and falls back for unsupported locales and missing entries', () => {
    expect(t('command.export')).toBe('Export transcript');
    expect(createTranslator('uk')('command.export')).toBe('Export transcript');
    expect(createTranslator('fr', { 'command.open': 'Ouvrir' })('command.export')).toBe(
      'Export transcript',
    );
  });
  it('normalizes locales', () => {
    expect(normalizeLocale(' pt_br ')).toBe('pt-BR');
    expect(normalizeLocale('!')).toBe('en');
  });
  it('interpolates and selects plural forms', () => {
    expect(t('chapters.importModal.remove', { count: 1 })).toBe('Remove 1 chapter');
    expect(t('chapters.importModal.remove', { count: 2 })).toBe('Remove 2 chapters');
    expect(t('chapters.importModal.remove', { count: 0 })).toBe('Remove 0 chapters');
  });
  it('rejects unknown keys at compile time and runtime', () => {
    expect(() => {
      // @ts-expect-error Unknown keys are rejected by the public contract.
      t('unknown');
    }).toThrow('Unknown translation key');
  });
});

it('uses English plural rules when a translation is missing', () => {
  expect(createTranslator('ru')('chapters.importModal.remove', { count: 21 })).toBe(
    'Remove 21 chapters',
  );
  expect(createTranslator('invalid!')('command.open')).toBe('Open transcript view');
  expect(createTranslator('fr', { 'command.open': '' })('command.open')).toBe(
    'Open transcript view',
  );
});

it('supports locale-specific plural categories and defaults to other', () => {
  const translate = createTranslator('ru', {
    'chapters.importModal.remove': {
      one: '{count} ONE',
      few: '{count} FEW',
      other: '{count} OTHER',
    },
  });
  expect(translate('chapters.importModal.remove', { count: 21 })).toBe('21 ONE');
  expect(translate('chapters.importModal.remove', { count: 2 })).toBe('2 FEW');
  expect(translate('chapters.importModal.remove', { count: 5 })).toBe('5 OTHER');
});

it('inserts Unicode and replacement metacharacters verbatim, without recursive interpolation', () => {
  expect(t('ui.notSaved', { error: '日本語 $& {path} <b>' })).toBe(
    'Not saved: 日本語 $& {path} <b>',
  );
});

it('rejects prototype keys and missing parameters at runtime', () => {
  expect(() => {
    Reflect.apply(t, null, ['toString']);
  }).toThrow('Unknown translation key');
  expect(() => {
    Reflect.apply(t, null, ['ui.notSaved']);
  }).toThrow('Missing translation parameter');
});

it('has compile-time checks for required parameters and dictionary keys', () => {
  const compileOnly = (): void => {
    // @ts-expect-error A complete locale must include every English key.
    const missing: Locale = { 'command.open': 'Open' };
    void missing;
    // @ts-expect-error Interpolation parameters are required.
    t('ui.notSaved');
    // @ts-expect-error Unknown interpolation parameter.
    t('ui.notSaved', { other: 'error' });
    // @ts-expect-error Count must be numeric.
    t('chapters.importModal.remove', { count: '1' });
    // @ts-expect-error Unknown dictionary keys.
    createTranslator('en', { unknown: 'value' });
  };
  void compileOnly;
});

it('normalizes regional codes and retains English fallback through the application boundary', () => {
  expect(normalizeLocale('zh_tw')).toBe('zh-TW');
  expect(normalizeLocale('EN-gb')).toBe('en-GB');
  expect(normalizeLocale('')).toBe('en');
  setLocale('ru');
  try {
    expect(t('chapters.importModal.remove', { count: 21 })).toBe('Удалить 21 главу');
  } finally {
    setLocale('en');
  }
});

it('ships a complete Russian dictionary with compatible parameters and plural forms', async () => {
  const { en } = await import('../src/i18n/locales/en');
  const { ru } = await import('../src/i18n/locales/ru');
  expect(Object.keys(ru).sort()).toEqual(Object.keys(en).sort());
  expect(Intl.getCanonicalLocales('ru')).toEqual(['ru']);
  const slots = (text: string): string[] =>
    [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1] ?? '').sort();
  for (const key of Object.keys(en) as (keyof typeof en)[]) {
    const source = en[key];
    const target = ru[key];
    const expected = slots(typeof source === 'string' ? source : source.other);
    if (typeof source === 'string') expect(typeof target).toBe('string');
    else {
      expect(typeof target).toBe('object');
      expect(Object.keys(target).sort()).toEqual(
        new Intl.PluralRules('ru').resolvedOptions().pluralCategories.sort(),
      );
    }
    for (const text of typeof target === 'string' ? [target] : Object.values(target)) {
      expect(text.trim().length).toBeGreaterThan(0);
      expect(slots(text)).toEqual(expected);
    }
  }
  const translate = createTranslator('ru', ru);
  for (const [count, noun] of [
    [1, 'главу'],
    [2, 'главы'],
    [5, 'глав'],
    [21, 'главу'],
    [11, 'глав'],
  ] as const)
    expect(translate('chapters.importModal.remove', { count })).toBe(`Удалить ${count} ${noun}`);
});

it('resolves supported regional variants without enabling backlog languages', () => {
  expect(resolveLocale(' ru_RU ')).toBe('ru');
  expect(resolveLocale('ru-UA')).toBe('ru');
  expect(resolveLocale('en-GB')).toBe('en');
  expect(resolveLocale('uk')).toBe('en');
  expect(resolveLocale('zh-Hant-TW')).toBe('en');
  expect(resolveLocale('invalid!')).toBe('en');
});
