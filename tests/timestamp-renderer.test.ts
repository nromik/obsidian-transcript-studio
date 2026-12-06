import { expect, it, vi } from 'vitest';
import { renderTimestamp, prependSegmentTimestamp } from '../src/views/timestamp-renderer';
import { DEFAULT_DISPLAY_SETTINGS } from '../src/views/display-settings';

vi.mock('obsidian', () => ({
  setIcon: (element: NodeStub, icon: string) => {
    element.icon = icon;
  },
}));
class NodeStub {
  children: (NodeStub | string)[] = [];
  textContent = '';
  style = { setProperty: vi.fn() };
  tagName = 'DIV';
  get firstElementChild(): NodeStub | null {
    return (
      (this.children.find((child) => child instanceof NodeStub) as NodeStub | undefined) ?? null
    );
  }
  prepend(...nodes: (NodeStub | string)[]): void {
    this.children = [...nodes, ...this.children.filter((child) => !nodes.includes(child))];
  }
  title = '';
  icon = '';
  attributes = new Map<string, string>();
  createSpan(options: { text?: string }): NodeStub {
    const child = new NodeStub();
    child.textContent = options.text ?? '';
    this.children.push(child);
    return child;
  }
  appendText(value: string): void {
    this.children.push(value);
  }
  setAttribute(key: string, value: string): void {
    this.attributes.set(key, value);
  }
  get text(): string {
    return (
      this.textContent +
      this.children.map((child) => (typeof child === 'string' ? child : child.text)).join('')
    );
  }
}
it('renders modes, encloses the whole marker and never decorates absolute chapters with duration', () => {
  for (const [time, expected] of [
    ['start', '(02:51)'],
    ['range', '(02:51–03:25)'],
    ['duration', '(Δ00:34)'],
  ] as const) {
    const root = new NodeStub();
    renderTimestamp(root as unknown as HTMLElement, 171000, 205000, {
      ...DEFAULT_DISPLAY_SETTINGS,
      time,
      durationMarker: 'Δ',
    });
    expect(root.text).toBe(expected);
  }
  const root = new NodeStub();
  renderTimestamp(root as unknown as HTMLElement, 171000, 205000, {
    ...DEFAULT_DISPLAY_SETTINGS,
    time: 'duration',
    markerPosition: 'after',
    durationMarker: 'custom',
    customDurationMarker: '<b>⌛</b>',
    timestampEnclosure: 'custom',
    timestampOpening: '| ',
    timestampClosing: ' |',
  });
  expect(root.text).toBe('| 00:34<b>⌛</b> |');
  const chapter = new NodeStub();
  renderTimestamp(
    chapter as unknown as HTMLElement,
    171000,
    205000,
    { ...DEFAULT_DISPLAY_SETTINGS, time: 'duration' },
    true,
  );
  expect(chapter.text).toBe('(02:51)');
});
it('uses a native icon with accessible name and allows disabling it', () => {
  const root = new NodeStub();
  renderTimestamp(root as unknown as HTMLElement, 0, 34000, {
    ...DEFAULT_DISPLAY_SETTINGS,
    time: 'duration',
  });
  const wrapper = root.children[0] as NodeStub;
  const marker = wrapper.children[1] as NodeStub;
  expect(marker.icon).toBe('timer');
  expect(marker.attributes.get('aria-label')).toBe('Timer');
  const none = new NodeStub();
  renderTimestamp(none as unknown as HTMLElement, 0, 34000, {
    ...DEFAULT_DISPLAY_SETTINGS,
    time: 'duration',
    durationMarker: 'none',
  });
  expect(none.text).toBe('(00:34)');
});

it('keeps timestamps inside prose so joined segments retain one paragraph child', () => {
  for (const body of ['First sentence.', 'Second sentence.']) {
    const segment = new NodeStub();
    const paragraph = new NodeStub();
    paragraph.tagName = 'P';
    paragraph.appendText(body);
    segment.children.push(paragraph);
    prependSegmentTimestamp(
      segment as unknown as HTMLElement,
      171000,
      205000,
      DEFAULT_DISPLAY_SETTINGS,
    );
    expect(segment.children).toEqual([paragraph]);
    expect(paragraph.text).toBe('(02:51) ' + body);
  }
});
it('preserves non-prose Markdown blocks and multiple paragraphs', () => {
  for (const tag of ['PRE', 'UL', 'BLOCKQUOTE', 'P']) {
    const segment = new NodeStub();
    const block = new NodeStub();
    block.tagName = tag;
    block.appendText('Content');
    const following = new NodeStub();
    following.tagName = 'P';
    following.appendText('Next paragraph');
    segment.children.push(block, following);
    prependSegmentTimestamp(segment as unknown as HTMLElement, 0, 1000, DEFAULT_DISPLAY_SETTINGS);
    expect(block.text).toBe(tag === 'P' ? '(00:00) Content' : 'Content');
    expect(segment.children).toContain(block);
    expect(segment.children).toContain(following);
    expect(following.text).toBe('Next paragraph');
  }
});

it('combines bold, italic and underline on whole start, range, duration and chapter markers', () => {
  for (const time of ['start', 'range', 'duration'] as const) {
    for (const absolute of [false, true]) {
      for (let mask = 0; mask < 8; mask++) {
        const root = new NodeStub();
        const options = {
          ...DEFAULT_DISPLAY_SETTINGS,
          time,
          timestampBold: Boolean(mask & 1),
          timestampItalic: Boolean(mask & 2),
          timestampUnderline: Boolean(mask & 4),
        };
        const result = renderTimestamp(
          root as unknown as HTMLElement,
          5000,
          15000,
          options,
          absolute,
        );
        const wrapper = result as unknown as NodeStub;
        expect(wrapper.attributes.get('data-bold')).toBe(String(options.timestampBold));
        expect(wrapper.attributes.get('data-italic')).toBe(String(options.timestampItalic));
        expect(wrapper.attributes.get('data-underline')).toBe(String(options.timestampUnderline));
        expect(wrapper.text).toBe(
          absolute || time === 'start' ? '(00:05)' : time === 'range' ? '(00:05–00:15)' : '(00:10)',
        );
        expect(options.timestampBold).toBe(Boolean(mask & 1));
      }
    }
  }
});

it('colors whole labels consistently and leaves theme fallback untouched by default', () => {
  for (const time of ['start', 'range', 'duration'] as const) {
    const root = new NodeStub();
    const colored = renderTimestamp(root as unknown as HTMLElement, 5000, 10000, {
      ...DEFAULT_DISPLAY_SETTINGS,
      time,
      timestampColor: '#12abEF',
    }) as unknown as NodeStub;
    expect(colored.style.setProperty).toHaveBeenCalledExactlyOnceWith(
      '--ts-timestamp-color',
      '#12abEF',
    );
  }
  for (const timestampColor of ['', 'url(unsafe)']) {
    const root = new NodeStub();
    const plain = renderTimestamp(root as unknown as HTMLElement, 5000, 10000, {
      ...DEFAULT_DISPLAY_SETTINGS,
      timestampColor,
    }) as unknown as NodeStub;
    expect(plain.style.setProperty).not.toHaveBeenCalled();
  }
});
