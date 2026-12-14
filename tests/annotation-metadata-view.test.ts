import { expect, it, vi } from 'vitest';
import type { Component } from 'obsidian';
import { setTooltip } from 'obsidian';
import { renderAnnotationMetadata } from '../src/annotations/metadata-view';
import { readAnnotations } from '../src/annotations/reader';
import { parseTranscript } from '../src/transcript/parser';

vi.mock('obsidian', () => ({ setTooltip: vi.fn() }));
class Element {
  children: Element[] = [];
  attributes: Record<string, string> = {};
  textContent = '';
  constructor(
    readonly tag = 'div',
    readonly cls = '',
  ) {}
  createEl(
    tag: string,
    options?: { cls?: string; text?: string; attr?: Record<string, string> },
  ): Element {
    const child = new Element(tag, options?.cls);
    child.textContent = options?.text ?? '';
    child.attributes = options?.attr ?? {};
    this.children.push(child);
    return child;
  }
  createDiv(options?: { cls?: string }): Element {
    return this.createEl('div', options);
  }
  createSpan(options?: { cls?: string; text?: string }): Element {
    return this.createEl('span', options);
  }
  setAttribute(name: string, value: string): void {
    this.attributes[name] = value;
  }
}
function render(prefix: string) {
  const note = readAnnotations(parseTranscript(`[00:00] word%%${prefix}Body%%`))[0];
  if (!note) throw new Error('missing note');
  const host = new Element();
  const events: (() => void)[] = [];
  const component = {
    registerDomEvent: (_: unknown, type: string, callback: (event: Event) => void) => {
      if (type === 'click')
        events.push(() => callback({ stopPropagation: vi.fn() } as unknown as Event));
    },
  } as unknown as Component;
  renderAnnotationMetadata(host as unknown as HTMLElement, note, component);
  return { host, events, note };
}
it('creates no metadata wrapper for a comment without author or date', () => {
  expect(render('').host.children).toEqual([]);
});
it.each([
  ['@Roman ', ['span']],
  ['2026-12-10 ', ['button']],
  ['@Roman 2026-12-10 ', ['span', 'button']],
])('renders only the existing fields for %s', (prefix, tags) => {
  const { host } = render(prefix);
  expect(host.children[0]?.children.map((child) => child.tag)).toEqual(tags);
});
it('exposes the original saved date on hover and tap without changing metadata', () => {
  const { host, events, note } = render('@Roman 2026-12-10T16:23:00+02:00 ');
  const original = JSON.stringify(note);
  const button = host.children[0]?.children.find((child) => child.tag === 'button');
  const time = button?.children[0];
  const localized = time?.textContent;
  expect(setTooltip).toHaveBeenCalledWith(button, '2026-12-10T16:23:00+02:00');
  events[0]?.();
  expect(time?.textContent).toBe('2026-12-10T16:23:00+02:00');
  expect(button?.attributes['aria-pressed']).toBe('true');
  events[0]?.();
  expect(time?.textContent).toBe(localized);
  expect(JSON.stringify(note)).toBe(original);
});
