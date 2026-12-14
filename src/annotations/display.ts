import type { Annotation } from './reader';
import type { ViewOptions } from '../views/projection';
import type { SourceSpan } from '../transcript/parser';

export function visibleAnnotations(
  notes: readonly Annotation[],
  options: ViewOptions,
): readonly Annotation[] {
  if (options.annotationMode === 'hidden') return [];
  return notes.filter((note) => {
    switch (note.kind) {
      case 'obsidian':
        return options.annotationObsidian ?? true;
      case 'html':
        return options.annotationHtml ?? true;
      case 'footnote':
        return options.annotationFootnotes ?? true;
      case 'callout':
        return options.annotationCallouts ?? true;
    }
  });
}

/** Remove only recognized annotation spans from the derived view, never from source. */
export function withoutAnnotations(
  source: string,
  span: SourceSpan,
  notes: readonly Annotation[],
): string {
  let cursor = span.start;
  let result = '';
  const spans = notes
    .flatMap((note) => (note.definition ? [note.source, note.definition] : [note.source]))
    .sort((a, b) => a.start - b.start);
  for (const item of spans) {
    if (item.end <= cursor || item.start >= span.end) continue;
    result += source.slice(cursor, Math.max(cursor, item.start));
    cursor = Math.min(span.end, item.end);
  }
  return result + source.slice(cursor, span.end);
}
