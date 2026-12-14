import { anchorQuote } from './anchor';
import { parseTranscript } from '../transcript/parser';
import { readAnnotations } from './reader';
import type { Annotation, AnnotationKind } from './reader';
import { withoutAnnotations } from './display';
export interface AnnotationEntry {
  readonly annotation: Annotation;
  readonly startMs: number | null;
  readonly speaker: string | null;
  readonly excerpt: string;
}

export function annotationEntries(
  source: string,
  search = '',
  kind?: AnnotationKind,
): readonly AnnotationEntry[] {
  const document = parseTranscript(source);
  const notes = readAnnotations(document);
  const query = search.trim().toLocaleLowerCase();
  return notes
    .filter((note) => !kind || kind === note.kind)
    .map((annotation) => {
      const anchored = annotation.anchor
        ? document.segments.filter((item) => item.startMs === annotation.anchor?.startMs)
        : [];
      const segment =
        document.segments.find((item) => item.source.start === annotation.segmentStart) ??
        (anchored.length === 1 ? anchored[0] : undefined) ??
        (annotation.kind === 'callout' && !annotation.anchor
          ? (document.segments
              .filter((item) => item.source.end <= annotation.source.start)
              .at(-1) ??
            document.segments.find((item) => item.source.start >= annotation.source.end))
          : undefined);
      return {
        annotation,
        startMs: annotation.anchor?.startMs ?? segment?.startMs ?? null,
        speaker: segment?.speaker ?? null,
        excerpt: segment ? withoutAnnotations(source, segment.body, notes).trim() : '',
      };
    })
    .filter(
      (entry) =>
        !query ||
        `${entry.annotation.text} ${entry.annotation.anchor ? anchorQuote(entry.annotation.anchor) : ''} ${entry.excerpt} ${entry.speaker ?? ''}`
          .toLocaleLowerCase()
          .includes(query),
    )
    .sort(
      (a, b) =>
        (a.startMs ?? Infinity) - (b.startMs ?? Infinity) ||
        a.annotation.source.start - b.annotation.source.start,
    );
}
