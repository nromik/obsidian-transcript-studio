import { visibleCharacters } from './markdown-selection';
import type { TextSelection } from './selection';
import type { Segment, SourceSpan } from '../transcript/parser';
import type { AnnotationKind } from './reader';

export type AnnotationPosition = 'start' | 'cursor' | 'end' | 'selection';

export interface AnnotationPlacement {
  readonly position: AnnotationPosition;
  readonly offset: number;
  readonly target?: TextSelection;
}

export interface PlacementExcerpt {
  readonly before: string;
  readonly target: string;
  readonly after: string;
  readonly point: boolean;
}

export function segmentEndOffset(source: string, segment: Segment): number {
  const trailing = /(?:\r?\n[ \t]*)+$/.exec(source.slice(segment.body.start, segment.body.end))?.[0]
    .length;
  return segment.body.end - (trailing ?? 0);
}

export function annotationPlacements(
  source: string,
  segment: Segment,
  cursor: number | null,
  selection: TextSelection | null,
): readonly AnnotationPlacement[] {
  return [
    { position: 'start', offset: segment.body.start },
    ...(cursor === null ? [] : [{ position: 'cursor' as const, offset: cursor }]),
    { position: 'end', offset: segmentEndOffset(source, segment) },
    ...(selection
      ? [{ position: 'selection' as const, offset: selection.end, target: selection }]
      : []),
  ];
}

export function placementAllowed(kind: AnnotationKind, position: AnnotationPosition): boolean {
  return kind !== 'callout' || position === 'start' || position === 'end';
}

export function nearestAllowedPlacement(
  placements: readonly AnnotationPlacement[],
  kind: AnnotationKind,
  current: AnnotationPlacement,
): AnnotationPlacement {
  const allowed = placements.filter((placement) => placementAllowed(kind, placement.position));
  return (
    allowed.find((placement) => placement.position === current.position) ??
    allowed.reduce(
      (nearest, placement) =>
        Math.abs(placement.offset - current.offset) < Math.abs(nearest.offset - current.offset)
          ? placement
          : nearest,
      allowed[0] ?? current,
    )
  );
}

export function placementExcerpt(
  source: string,
  segment: Segment,
  placement: AnnotationPlacement,
  excluded: readonly SourceSpan[],
  limit = 180,
): PlacementExcerpt {
  const characters = visibleCharacters(source, segment.body, excluded);
  const point = characters.filter((character) => character.end <= placement.offset).length;
  const target = placement.target;
  const mappedTargetStart = target
    ? characters.findIndex((character) => character.end > target.start)
    : point;
  const targetStart = mappedTargetStart < 0 ? point : mappedTargetStart;
  const targetEnd = target
    ? characters.filter((character) => character.start < target.end).length
    : point;
  const from = Math.max(0, Math.min(point, targetStart) - Math.floor(limit / 3));
  const to = Math.min(characters.length, Math.max(point, targetEnd) + limit - (point - from));
  const text = (start: number, end: number): string =>
    characters
      .slice(start, end)
      .map((character) => character.value)
      .join('');
  return {
    before: `${from > 0 ? '…' : ''}${text(from, Math.max(from, targetStart))}`,
    target: text(Math.max(from, targetStart), Math.max(targetStart, targetEnd)),
    after: `${text(Math.max(targetEnd, point), to)}${to < characters.length ? '…' : ''}`,
    point: !target,
  };
}
