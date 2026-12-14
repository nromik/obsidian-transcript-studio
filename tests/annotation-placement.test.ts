import { describe, expect, it } from 'vitest';
import { parseTranscript } from '../src/transcript/parser';
import {
  annotationPlacements,
  nearestAllowedPlacement,
  placementAllowed,
  placementExcerpt,
} from '../src/annotations/placement';

describe('annotation placement', () => {
  const source = '[00:00] One two three.';
  const segment = parseTranscript(source).segments[0];
  if (!segment) throw new Error('missing segment');
  const selection = {
    start: source.indexOf('two'),
    end: source.indexOf('two') + 3,
    text: 'two',
  };

  it('offers cursor and selection only when their source targets exist', () => {
    expect(
      annotationPlacements(source, segment, source.indexOf('three'), selection).map(
        (placement) => placement.position,
      ),
    ).toEqual(['start', 'cursor', 'end', 'selection']);
    expect(annotationPlacements(source, segment, null, null).map((item) => item.position)).toEqual([
      'start',
      'end',
    ]);
  });

  it('limits callouts to safe block positions and falls back to the nearest one', () => {
    const placements = annotationPlacements(source, segment, source.indexOf('three'), selection);
    const selected = placements.find((placement) => placement.position === 'selection');
    if (!selected) throw new Error('missing selection');
    expect(placementAllowed('callout', 'cursor')).toBe(false);
    expect(placementAllowed('callout', 'start')).toBe(true);
    expect(nearestAllowedPlacement(placements, 'callout', selected).position).toBe('end');
  });

  it('creates bounded point and range excerpts without Markdown service syntax', () => {
    const longSource = `[00:00] ${'before '.repeat(30)}target ${'after '.repeat(30)}`;
    const longSegment = parseTranscript(longSource).segments[0];
    if (!longSegment) throw new Error('missing long segment');
    const start = longSource.indexOf('target');
    const range = {
      position: 'selection' as const,
      offset: start + 6,
      target: {
        start,
        end: start + 6,
        text: 'target',
      },
    };
    const excerpt = placementExcerpt(longSource, longSegment, range, [], 60);
    expect(excerpt.target).toBe('target');
    expect(excerpt.point).toBe(false);
    expect(excerpt.before.startsWith('…')).toBe(true);
    expect(excerpt.after.endsWith('…')).toBe(true);
    expect(
      placementExcerpt(
        longSource,
        longSegment,
        {
          position: 'cursor',
          offset: start,
        },
        [],
        60,
      ).point,
    ).toBe(true);
  });
});
