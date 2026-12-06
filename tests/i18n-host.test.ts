import { afterEach, expect, it, vi } from 'vitest';

afterEach(() => {
  vi.doUnmock('obsidian');
  vi.resetModules();
});

it('reads and normalizes the public application language', async () => {
  const getLanguage = vi.fn(() => 'pt_BR');
  vi.doMock('obsidian', () => ({ getLanguage }));
  const { appLocale } = await import('../src/i18n/obsidian');
  expect(appLocale()).toBe('pt-BR');
  expect(getLanguage).toHaveBeenCalledOnce();
  expect(appLocale('uk_UA')).toBe('uk-UA');
  expect(getLanguage).toHaveBeenCalledOnce();
});

it('keeps Obsidian 1.8.0 compatible when getLanguage is unavailable', async () => {
  vi.doMock('obsidian', () => ({ getLanguage: undefined }));
  const { appLocale } = await import('../src/i18n/obsidian');
  expect(appLocale()).toBe('en');
  expect(appLocale('!')).toBe('en');
});
