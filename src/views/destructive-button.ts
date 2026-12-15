import { requireApiVersion } from 'obsidian';
import type { ButtonComponent } from 'obsidian';

/** Preserve the native destructive appearance on hosts predating setDestructive(). */
export function destructiveButton(button: ButtonComponent): ButtonComponent {
  if (requireApiVersion('1.13.0')) button.setDestructive().setCta();
  else button.buttonEl.addClass('mod-warning');
  return button;
}
