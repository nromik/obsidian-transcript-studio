import { afterEach, expect, it, vi } from 'vitest';
import type { App, ItemView } from 'obsidian';
import { addHeaderActions } from '../src/views/header-actions';
import { commandTooltip } from '../src/views/command-tooltip';

vi.mock('obsidian', () => ({
  Platform: { isMacOS: true },
  setTooltip: (button: { tooltip: string }, label: string) => {
    button.tooltip = label;
  },
  Menu: class {},
}));
class Button {
  hidden = false;
  tooltip = '';
  tabIndex = -1;
  onkeydown: ((event: KeyboardEvent) => void) | null = null;
  classes = new Set<string>();
  attributes = new Map<string, string>();
  events = new Map<string, () => void>();
  classList = {
    add: (name: string) => this.classes.add(name),
    toggle: (name: string, enabled: boolean) =>
      enabled ? this.classes.add(name) : this.classes.delete(name),
  };
  setAttribute(name: string, value: string): void {
    this.attributes.set(name, value);
  }
  addEventListener(name: string, callback: () => void): void {
    this.events.set(name, callback);
  }
  removeEventListener(name: string): void {
    this.events.delete(name);
  }
  remove = vi.fn();
}
afterEach(() => vi.unstubAllGlobals());

it('retains DOM/focus order, collapses groups without orphan separators and disposes listeners/observer', () => {
  let resize: (width: number) => void = () => {};
  const disconnect = vi.fn();
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(callback: (entries: { contentRect: { width: number } }[]) => void) {
        resize = (width) => callback([{ contentRect: { width } }]);
      }
      observe(): void {}
      disconnect = disconnect;
    },
  );
  const dom: Button[] = [];
  const cleanup: (() => void)[] = [];
  const run = vi.fn();
  const view = {
    contentEl: { clientWidth: 600 },
    addAction: (_icon: string, title: string) => {
      const button = new Button();
      button.tooltip = title;
      dom.unshift(button);
      return button;
    },
  } as unknown as ItemView;
  const header = addHeaderActions(
    view,
    [
      { title: 'Chapters', icon: 'list-tree', group: 'navigation', run },
      { title: 'Pair', icon: 'columns-2', group: 'views', run, secondary: true },
      { title: 'Studio', icon: 'captions', group: 'views', run },
      { title: 'Export', icon: 'download', group: 'document', run, secondary: true },
      { title: 'Display', icon: 'sliders-horizontal', group: 'display', run },
    ],
    (dispose) => cleanup.push(dispose),
  );
  expect(dom.filter((b) => !b.hidden).map((b) => b.tooltip)).toEqual([
    'Chapters',
    'Pair',
    'Studio',
    'Export',
    'Display',
  ]);
  expect(dom.map((b) => b.classes.has('is-group-start'))).toEqual([
    false,
    true,
    false,
    true,
    false,
    true,
  ]);
  expect(dom.every((b) => b.tabIndex === 0)).toBe(true);
  const preventDefault = vi.fn();
  dom[0]?.onkeydown?.({
    key: 'Enter',
    preventDefault,
    stopPropagation: vi.fn(),
  } as unknown as KeyboardEvent);
  expect(run).toHaveBeenCalledOnce();
  expect(preventDefault).toHaveBeenCalled();
  resize(260);
  expect(dom.filter((b) => !b.hidden).map((b) => b.tooltip)).toEqual([
    'Chapters',
    'Studio',
    'More transcript actions',
    'Display',
  ]);
  expect(dom.filter((b) => !b.hidden).map((b) => b.classes.has('is-group-start'))).toEqual([
    false,
    true,
    true,
    true,
  ]);
  header.setVisible(false);
  expect(dom.every((b) => b.hidden && !b.classes.has('is-group-start'))).toBe(true);
  header.setVisible(true);
  resize(600);
  expect(dom.filter((b) => !b.hidden)).toHaveLength(5);
  cleanup.forEach((dispose) => dispose());
  expect(disconnect).toHaveBeenCalledOnce();
  expect(dom.every((b) => b.onkeydown === null && b.remove.mock.calls.length === 1)).toBe(true);
});

it('shows current assigned shortcuts on hover and prevents updates after disposal', async () => {
  const button = new Button();
  let source = JSON.stringify({
    'transcript-studio:export-transcript': [{ modifiers: ['Mod', 'Shift'], key: 'e' }],
  });
  const read = vi.fn(async () => source);
  const app = {
    vault: { configDir: '.obsidian', adapter: { exists: async () => true, read } },
  } as unknown as App;
  const dispose = commandTooltip(
    button as unknown as HTMLElement,
    'Export transcript',
    app,
    'transcript-studio:export-transcript',
  );
  button.events.get('pointerenter')?.();
  await vi.waitFor(() => expect(button.tooltip).toBe('Export transcript (⌘+⇧+E)'));
  source = '{}';
  button.events.get('focus')?.();
  await vi.waitFor(() => expect(button.tooltip).toBe('Export transcript'));
  source = 'invalid json';
  button.events.get('pointerenter')?.();
  await vi.waitFor(() => expect(read).toHaveBeenCalledTimes(3));
  expect(button.tooltip).toBe('Export transcript');
  dispose();
  expect(button.events.size).toBe(0);
});
