/** Use standard caret hit-testing, with range geometry for older WebKit hosts. */
export function caretRangeAtPoint(host: HTMLElement, x: number, y: number): Range | null {
  const doc = host.ownerDocument;
  if (typeof doc.caretPositionFromPoint === 'function') {
    const caret = doc.caretPositionFromPoint(x, y);
    if (!caret || !host.contains(caret.offsetNode)) return null;
    const range = doc.createRange();
    range.setStart(caret.offsetNode, caret.offset);
    range.collapse(true);
    return range;
  }

  const hit = doc.elementFromPoint(x, y);
  if (!hit || !host.contains(hit)) return null;
  const walker = doc.createTreeWalker(host, NodeFilter.SHOW_TEXT);
  const probe = doc.createRange();
  let closest: Range | null = null;
  let vertical = Infinity;
  let horizontal = Infinity;
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = node.textContent ?? '';
    // Code-point boundaries avoid inserting into a UTF-16 surrogate pair.
    let offset = 0;
    for (const character of [...text, '']) {
      probe.setStart(node, offset);
      probe.collapse(true);
      for (const rect of Array.from(probe.getClientRects())) {
        const dx = Math.abs(x - rect.left);
        const dy = Math.max(rect.top - y, 0, y - rect.bottom);
        if (dy < vertical || (dy === vertical && dx < horizontal)) {
          vertical = dy;
          horizontal = dx;
          closest = probe.cloneRange();
        }
      }
      offset += character.length;
    }
  }
  return closest;
}
