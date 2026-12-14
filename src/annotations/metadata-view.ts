import { setTooltip } from 'obsidian';
import type { Component } from 'obsidian';
import { t } from '../i18n';
import type { Annotation } from './reader';
import { annotationMetadata } from './metadata';

export function renderAnnotationMetadata(
  host: HTMLElement,
  note: Annotation,
  component: Component,
): HTMLElement | null {
  const { author, date, savedDate } = annotationMetadata(note);
  if (!author && !savedDate) return null;
  const metadata = host.createDiv({ cls: 'ts-annotation-metadata' });
  if (author) metadata.createSpan({ cls: 'ts-annotation-author', text: author });
  if (!savedDate) return metadata;
  const button = metadata.createEl('button', {
    cls: 'ts-annotation-date',
    attr: { type: 'button', 'aria-pressed': 'false' },
  });
  const time = button.createEl('time', { text: date, attr: { datetime: savedDate } });
  setTooltip(button, savedDate);
  button.setAttribute('aria-description', t('annotations.showSavedDate', { date: savedDate }));
  let exact = false;
  component.registerDomEvent(button, 'pointerdown', (event) => event.stopPropagation());
  component.registerDomEvent(button, 'click', (event) => {
    event.stopPropagation();
    exact = !exact;
    time.textContent = exact ? savedDate : date;
    button.setAttribute('aria-pressed', String(exact));
    button.setAttribute(
      'aria-description',
      t(exact ? 'annotations.showLocalizedDate' : 'annotations.showSavedDate', {
        date: exact ? date : savedDate,
      }),
    );
  });
  return metadata;
}
