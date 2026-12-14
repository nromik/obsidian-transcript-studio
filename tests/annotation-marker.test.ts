import { expect, it, vi } from 'vitest';
import { placeAnnotationMarker } from '../src/annotations/marker';
import { createAnnotation } from '../src/annotations/edit';
import { parseTranscript } from '../src/transcript/parser';
import { readAnnotations } from '../src/annotations/reader';

function setup(rendered = 'word and word') {
  const source = '[00:00] word and word';
  const segment = parseTranscript(source).segments[0];
  if (!segment) throw new Error('missing segment');
  const after = createAnnotation(source, 0, 21, 'obsidian', 'Review', { start: 17, end: 21 }).after;
  const note = readAnnotations(parseTranscript(after))[0];
  if (!note) throw new Error('missing annotation');
  const node = {
    nodeType: 3,
    data: rendered,
    length: rendered.length,
    parentElement: { closest: () => null },
  };
  const start = vi.fn();
  const insert = vi.fn();
  const host = {
    ownerDocument: {
      createTreeWalker: () => {
        let seen = false;
        return {
          nextNode: () => {
            if (seen) return null;
            seen = true;
            return node;
          },
        };
      },
      createRange: () => ({ setStart: start, collapse: vi.fn(), insertNode: insert }),
    },
  } as unknown as HTMLElement;
  return { host, after, note, node, start, insert };
}
it('places the marker after the selected second occurrence', () => {
  const { host, after, note, node, start, insert } = setup();
  const marker = {} as HTMLElement;
  expect(placeAnnotationMarker(host, marker, after, note)).toBe(true);
  expect(start).toHaveBeenCalledWith(node, 13);
  expect(insert).toHaveBeenCalledWith(marker);
});
it('falls back rather than attaching to a different rendered occurrence', () => {
  const { host, after, note, insert } = setup('word');
  expect(placeAnnotationMarker(host, {} as HTMLElement, after, note)).toBe(false);
  expect(insert).not.toHaveBeenCalled();
});

it('ignores callout title/body text when mapping a speech annotation', () => {
  const { host, after, note, node, start } = setup();
  const annotationText = {
    nodeType: 3,
    data: 'Review title word and word',
    parentElement: {
      closest: (selector: string) => (selector.includes('.ts-callout-annotation') ? {} : null),
    },
  };
  const nodes = [node, annotationText];
  vi.spyOn(host.ownerDocument, 'createTreeWalker').mockReturnValue({
    nextNode: () => nodes.shift() ?? null,
  } as unknown as TreeWalker);
  expect(placeAnnotationMarker(host, {} as HTMLElement, after, note)).toBe(true);
  expect(start).toHaveBeenCalledWith(node, 13);
});
