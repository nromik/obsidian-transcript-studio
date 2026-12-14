import { expect, it, vi } from 'vitest';
import type { App, Component } from 'obsidian';
import { renderCalloutAnnotation } from '../src/annotations/callout-view';
import { readAnnotations } from '../src/annotations/reader';
import { parseTranscript } from '../src/transcript/parser';
import { PROFILES } from '../src/views/projection';
import type { ViewOptions } from '../src/views/projection';
import { showAnnotationPreview } from '../src/annotations/preview';

class Element {
  children: Element[] = [];
  parent: Element | null = null;
  hidden = false;
  textContent = '';
  title = '';
  tabIndex = -1;
  classes = new Set<string>();
  attributes: Record<string, string> = {};
  events: Record<string, (event: unknown) => void> = {};
  constructor(
    readonly tag = 'div',
    cls = '',
  ) {
    for (const name of cls.split(/\s+/)) this.classes.add(name);
  }
  get childNodes() {
    return this.children;
  }
  createEl(
    tag: string,
    options?: { cls?: string; text?: string; attr?: Record<string, string> },
  ): Element {
    const child = new Element(tag, options?.cls);
    child.textContent = options?.text ?? '';
    child.attributes = options?.attr ?? {};
    child.parent = this;
    this.children.push(child);
    return child;
  }
  createDiv(options?: { cls?: string }) {
    return this.createEl('div', options);
  }
  createSpan(options?: { cls?: string; text?: string }) {
    return this.createEl('span', options);
  }
  addClass(cls: string) {
    for (const name of cls.split(/\s+/)) this.classes.add(name);
  }
  toggleClass(cls: string, value: boolean) {
    if (value) this.classes.add(cls);
    else this.classes.delete(cls);
  }
  setAttribute(key: string, value: string) {
    this.attributes[key] = value;
  }
  querySelector(selector: string): Element | null {
    for (const child of this.children) {
      if (child.classes.has(selector.slice(1))) return child;
      const found = child.querySelector(selector);
      if (found) return found;
    }
    return null;
  }
  prepend(child: Element) {
    this.children = [child, ...this.children.filter((item) => item !== child)];
  }
  replaceWith(...children: Element[]) {
    if (this.parent) {
      this.parent.children.splice(this.parent.children.indexOf(this), 1, ...children);
      for (const child of children) child.parent = this.parent;
    }
  }
  querySelectorAll(selector: string): Element[] {
    return this.children.flatMap((child) => [
      ...(child.tag === selector ? [child] : []),
      ...child.querySelectorAll(selector),
    ]);
  }
  append(child: Element) {
    if (child.parent)
      child.parent.children = child.parent.children.filter((item) => item !== child);
    child.parent = this;
    this.children.push(child);
  }
  closest() {
    return this.tag === 'button' ? this : null;
  }
}
const state = vi.hoisted(() => ({
  markdown: [] as string[],
  items: [] as { title: string; run: () => void }[],
}));
vi.mock('obsidian', () => ({
  setIcon: vi.fn(),
  MarkdownRenderer: {
    render: vi.fn(async (_app: unknown, markdown: string, host: Element) => {
      state.markdown.push(markdown);
      const callout = host.createDiv({ cls: 'callout' });
      const title = callout.createDiv({ cls: 'callout-title' });
      title.createSpan({ cls: 'callout-icon' });
      title.createSpan({ cls: 'callout-title-inner', text: 'Original title' });
      callout.createDiv({ cls: 'callout-content' });
    }),
  },
  Menu: class {
    addItem(build: (item: unknown) => void) {
      const data = { title: '', run: () => {} };
      const item = {
        setTitle: (title: string) => {
          data.title = title;
          return item;
        },
        setIcon: () => item,
        onClick: (run: () => void) => {
          data.run = run;
          return item;
        },
      };
      build(item);
      state.items.push(data);
    }
    showAtMouseEvent() {}
  },
}));
vi.mock('../src/annotations/preview', () => ({ showAnnotationPreview: vi.fn() }));
const source = '[00:00] Speech.\n\n> [!warning]- Original title\n> **Body**\n>\n> - [ ] Task';
async function render(mode: ViewOptions['annotationMode'], speech = false) {
  const note = readAnnotations(parseTranscript(source))[0];
  if (!note) throw new Error('missing callout');
  const host = new Element();
  const paragraph = speech ? host.createEl('p') : undefined;
  const edit = vi.fn();
  const remove = vi.fn();
  const interacting = vi.fn();
  const component = {
    registerDomEvent: (element: Element, name: string, callback: (event: unknown) => void) => {
      element.events[name] = callback;
    },
  };
  await renderCalloutAnnotation(
    {} as App,
    host as unknown as HTMLElement,
    note,
    { ...PROFILES.Transcript, ...(mode ? { annotationMode: mode } : {}) },
    'test.md',
    component as unknown as Component,
    edit,
    remove,
    interacting,
    '00:00',
  );
  const callout = host.querySelector('.callout') ?? undefined;
  const title = callout?.querySelector('.callout-title');
  const body = callout?.querySelector('.callout-content');
  if (!callout || !title || !body) throw new Error('missing native callout');
  return { host, paragraph, callout, title, body, note, edit, remove, interacting };
}
function click(target: Element) {
  return { target, preventDefault: vi.fn(), stopPropagation: vi.fn() };
}

it('renders one native callout without an outer disclosure and toggles Compact locally', async () => {
  const view = await render('compact');
  expect(view.host.children).toEqual([view.callout]);
  expect(view.callout.classes.has('callout')).toBe(true);
  expect(view.body.hidden).toBe(true);
  view.title.events.click?.(click(view.title));
  expect(view.body.hidden).toBe(false);
  expect(view.title.attributes['aria-expanded']).toBe('true');
  view.title.events.click?.(click(view.title));
  expect(view.body.hidden).toBe(true);
  expect(view.interacting).toHaveBeenCalledTimes(2);
  expect(view.note.text).toContain('[!warning]- Original title');
  expect(state.markdown.at(-1)).toBe('> [!warning] Original title\n> **Body**\n> \n> - [ ] Task');
});
it('opens Expanded regardless of the saved fold flag and supports keyboard folding', async () => {
  const view = await render('expanded');
  expect(view.body.hidden).toBe(false);
  view.title.events.keydown?.({ ...click(view.title), key: 'Enter' });
  expect(view.body.hidden).toBe(true);
});
it.each(['markers', undefined] as const)(
  'opens the existing preview in Icons mode %s',
  async (mode) => {
    const view = await render(mode);
    view.title.events.click?.(click(view.title));
    expect(showAnnotationPreview).toHaveBeenLastCalledWith(
      expect.anything(),
      view.title,
      [view.note],
      'test.md',
      expect.anything(),
      view.edit,
    );
    expect(view.body.hidden).toBe(true);
    expect(view.callout.classes.has('ts-callout-icon-only')).toBe(true);
    expect(view.callout.querySelector('.ts-annotation-row-actions')).toBeNull();
    expect(view.callout.querySelectorAll('button')).toEqual([]);
  },
);
it('offers the same direct edit and delete buttons as expanded notes without folding', async () => {
  const view = await render('compact');
  const actions = view.title.querySelector('.ts-annotation-row-actions');
  if (!actions) throw new Error('missing actions');
  expect(actions.children.map((button) => button.attributes['aria-label'])).toEqual([
    'Edit annotation',
    'Delete annotation',
  ]);
  for (const button of actions.children) button.events.click?.(click(button));
  expect(view.edit).toHaveBeenCalledWith(view.note);
  expect(view.remove).toHaveBeenCalledWith(view.note);
  expect(view.body.hidden).toBe(true);
  expect(view.title.querySelector('.ts-callout-menu')).toBeNull();
});

it('keeps an icon in the speech paragraph instead of a separate block', async () => {
  const view = await render('markers', true);
  expect(view.host.children).toEqual([view.paragraph]);
  expect(view.paragraph?.children).toEqual([view.callout]);
  expect(view.body.hidden).toBe(true);
  view.title.events.click?.(click(view.title));
  expect(showAnnotationPreview).toHaveBeenLastCalledWith(
    expect.anything(),
    view.title,
    [view.note],
    'test.md',
    expect.anything(),
    view.edit,
  );
});
it.each(['compact', 'expanded'] as const)(
  'keeps %s callouts outside the speech paragraph',
  async (mode) => {
    const view = await render(mode, true);
    expect(view.host.children).toEqual([view.paragraph, view.callout]);
    expect(view.paragraph?.children).toEqual([]);
  },
);
