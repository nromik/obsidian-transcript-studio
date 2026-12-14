import { expect, it, vi } from 'vitest';
import type { App, Component } from 'obsidian';
import { expandedCommentGroups, renderExpandedAnnotations } from '../src/annotations/expanded-view';
import { readAnnotations } from '../src/annotations/reader';
import { parseTranscript } from '../src/transcript/parser';

class Element {
  children: Element[] = [];
  parent: Element | null = null;
  classes = new Set<string>();
  attributes: Record<string, string> = {};
  events: Record<string, (event: Event) => void> = {};
  textContent = '';
  constructor(
    readonly tag = 'div',
    cls = '',
  ) {
    cls.split(/\s+/).forEach((name) => this.classes.add(name));
  }
  createEl(
    tag: string,
    options?: { cls?: string; text?: string; attr?: Record<string, string> },
  ): Element {
    const element = new Element(tag, options?.cls);
    element.textContent = options?.text ?? '';
    element.attributes = options?.attr ?? {};
    this.append(element);
    return element;
  }
  createDiv(options?: { cls?: string }) {
    return this.createEl('div', options);
  }
  createSpan(options?: { cls?: string; text?: string; attr?: Record<string, string> }) {
    return this.createEl('span', options);
  }
  setText(text: string) {
    this.textContent = text;
  }
  setAttribute(key: string, value: string) {
    this.attributes[key] = value;
  }
  addClass(cls: string) {
    this.classes.add(cls);
  }
  toggleClass(cls: string, enabled: boolean) {
    if (enabled) this.classes.add(cls);
    else this.classes.delete(cls);
  }
  append(child: Element) {
    child.remove();
    child.parent = this;
    this.children.push(child);
  }
  before(child: Element) {
    if (this.parent) {
      child.parent = this.parent;
      this.parent.children.splice(this.parent.children.indexOf(this), 0, child);
    }
  }
  remove() {
    if (this.parent)
      this.parent.children = this.parent.children.filter((element) => element !== this);
  }
  matches(selector: string) {
    if (selector.startsWith('.')) return this.classes.has(selector.slice(1));
    const attribute = /^\[([^=]+)="([^"]+)"\]$/.exec(selector);
    return attribute ? this.attributes[attribute[1] ?? ''] === attribute[2] : this.tag === selector;
  }
  closest(selector: string): Element | null {
    return selector.split(/,\s*/).some((part) => this.matches(part))
      ? this
      : (this.parent?.closest(selector) ?? null);
  }
  querySelectorAll(selector: string): Element[] {
    return this.children.flatMap((child) => [
      ...(child.matches(selector) ? [child] : []),
      ...child.querySelectorAll(selector),
    ]);
  }
}
const mobile = vi.hoisted(() => ({ isMobile: false }));
vi.mock('obsidian', () => ({
  Platform: mobile,
  setIcon: vi.fn(),
  setTooltip: vi.fn(),
  MarkdownRenderer: {
    render: vi.fn(async (_app: unknown, text: string, host: Element) => {
      host.createEl('p', { text });
    }),
  },
}));
vi.mock('../src/annotations/marker', () => ({ placeAnnotationMarker: () => false }));
const source = '[00:00] First%%One%% second%%Two%%.\n[00:10] Third%%Three%%.^[Footnote]';
const document = parseTranscript(source);
const notes = readAnnotations(document);
async function render(renderedNotes = notes) {
  const host = new Element();
  const speech = host.createEl('p', { text: 'Speech.' });
  const ranges = notes.map((note) =>
    speech.createEl('span', {
      attr: { 'data-annotation-target': String(note.anchorTarget?.start ?? -1) },
    }),
  );
  const edit = vi.fn();
  const remove = vi.fn();
  await renderExpandedAnnotations(
    {} as App,
    host as unknown as HTMLElement,
    renderedNotes,
    document,
    'test.md',
    {
      registerDomEvent: (element: Element, event: string, callback: (value: Event) => void) => {
        element.events[event] = callback;
      },
    } as unknown as Component,
    new Map([[notes[3]?.source.start ?? -1, 7]]),
    edit,
    remove,
  );
  return {
    host,
    speech,
    ranges,
    edit,
    remove,
    rows: host.querySelectorAll('.ts-annotation-row'),
    markers: host.querySelectorAll('.ts-annotation-marker'),
  };
}
function fire(element: Element | undefined, event: string, target = element) {
  if (!element) throw new Error('missing element');
  element.events[event]?.({
    target,
    preventDefault: vi.fn(),
    stopPropagation: vi.fn(),
  } as unknown as Event);
}
it('groups only comments within the same segment and orders individual anchors', () => {
  const reversed = [...notes].reverse();
  const groups = expandedCommentGroups(reversed, document);
  expect(groups.map((group) => group.map((note) => note.text))).toEqual([
    ['Footnote'],
    ['Three'],
    ['One', 'Two'],
  ]);
  expect(reversed).toEqual([...notes].reverse());
  const first = notes[0];
  const second = notes[1];
  if (!first || !second) throw new Error('missing comments');
  const movedAnchor = {
    ...first,
    anchorTarget: {
      start: (second.anchorTarget?.start ?? 0) + 1,
      end: (second.anchorTarget?.end ?? 0) + 1,
    },
  };
  expect(expandedCommentGroups([movedAnchor, second], document)[0]).toEqual([second, movedAnchor]);
});
it('renders a shared group without Comments headers/cards and keeps individual actions', async () => {
  const view = await render();
  const groups = view.host.querySelectorAll('.ts-annotation-expanded-group');
  expect(groups.map((group) => group.querySelectorAll('article').length)).toEqual([2, 1, 1]);
  expect(view.host.querySelectorAll('summary')).toHaveLength(0);
  expect(view.host.querySelectorAll('details')).toHaveLength(0);
  expect(view.host.querySelectorAll('.ts-annotation-metadata')).toHaveLength(0);
  expect(view.host.querySelectorAll('.ts-annotation-row-header')).toHaveLength(0);
  expect(view.rows.every((row) => row.attributes['data-without-metadata'] === 'true')).toBe(true);
  expect(
    view.rows.map(
      (row) => row.querySelectorAll('.ts-annotation-text')[0]?.children[0]?.textContent,
    ),
  ).toEqual(['One', 'Two', 'Three', 'Footnote']);
  fire(view.rows[1]?.querySelectorAll('button')[0], 'click');
  fire(view.rows[1]?.querySelectorAll('button')[1], 'click');
  expect(view.edit).toHaveBeenCalledExactlyOnceWith(notes[1]);
  expect(view.remove).toHaveBeenCalledExactlyOnceWith(notes[1]);
  expect(view.markers[3]?.children[0]?.textContent).toBe('7');
});
it('links one marker and row bidirectionally without highlighting the group or siblings', async () => {
  const view = await render();
  fire(view.markers[0], 'pointerenter');
  expect(view.rows.map((row) => row.classes.has('is-linked-annotation'))).toEqual([
    true,
    false,
    false,
    false,
  ]);
  expect(
    view.host
      .querySelectorAll('.ts-annotation-expanded-group')
      .some((group) => group.classes.has('is-linked-annotation')),
  ).toBe(false);
  fire(view.markers[0], 'pointerleave');
  fire(view.rows[1], 'focusin');
  expect(view.ranges.map((range) => range.classes.has('is-linked-annotation'))).toEqual([
    false,
    true,
    false,
    false,
  ]);
  expect(view.markers.map((marker) => marker.classes.has('is-linked-annotation'))).toEqual([
    false,
    true,
    false,
    false,
  ]);
  fire(view.rows[1], 'focusout');
  expect(view.markers.every((marker) => !marker.classes.has('is-linked-annotation'))).toBe(true);
});
it('pins the individual relationship on mobile taps and clears the previous selection', async () => {
  mobile.isMobile = true;
  try {
    const view = await render();
    fire(view.rows[0], 'click');
    expect(view.markers[0]?.attributes['aria-pressed']).toBe('true');
    fire(view.rows[1], 'click');
    expect(view.markers[0]?.attributes['aria-pressed']).toBe('false');
    expect(view.markers[1]?.attributes['aria-pressed']).toBe('true');
    fire(view.markers[1], 'click');
    expect(view.markers[1]?.attributes['aria-pressed']).toBe('false');
  } finally {
    mobile.isMobile = false;
  }
});

it('retains a metadata header only for comments that actually contain metadata', async () => {
  const first = notes[0];
  if (!first) throw new Error('missing comment');
  const withMetadata = {
    ...first,
    comment: {
      bodyOffset: first.comment?.bodyOffset ?? 0,
      displayName: 'Roman',
      createdAt: '2026-12-12',
    },
  };
  const view = await render([withMetadata, ...notes.slice(1)]);
  expect(view.rows[0]?.querySelectorAll('.ts-annotation-row-header')).toHaveLength(1);
  expect(view.rows[0]?.querySelectorAll('.ts-annotation-author')[0]?.textContent).toBe('Roman');
  expect(
    view.rows
      .slice(1)
      .every((row) => row.querySelectorAll('.ts-annotation-row-header').length === 0),
  ).toBe(true);
});
