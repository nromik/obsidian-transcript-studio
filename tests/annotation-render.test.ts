import { expect, it, vi } from 'vitest';
import type { App, Component } from 'obsidian';
import { renderAnnotations } from '../src/annotations/render';
import { parseTranscript } from '../src/transcript/parser';
import { readAnnotations } from '../src/annotations/reader';
import { PROFILES } from '../src/views/projection';

vi.mock('../src/annotations/marker', () => ({ placeAnnotationMarker: () => false }));

vi.mock('obsidian', () => ({
  MarkdownRenderer: { render: vi.fn().mockResolvedValue(undefined) },
  setIcon: vi.fn(),
  setTooltip: vi.fn(),
  Platform: { isMobile: false },
}));
vi.mock('../src/annotations/preview', () => ({ showAnnotationPreview: vi.fn() }));

class Element {
  children: Element[] = [];
  text = '';
  attributes: Record<string, string> = {};
  hidden = false;
  open = false;
  constructor(
    readonly tag = 'div',
    readonly cls = '',
  ) {}
  createEl(
    tag: string,
    options?: { cls?: string; text?: string; attr?: Record<string, string> },
  ): Element {
    const child = new Element(tag, options?.cls);
    child.text = options?.text ?? '';
    child.attributes = options?.attr ?? {};
    this.children.push(child);
    return child;
  }
  createSpan(): Element {
    return this.createEl('span');
  }
  createDiv(): Element {
    return this.createEl('div');
  }
  setAttribute(): void {}
  append(child: Element): void {
    this.children.push(child);
  }
  closest(): null {
    return null;
  }
  querySelectorAll(): Element[] {
    return this.children.filter((child) => child.tag === 'p');
  }
}

it('keeps unanchored segment markers inside the speech paragraph without hidden cards in Markers mode', async () => {
  const source = '[00:00] Speech.%%Review%%';
  const host = new Element();
  const paragraph = host.createEl('p');
  await renderAnnotations(
    {} as App,
    host as unknown as HTMLElement,
    readAnnotations(parseTranscript(source)),
    { ...PROFILES.Transcript, annotationMode: 'markers' },
    'test.md',
    { registerDomEvent: vi.fn() } as unknown as Component,
    undefined,
    source,
  );
  expect(paragraph.children.map((child) => child.cls)).toEqual(['ts-annotation-marker']);
  expect(host.children.filter((child) => child.cls === 'ts-annotation')).toEqual([]);
});

it('does not create any annotation controls in Hidden mode', async () => {
  const source = '[00:00] Speech.\n\n> [!note]\n> Review';
  const host = new Element();
  await renderAnnotations(
    {} as App,
    host as unknown as HTMLElement,
    readAnnotations(parseTranscript(source)),
    { ...PROFILES.Transcript, annotationMode: 'hidden' },
    'test.md',
    { registerDomEvent: vi.fn() } as unknown as Component,
  );
  expect(host.children).toEqual([]);
});

it('renders inline and reference footnotes as superscript numbers, including multiple digits', async () => {
  const source =
    '[00:00] ' +
    Array.from({ length: 10 }, (_, index) => `word^[note ${index}]`).join(' ') +
    ' word[^ref]\n\n[^ref]: Reference note';
  const host = new Element();
  const paragraph = host.createEl('p');
  const registerDomEvent = vi.fn();
  await renderAnnotations(
    {} as App,
    host as unknown as HTMLElement,
    readAnnotations(parseTranscript(source)),
    { ...PROFILES.Transcript, annotationMode: 'markers' },
    'test.md',
    { registerDomEvent } as unknown as Component,
    undefined,
    source,
  );
  expect(paragraph.children).toHaveLength(11);
  expect(paragraph.children.every((marker) => marker.attributes['data-kind'] === 'footnote')).toBe(
    true,
  );
  expect(
    paragraph.children.map((marker) => marker.children.map((child) => [child.tag, child.text])),
  ).toEqual(Array.from({ length: 11 }, (_, index) => [['sup', String(index + 1)]]));
  expect(registerDomEvent.mock.calls.filter((call) => call[1] === 'click')).toHaveLength(11);
});
