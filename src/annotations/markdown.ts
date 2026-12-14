import { MarkdownRenderer } from 'obsidian';
import type { App, Component } from 'obsidian';

const blockTags = new Set(['P', 'UL', 'OL', 'LI', 'DIV', 'PRE', 'BLOCKQUOTE', 'TABLE', 'HR']);
function inline(node: Node | null): boolean {
  return (
    !!node &&
    (node.nodeType === 3
      ? !!node.textContent?.trim()
      : node.nodeType === 1 && !blockTags.has((node as Element).tagName))
  );
}

/** Normalize soft breaks after Markdown parsing, without touching code or block structure. */
export function normalizeAnnotationBreaks(host: HTMLElement): void {
  for (const block of host.querySelectorAll<HTMLElement>('p, li')) {
    const document = block.ownerDocument;
    const walker = document.createTreeWalker(block, 4);
    const nodes: Text[] = [];
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (
        node.parentElement?.closest('p, li') !== block ||
        node.parentElement?.closest('pre, code, svg, math, .math, .katex, .mermaid')
      )
        continue;
      if (node.textContent?.includes('\n')) nodes.push(node as Text);
    }
    for (const node of nodes) {
      const lines = node.data.split(/\r?\n/);
      const fragment = document.createDocumentFragment();
      for (const [index, line] of lines.entries()) {
        if (index > 0) {
          const before = lines[index - 1] ?? '';
          const previous = before.trim() ? null : node.previousSibling;
          const after = lines.slice(index).join('').trim();
          const hasBefore = !!before.trim() || inline(previous);
          const following = after ? null : node.nextSibling;
          const hasAfter = !!after || inline(following);
          if (
            hasBefore &&
            hasAfter &&
            !(previous?.nodeType === 1 && (previous as Element).tagName === 'BR') &&
            !(following?.nodeType === 1 && (following as Element).tagName === 'BR')
          )
            fragment.append(document.createElement('br'));
        }
        fragment.append(document.createTextNode(line));
      }
      node.replaceWith(fragment);
    }
  }
}

export async function renderAnnotationMarkdown(
  app: App,
  markdown: string,
  host: HTMLElement,
  path: string,
  component: Component,
): Promise<void> {
  host.addClass('ts-annotation-markdown');
  await MarkdownRenderer.render(app, markdown, host, path, component);
  normalizeAnnotationBreaks(host);
}
