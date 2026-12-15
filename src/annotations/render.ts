import { renderExpandedAnnotations } from './expanded-view';
import { renderCalloutAnnotation } from './callout-view';
import { formatDisplayTime } from '../views/projection';
import { annotationHoverText } from './metadata';
import { parseTranscript } from '../transcript/parser';
import { readAnnotations } from './reader';
import { showAnnotationPreview } from './preview';
import { placeAnnotationMarker } from './marker';
import { annotationGroups } from './groups';
import { Platform, setIcon, setTooltip } from 'obsidian';
import type { App, Component } from 'obsidian';
import { t } from '../i18n';
import type { Annotation } from './reader';
import type { ViewOptions } from '../views/projection';

export async function renderAnnotations(
  app: App,
  host: HTMLElement,
  notes: readonly Annotation[],
  options: ViewOptions,
  path: string,
  component: Component,
  edit?: (note: Annotation) => void,
  source = '',
  interacting?: () => void,
  remove?: (note: Annotation) => void,
): Promise<void> {
  if (options.annotationMode === 'hidden') return;
  const document = source ? parseTranscript(source) : null;
  let footnoteNumber = 0;
  const footnoteNumbers = new Map<number, number>();
  const labels = new Map<string, number>();
  if (document)
    for (const note of readAnnotations(document)) {
      if (note.kind !== 'footnote') continue;
      const key = note.reference ?? String(note.source.start);
      let number = labels.get(key);
      if (number === undefined) {
        number = labels.size + 1;
        labels.set(key, number);
      }
      footnoteNumbers.set(note.source.start, number);
    }

  if (options.annotationMode === 'expanded')
    await renderExpandedAnnotations(
      app,
      host,
      notes,
      document,
      path,
      component,
      footnoteNumbers,
      edit,
      remove,
      interacting,
    );
  for (const group of annotationGroups(notes)) {
    const first = group[0];
    if (!first) continue;
    if (first.kind === 'callout') {
      for (const note of group) {
        const segment =
          document?.segments.find((item) => item.source.start === note.segmentStart) ??
          (note.anchor
            ? document?.segments.find((item) => item.startMs === note.anchor?.startMs)
            : (document?.segments.filter((item) => item.source.end <= note.source.start).at(-1) ??
              document?.segments.find((item) => item.source.start >= note.source.end)));
        await renderCalloutAnnotation(
          app,
          host,
          note,
          options,
          path,
          component,
          edit,
          remove,
          interacting,
          segment ? formatDisplayTime(segment.startMs, false, 'mm:ss') : undefined,
        );
      }
      continue;
    }
    if (options.annotationMode === 'expanded') continue;
    const label =
      first.kind === 'footnote' ? t('annotations.footnotes') : t('annotations.comments');
    const marker = host.createEl('button', {
      cls: 'ts-annotation-marker',
      attr: {
        type: 'button',
        'data-kind': first.kind,
        'aria-label':
          group.length > 1 ? t('annotations.groupCount', { count: group.length }) : label,
        'aria-expanded': 'false',
      },
    });
    if (!Platform.isMobile)
      setTooltip(marker, annotationHoverText(group), {
        classes: ['transcript-studio', 'ts-annotation-hover'],
      });
    marker.setAttribute(
      'data-annotation-marker-start',
      group.map((note) => String(note.source.start)).join(' '),
    );
    if (first.kind === 'footnote')
      marker.createEl('sup', {
        text: String(footnoteNumbers.get(first.source.start) ?? ++footnoteNumber),
      });
    else {
      setIcon(marker, 'message-circle');
      if (group.length > 1) marker.createSpan({ text: String(group.length) });
    }
    if (!placeAnnotationMarker(host, marker, source, first)) {
      const paragraph = Array.from(host.querySelectorAll('p'))
        .filter((element) => !element.closest('.ts-annotation, .ts-callout-annotation'))
        .at(-1);
      if (paragraph) paragraph.append(marker);
      else host.append(marker);
    }
    component.registerDomEvent(marker, 'click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      interacting?.();
      marker.setAttribute('aria-expanded', 'true');
      showAnnotationPreview(app, marker, group, path, component, edit);
    });
    component.registerDomEvent(marker, 'dblclick', (event) => event.stopPropagation());
    component.registerDomEvent(marker, 'keydown', (event) => event.stopPropagation());
  }
}
