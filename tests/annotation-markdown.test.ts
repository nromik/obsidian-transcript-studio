import { beforeEach, afterEach, expect, it, vi } from 'vitest';
import type { App, Component } from 'obsidian';
import { MarkdownRenderer } from 'obsidian';
import { normalizeAnnotationBreaks, renderAnnotationMarkdown } from '../src/annotations/markdown';

class DomNode {
  children: DomNode[] = [];
  parentElement: DomNode | null = null;
  classes = new Set<string>();
  constructor(
    readonly nodeType: number,
    readonly tagName = '',
    readonly data = '',
  ) {}
  get textContent(): string {
    return this.nodeType === 3
      ? this.data
      : this.children.map((child) => child.textContent).join('');
  }
  get previousSibling(): DomNode | null {
    return this.parentElement?.children[this.parentElement.children.indexOf(this) - 1] ?? null;
  }
  get nextSibling(): DomNode | null {
    return this.parentElement?.children[this.parentElement.children.indexOf(this) + 1] ?? null;
  }
  get ownerDocument() {
    return dom;
  }
  addClass(name: string) {
    this.classes.add(name);
  }
  append(...children: DomNode[]) {
    for (const child of children) {
      if (child.nodeType === 11) {
        this.append(...child.children);
        continue;
      }
      child.parentElement = this;
      this.children.push(child);
    }
  }
  replaceWith(fragment: DomNode) {
    if (!this.parentElement) throw new Error('missing parent');
    fragment.children.forEach((child) => {
      child.parentElement = this.parentElement;
    });
    this.parentElement.children.splice(
      this.parentElement.children.indexOf(this),
      1,
      ...fragment.children,
    );
  }
  closest(selectors: string): DomNode | null {
    return selectors
      .split(/,\s*/)
      .some((selector) =>
        selector.startsWith('.')
          ? this.classes.has(selector.slice(1))
          : this.tagName === selector.toUpperCase(),
      )
      ? this
      : (this.parentElement?.closest(selectors) ?? null);
  }
  querySelectorAll(selectors: string): DomNode[] {
    return this.children.flatMap((child) => [
      ...(selectors.split(/,\s*/).some((selector) => child.tagName === selector.toUpperCase())
        ? [child]
        : []),
      ...child.querySelectorAll(selectors),
    ]);
  }
}
const dom = {
  createElement: (tag: string) => new DomNode(1, tag.toUpperCase()),
  createTextNode: (text: string) => new DomNode(3, '', text),
  createDocumentFragment: () => new DomNode(11),
  createTreeWalker: (root: DomNode) => {
    const collect = (node: DomNode): DomNode[] =>
      node.children.flatMap((child) => (child.nodeType === 3 ? [child] : collect(child)));
    const nodes = collect(root);
    return { nextNode: () => nodes.shift() ?? null };
  },
};
vi.mock('obsidian', () => ({
  MarkdownRenderer: {
    render: vi.fn(async (_app: unknown, markdown: string, host: DomNode) => {
      for (const paragraph of markdown.split('\n\n')) {
        const p = dom.createElement('p');
        p.append(dom.createTextNode(paragraph));
        host.append(p);
      }
    }),
  },
}));
const html = (node: DomNode): HTMLElement => node as unknown as HTMLElement;
beforeEach(() => {
  vi.stubGlobal('createEl', dom.createElement);
  vi.stubGlobal('createFragment', dom.createDocumentFragment);
});
afterEach(() => vi.unstubAllGlobals());

it('renders three soft lines within one paragraph and keeps blank lines as separate paragraphs', async () => {
  const host = dom.createElement('div');
  const source = 'First\nSecond\nThird\n\nNew paragraph';
  await renderAnnotationMarkdown({} as App, source, html(host), 'test.md', {} as Component);
  expect(host.children.map((child) => child.tagName)).toEqual(['P', 'P']);
  expect(
    host.children[0]?.children.map((child) => (child.nodeType === 3 ? child.data : child.tagName)),
  ).toEqual(['First', 'BR', 'Second', 'BR', 'Third']);
  expect(host.children[1]?.textContent).toBe('New paragraph');
  expect(vi.spyOn(MarkdownRenderer, 'render')).toHaveBeenLastCalledWith(
    expect.anything(),
    source,
    host,
    'test.md',
    expect.anything(),
  );
});
it('does not double renderer-generated hard breaks or replace inline links/emphasis', () => {
  const host = dom.createElement('div');
  const p = dom.createElement('p');
  const link = dom.createElement('a');
  link.append(dom.createTextNode('Link'));
  const emphasis = dom.createElement('strong');
  emphasis.append(dom.createTextNode('Bold'));
  p.append(link, dom.createElement('br'), dom.createTextNode('\nSecond\n'), emphasis);
  host.append(p);
  normalizeAnnotationBreaks(html(host));
  expect(p.querySelectorAll('br')).toHaveLength(2);
  expect(p.children[0]).toBe(link);
  expect(p.children.at(-1)).toBe(emphasis);
});
it('leaves nested lists, task controls and code intact without inserting structural breaks', () => {
  const host = dom.createElement('div');
  const li = dom.createElement('li');
  const checkbox = dom.createElement('input');
  const code = dom.createElement('code');
  code.append(dom.createTextNode('code\nkeeps newlines'));
  const nested = dom.createElement('ul');
  li.append(checkbox, dom.createTextNode('Task\ncontinued\n'), nested, code);
  host.append(li);
  normalizeAnnotationBreaks(html(host));
  expect(li.querySelectorAll('br')).toHaveLength(1);
  expect(li.children[0]).toBe(checkbox);
  expect(li.children).toContain(nested);
  expect(code.textContent).toBe('code\nkeeps newlines');
});

it('does not insert a duplicate break before a renderer-generated br and is idempotent', () => {
  const host = dom.createElement('div');
  const p = dom.createElement('p');
  p.append(dom.createTextNode('First\n'), dom.createElement('br'), dom.createTextNode('Second'));
  host.append(p);
  normalizeAnnotationBreaks(html(host));
  normalizeAnnotationBreaks(html(host));
  expect(p.querySelectorAll('br')).toHaveLength(1);
});
