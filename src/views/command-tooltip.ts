import { t } from '../i18n';
import { Platform, setTooltip } from 'obsidian';
import type { App } from 'obsidian';

/** Read user assignments via the public vault adapter, without private hotkey-manager APIs. */
export function commandTooltip(
  button: HTMLElement,
  title: string,
  app: App,
  command: string,
): () => void {
  let disposed = false;
  const update = async (): Promise<void> => {
    let label = title;
    try {
      const path = `${app.vault.configDir}/hotkeys.json`;
      if (await app.vault.adapter.exists(path)) {
        const data: unknown = JSON.parse(await app.vault.adapter.read(path));
        const entries: unknown =
          data && typeof data === 'object' ? Reflect.get(data, command) : null;
        if (Array.isArray(entries)) {
          const keys = entries.flatMap((entry: unknown) => {
            if (!entry || typeof entry !== 'object') return [];
            const key: unknown = Reflect.get(entry, 'key');
            const modifiers: unknown = Reflect.get(entry, 'modifiers');
            if (
              typeof key !== 'string' ||
              !Array.isArray(modifiers) ||
              !modifiers.every((m: unknown) => typeof m === 'string')
            )
              return [];
            const names: Record<string, string> = Platform.isMacOS
              ? { Mod: '⌘', Meta: '⌘', Ctrl: '⌃', Alt: '⌥', Shift: '⇧' }
              : {
                  Mod: t('commandTooltip.ctrl'),
                  Meta: t('commandTooltip.meta'),
                  Ctrl: t('commandTooltip.ctrl'),
                  Alt: t('commandTooltip.alt'),
                  Shift: t('commandTooltip.shift'),
                };
            return [[...modifiers.map((m: string) => names[m] ?? m), key.toUpperCase()].join('+')];
          });
          if (keys.length) label += ` (${keys.join(', ')})`;
        }
      }
    } catch {
      // An absent or temporarily invalid optional settings file must not break a toolbar.
    }
    if (!disposed) setTooltip(button, label);
  };
  const refresh = (): void => {
    void update();
  };
  button.addEventListener('pointerenter', refresh);
  button.addEventListener('focus', refresh);
  return () => {
    disposed = true;
    button.removeEventListener('pointerenter', refresh);
    button.removeEventListener('focus', refresh);
  };
}
