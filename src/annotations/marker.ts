import { normalized, visibleCharacters } from './markdown-selection';
import { parseTranscript } from '../transcript/parser';
import type { Annotation } from './reader';
import { readAnnotations } from './reader';
import { withoutAnnotations } from './display';

/** Fall back to the segment marker whenever Markdown prevents an exact rendered mapping. */
export function placeAnnotationMarker(
  host: HTMLElement,
  marker: HTMLElement,
  source: string,
  note: Annotation,
): boolean {
  const target = note.anchorTarget;
  const native = !!note.comment || (note.kind === 'footnote' && !note.anchor);
  const rawQuote = native ? (note.targetText ?? '') : note.anchor?.quote;
  const quote = typeof note.anchor?.displayQuote === 'string' ? note.anchor.displayQuote : rawQuote;
  if (!target || (!native && (!quote || !rawQuote)) || note.anchor?.scope === 'segment')
    return false;
  const document = parseTranscript(source);
  const segment = document.segments.find(
    (item) => target.start >= item.body.start && target.end <= item.body.end,
  );
  if (!segment) return false;
  const nodes: Text[] = [];
  const walker = host.ownerDocument.createTreeWalker(host, 4);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (
      node.nodeType !== 3 ||
      node.parentElement?.closest(
        '.ts-annotation, .ts-annotation-marker, .ts-callout-annotation, .transcript-studio-timestamp',
      )
    )
      continue;
    nodes.push(node as Text);
  }
  const rendered = nodes.map((node) => node.data).join('');
  const occurrences = (text: string, needle = quote ?? ''): number[] => {
    const positions: number[] = [];
    for (let at = text.indexOf(needle); at >= 0; at = text.indexOf(needle, at + 1))
      positions.push(at);
    return positions;
  };
  const notes = readAnnotations(document);
  let end: number;
  let highlightLength: number;
  if (native) {
    const mapped = normalized(
      visibleCharacters(
        source,
        segment.body,
        notes.flatMap((item) => (item.definition ? [item.source, item.definition] : [item.source])),
      ),
    );
    // DOM coordinates are UTF-16, while source range lengths count Unicode code points.
    let units = 0;
    const dom = normalized(
      Array.from(rendered, (value) => {
        const item = { value, start: units, end: units + value.length };
        units += value.length;
        return item;
      }),
    );
    if (mapped.map((item) => item.value).join('') !== dom.map((item) => item.value).join(''))
      return false;
    let last = mapped.length - 1;
    while (last >= 0 && (mapped[last]?.end ?? Infinity) > target.end) last--;
    end = dom[last]?.end ?? 0;
    const first = mapped.findIndex((item) => item.end > target.start);
    const start = dom[first]?.start ?? end;
    highlightLength = target.end > target.start ? end - start : 0;
  } else {
    const raw = withoutAnnotations(source, segment.body, notes);
    const matches = occurrences(rendered);
    if (!rawQuote || matches.length !== occurrences(raw, rawQuote).length) return false;
    const prefix = withoutAnnotations(
      source,
      { start: segment.body.start, end: target.start },
      notes,
    );
    end =
      (matches[occurrences(prefix, rawQuote).length] ?? -(quote?.length ?? 0)) +
      (quote?.length ?? 0);
    if (end <= 0) return false;
    highlightLength = quote?.length ?? 0;
  }
  let offset = 0;
  for (const node of nodes) {
    if (offset + node.length >= end) {
      const link = node.parentElement?.closest('a, button');
      if (link) link.after(marker);
      else {
        const range = host.ownerDocument.createRange();
        range.setStart(node, end - offset);
        range.collapse(true);
        range.insertNode(marker);
      }
      // Mark each text-node portion separately so links and emphasis retain their structure.
      const highlightWalker = host.ownerDocument.createTreeWalker(host, 4);
      const portions: { node: Text; start: number; end: number }[] = [];
      let position = 0;
      for (
        let current = highlightWalker.nextNode();
        current;
        current = highlightWalker.nextNode()
      ) {
        if (
          current.nodeType !== 3 ||
          current.parentElement?.closest(
            '.ts-annotation, .ts-annotation-marker, .ts-callout-annotation, .transcript-studio-timestamp',
          )
        )
          continue;
        const text = current as Text;
        const from = Math.max(0, end - highlightLength - position);
        const to = Math.min(text.length, end - position);
        if (to > from && !text.parentElement?.closest('.ts-annotation-target'))
          portions.push({ node: text, start: from, end: to });
        position += text.length;
      }
      for (const portion of portions.reverse()) {
        const highlight = host.ownerDocument.createRange();
        if (typeof highlight.surroundContents !== 'function') continue;
        highlight.setStart(portion.node, portion.start);
        highlight.setEnd(portion.node, portion.end);
        const span = host.ownerDocument.createElement('span');
        span.className = 'ts-annotation-target';
        span.setAttribute('data-annotation-target', String(target.start));
        highlight.surroundContents(span);
      }
      return true;
    }
    offset += node.length;
  }
  return false;
}
