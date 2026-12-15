import { renderAnnotationActions } from './actions';
import { renderAnnotationMarkdown } from './markdown';
import { Platform, setIcon, setTooltip } from 'obsidian';
import type { App, Component } from 'obsidian';
import { t } from '../i18n';
import type { TranscriptDocument } from '../transcript/parser';
import type { Annotation } from './reader';
import { annotationHoverText } from './metadata';
import { renderAnnotationMetadata } from './metadata-view';
import { placeAnnotationMarker } from './marker';

/** Visual grouping does not merge source annotations or their anchors. */
export function expandedCommentGroups(
  notes: readonly Annotation[],
  document: TranscriptDocument | null,
): Annotation[][] {
  const groups = new Map<string, Annotation[]>();
  for (const note of notes) {
    if (note.kind === 'callout') continue;
    const segment =
      document?.segments.find((item) => item.source.start === note.segmentStart) ??
      (note.anchorTarget
        ? document?.segments.find(
            (item) =>
              note.anchorTarget &&
              note.anchorTarget.start >= item.body.start &&
              note.anchorTarget.end <= item.body.end,
          )
        : undefined);
    const key =
      note.kind === 'footnote' || !segment
        ? `single:${note.source.start}`
        : `segment:${segment.source.start}`;
    const group = groups.get(key) ?? [];
    group.push(note);
    groups.set(key, group);
  }
  return [...groups.values()].map((group) =>
    group.sort(
      (a, b) =>
        (a.anchorTarget?.start ?? a.source.start) - (b.anchorTarget?.start ?? b.source.start) ||
        a.source.start - b.source.start,
    ),
  );
}

export async function renderExpandedAnnotations(
  app: App,
  host: HTMLElement,
  notes: readonly Annotation[],
  document: TranscriptDocument | null,
  path: string,
  component: Component,
  numbers: ReadonlyMap<number, number>,
  edit?: (note: Annotation) => void,
  remove?: (note: Annotation) => void,
  interacting?: () => void,
): Promise<void> {
  let selected: (() => void) | undefined;
  for (const group of expandedCommentGroups(notes, document)) {
    const footnote = group[0]?.kind === 'footnote';
    const container = host.createDiv({
      cls: `ts-annotation ts-annotation-expanded-group${footnote ? ' ts-annotation-footnote' : ''}`,
    });
    for (const note of group) {
      const article = container.createEl('article', {
        cls: 'ts-annotation-row',
        attr: { 'data-annotation-start': String(note.source.start) },
      });
      const header = article.createDiv({ cls: 'ts-annotation-row-header' });
      const icon = header.createSpan({
        cls: 'ts-annotation-row-icon',
        attr: { 'aria-hidden': 'true' },
      });
      const number = numbers.get(note.source.start) ?? 1;
      if (footnote) icon.setText(String(number));
      else setIcon(icon, 'message-circle');
      const metadata = renderAnnotationMetadata(header, note, component);
      if (!metadata) {
        article.setAttribute('data-without-metadata', 'true');
      }
      const actions = renderAnnotationActions(header, note, component, edit, remove, interacting);
      if (!metadata) {
        article.append(icon);
        if (actions) article.append(actions);
        header.remove();
      }
      if (note.anchor && !note.anchorTarget)
        article.createEl('p', { text: t('annotations.orphaned'), attr: { role: 'status' } });
      await renderAnnotationMarkdown(
        app,
        note.text,
        article.createDiv({ cls: 'ts-annotation-text' }),
        path,
        component,
      );
      const marker = host.createEl('button', {
        cls: 'ts-annotation-marker',
        attr: {
          type: 'button',
          'data-kind': note.kind,
          'aria-pressed': 'false',
          'aria-label': footnote ? t('annotations.footnotes') : t('annotations.comments'),
          'data-annotation-marker-start': String(note.source.start),
        },
      });
      if (footnote) marker.createEl('sup', { text: String(number) });
      else setIcon(marker, 'message-circle');
      if (!Platform.isMobile)
        setTooltip(marker, annotationHoverText([note]), {
          classes: ['transcript-studio', 'ts-annotation-hover'],
        });
      if (!document || !placeAnnotationMarker(host, marker, document.source, note)) {
        const paragraph = Array.from(host.querySelectorAll('p'))
          .filter((element) => !element.closest('.ts-annotation, .ts-callout-annotation'))
          .at(-1);
        if (paragraph) paragraph.append(marker);
        else container.before(marker);
      }
      const targets = note.anchorTarget
        ? Array.from(
            host.querySelectorAll<HTMLElement>(
              `[data-annotation-target="${note.anchorTarget.start}"]`,
            ),
          )
        : [];
      let pinned = false;
      const highlight = (active: boolean): void => {
        for (const element of [article, marker, ...targets])
          element.toggleClass('is-linked-annotation', active);
        marker.setAttribute('aria-pressed', String(pinned));
      };
      const select = (): void => {
        const next = !pinned;
        selected?.();
        pinned = next;
        highlight(pinned);
        selected = () => {
          pinned = false;
          highlight(false);
        };
      };
      for (const element of [marker, article]) {
        component.registerDomEvent(element, 'pointerenter', () => highlight(true));
        component.registerDomEvent(element, 'pointerleave', () => highlight(pinned));
        component.registerDomEvent(element, 'focusin', () => highlight(true));
        component.registerDomEvent(element, 'focusout', () => highlight(pinned));
      }
      component.registerDomEvent(marker, 'click', (event) => {
        event.preventDefault();
        event.stopPropagation();
        interacting?.();
        select();
      });
      component.registerDomEvent(article, 'click', (event) => {
        event.stopPropagation();
        if (Platform.isMobile && !(event.target as HTMLElement).closest('a, button, input'))
          select();
      });
      for (const event of ['dblclick', 'pointerdown', 'keydown'] as const) {
        component.registerDomEvent(marker, event, (value) => value.stopPropagation());
        component.registerDomEvent(article, event, (value) => value.stopPropagation());
      }
    }
  }
}
