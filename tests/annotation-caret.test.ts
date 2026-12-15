import { afterEach, expect, it, vi } from 'vitest';
import { caretRangeAtPoint } from '../src/annotations/caret';

afterEach(() => vi.unstubAllGlobals());

function host() {
  const text = { textContent: 'A😀B' };
  let node = text;
  let offset = 0;
  const range = {
    setStart: vi.fn((value: typeof text, index: number) => {
      node = value;
      offset = index;
    }),
    collapse: vi.fn(),
    getClientRects: () => [{ left: offset * 10, top: 10, bottom: 30 }],
    cloneRange: () => ({ startContainer: node, startOffset: offset }),
  };
  const nodes = [text][Symbol.iterator]();
  const doc = {
    createRange: () => range,
    elementFromPoint: () => text,
    createTreeWalker: () => ({ nextNode: () => nodes.next().value }),
  };
  return {
    text,
    range,
    doc,
    element: { ownerDocument: doc, contains: (value: unknown) => value === text },
  };
}

it('uses the standard API in the host document and returns a collapsed caret', () => {
  const h = host();
  const point = vi.fn(() => ({ offsetNode: h.text, offset: 3 }));
  Object.assign(h.doc, { caretPositionFromPoint: point });
  expect(caretRangeAtPoint(h.element as unknown as HTMLElement, 30, 15)).toBe(h.range);
  expect(point).toHaveBeenCalledWith(30, 15);
  expect(h.range.setStart).toHaveBeenCalledWith(h.text, 3);
  expect(h.range.collapse).toHaveBeenCalledWith(true);
});

it.each([null, { offsetNode: {}, offset: 0 }])(
  'rejects a standard caret outside the host: %s',
  (caret) => {
    const h = host();
    Object.assign(h.doc, { caretPositionFromPoint: () => caret });
    expect(caretRangeAtPoint(h.element as unknown as HTMLElement, 30, 15)).toBeNull();
  },
);

it('uses range geometry on older browsers without splitting a surrogate pair', () => {
  vi.stubGlobal('NodeFilter', { SHOW_TEXT: 4 });
  const h = host();
  expect(caretRangeAtPoint(h.element as unknown as HTMLElement, 29, 15)).toEqual({
    startContainer: h.text,
    startOffset: 3,
  });
  expect(h.range.setStart.mock.calls.map(([, offset]) => offset)).toEqual([0, 1, 3, 4]);
});

it('rejects hits outside the host on older browsers', () => {
  const h = host();
  h.element.contains = () => false;
  expect(caretRangeAtPoint(h.element as unknown as HTMLElement, 29, 15)).toBeNull();
});

it('keeps trailing-whitespace clicks on the current line instead of a closer next-line character', () => {
  vi.stubGlobal('NodeFilter', { SHOW_TEXT: 4 });
  const h = host();
  h.range.getClientRects = () => {
    const offset = h.range.setStart.mock.lastCall?.[1] ?? 0;
    return [
      offset < 3
        ? { left: offset * 50, top: 10, bottom: 30 }
        : { left: offset === 4 ? 250 : 0, top: 34, bottom: 54 },
    ];
  };
  expect(caretRangeAtPoint(h.element as unknown as HTMLElement, 240, 20)).toEqual({
    startContainer: h.text,
    startOffset: 1,
  });
});
