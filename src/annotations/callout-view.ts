import { renderAnnotationMarkdown } from './markdown';
import { setIcon } from 'obsidian';
import { renderAnnotationActions } from './actions';
import type { App, Component } from 'obsidian';
import { t } from '../i18n';
import { readCallout, writeCallout } from './callout';
import { annotationMetadata } from './metadata';
import { showAnnotationPreview } from './preview';
import type { Annotation } from './reader';
import type { ViewOptions } from '../views/projection';

export async function renderCalloutAnnotation(
  app: App,
  host: HTMLElement,
  note: Annotation,
  options: ViewOptions,
  path: string,
  component: Component,
  edit?: (note: Annotation) => void,
  remove?: (note: Annotation) => void,
  interacting?: () => void,
  time?: string,
): Promise<void> {
  const parsed = readCallout(note.text);
  const icons = (options.annotationMode ?? 'markers') === 'markers';
  const paragraph = icons
    ? Array.from(host.querySelectorAll<HTMLElement>('p'))
        .filter((element) => !element.closest('.callout, .ts-annotation'))
        .at(-1)
    : undefined;
  const staging = host.createDiv();
  // Folding is view-local; the saved Markdown and its original fold flag stay intact.
  const markdown = parsed ? writeCallout(parsed.text, { ...parsed.style, fold: '' }) : note.text;
  await renderAnnotationMarkdown(app, markdown, staging, path, component);
  const callout = staging.querySelector<HTMLElement>('.callout');
  const title = callout?.querySelector<HTMLElement>('.callout-title');
  const body = callout?.querySelector<HTMLElement>('.callout-content');
  if (!callout || !title || !body) return;
  staging.replaceWith(...staging.childNodes);
  if (paragraph) paragraph.append(callout);
  callout.addClass('ts-callout-annotation');
  callout.addClass('ts-annotation-markdown');
  callout.setAttribute('data-annotation-start', String(note.source.start));
  callout.toggleClass('ts-callout-icon-only', icons);
  const text = title.querySelector<HTMLElement>('.callout-title-inner');
  if (text) {
    text.title = text.textContent ?? '';
    text.hidden = icons;
  }
  const metadata = annotationMetadata(note);
  const meta = [time, metadata.author, metadata.date].filter(Boolean).join(' · ');
  if (meta && !icons) title.createSpan({ cls: 'ts-callout-meta', text: ` · ${meta}` });
  title.tabIndex = 0;
  title.setAttribute('role', 'button');
  title.setAttribute('aria-label', text?.textContent ?? t('annotations.callouts'));
  title.setAttribute('data-annotation-marker-start', String(note.source.start));
  const fold = title.createSpan({ cls: 'callout-fold' });
  title.prepend(fold);
  setIcon(fold, 'chevron-right');
  fold.setAttribute('aria-hidden', 'true');
  fold.hidden = icons;
  let expanded = options.annotationMode === 'expanded';
  const update = (): void => {
    body.hidden = !expanded;
    callout.toggleClass('is-collapsed', !expanded);
    title.setAttribute('aria-expanded', String(expanded));
  };
  update();
  const activate = (): void => {
    interacting?.();
    if (icons) showAnnotationPreview(app, title, [note], path, component, edit);
    else {
      expanded = !expanded;
      update();
    }
  };
  component.registerDomEvent(title, 'click', (event) => {
    if ((event.target as HTMLElement).closest('a, button, input')) return;
    event.preventDefault();
    activate();
  });
  component.registerDomEvent(title, 'keydown', (event) => {
    if (event.target !== title || (event.key !== 'Enter' && event.key !== ' ')) return;
    event.preventDefault();
    activate();
  });
  if (!icons) renderAnnotationActions(title, note, component, edit, remove, interacting);
  component.registerDomEvent(callout, 'pointerdown', (event) => event.stopPropagation());
  component.registerDomEvent(callout, 'click', (event) => event.stopPropagation());
  component.registerDomEvent(callout, 'dblclick', (event) => event.stopPropagation());
  component.registerDomEvent(callout, 'keydown', (event) => event.stopPropagation());
}
