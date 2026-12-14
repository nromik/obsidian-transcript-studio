import { setIcon } from 'obsidian';
import type { Component } from 'obsidian';
import { t } from '../i18n';
import type { Annotation } from './reader';

/** Shared controls for expanded notes and native callouts. */
export function renderAnnotationActions(
  host: HTMLElement,
  note: Annotation,
  component: Component,
  edit?: (note: Annotation) => void,
  remove?: (note: Annotation) => void,
  interacting?: () => void,
): HTMLElement | undefined {
  if (!edit && !remove) return;
  const actions = host.createDiv({ cls: 'ts-annotation-row-actions' });
  for (const [callback, label, glyph] of [
    [edit, 'annotations.edit', 'pencil'],
    [remove, 'annotations.delete', 'trash-2'],
  ] as const) {
    if (!callback) continue;
    const button = actions.createEl('button', {
      cls: 'clickable-icon',
      attr: { type: 'button', 'aria-label': t(label), title: t(label) },
    });
    setIcon(button, glyph);
    component.registerDomEvent(button, 'click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      interacting?.();
      callback(note);
    });
  }
  return actions;
}
