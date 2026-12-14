import type { Segment, SourceSpan, TranscriptDocument } from '../transcript/parser';
import { markdownPointOffset } from './markdown-selection';
import { selectionSpan } from './anchor';
import { readAnnotations } from './reader';

const clean = (fragment: DocumentFragment): string => {
  fragment
    .querySelectorAll(
      '.ts-annotation, .ts-annotation-marker, .ts-callout-annotation, .transcript-studio-timestamp',
    )
    .forEach((element) => element.remove());
  return fragment.textContent ?? '';
};

export interface TextSelection extends SourceSpan {
  readonly text: string;
  readonly insertionOffset?: number;
}

export function selectedSourceSpan(
  host: HTMLElement,
  document: TranscriptDocument,
  segment: Segment,
): TextSelection | null {
  const selection = host.ownerDocument.getSelection();
  if (!selection || selection.isCollapsed || selection.rangeCount !== 1) return null;
  const range = selection.getRangeAt(0);
  if (!host.contains(range.startContainer) || !host.contains(range.endContainer)) return null;
  const prefix = range.cloneRange();
  prefix.selectNodeContents(host);
  prefix.setEnd(range.startContainer, range.startOffset);
  const all = range.cloneRange();
  all.selectNodeContents(host);
  const rendered = clean(all.cloneContents());
  const from = clean(prefix.cloneContents()).length;
  const selected = clean(range.cloneContents());
  const span = selectionSpan(
    document.source,
    segment,
    rendered,
    from,
    from + selected.length,
    readAnnotations(document).map((note) => note.source),
  );
  return span ? { ...span, text: selected } : null;
}

/** Capture the DOM caret before a menu or modal takes focus. */
export function cursorSourceOffset(
  host: HTMLElement,
  document: TranscriptDocument,
  segment: Segment,
  point?: { readonly x: number; readonly y: number },
): number | null {
  const dom = host.ownerDocument;
  const range =
    point && typeof dom.caretRangeFromPoint === 'function'
      ? dom.caretRangeFromPoint(point.x, point.y)
      : dom.getSelection()?.rangeCount === 1
        ? dom.getSelection()?.getRangeAt(0)
        : null;
  if (
    !range ||
    !host.contains(range.startContainer) ||
    range.startContainer.parentElement?.closest(
      '.ts-annotation, .ts-annotation-marker, .ts-callout-annotation, .transcript-studio-timestamp',
    )
  )
    return null;
  const prefix = range.cloneRange();
  prefix.selectNodeContents(host);
  prefix.setEnd(range.startContainer, range.startOffset);
  const all = range.cloneRange();
  all.selectNodeContents(host);
  return markdownPointOffset(
    document.source,
    segment,
    clean(all.cloneContents()),
    clean(prefix.cloneContents()).length,
    readAnnotations(document).flatMap((note) =>
      note.definition ? [note.source, note.definition] : [note.source],
    ),
  );
}
