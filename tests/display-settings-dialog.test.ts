import { expect, it, vi } from 'vitest';
import type { App, WorkspaceLeaf, View } from 'obsidian';

const host = vi.hoisted(() => {
  class Element {
    children: Element[] = [];
    classes = new Set<string>();
    textContent = '';
    scrollTop = 0;
    style = { setProperty: () => {} };
    createEl(_tag: string, options?: { text?: string; cls?: string }): Element {
      const child = new Element();
      child.textContent = options?.text ?? '';
      for (const cls of options?.cls?.split(' ') ?? []) child.classes.add(cls);
      this.children.push(child);
      return child;
    }
    createDiv(options?: { cls?: string }): Element {
      return this.createEl('div', options);
    }
    createSpan(options?: { cls?: string }): Element {
      return this.createEl('span', options);
    }
    addClass(...classes: string[]): void {
      classes.forEach((cls) => this.classes.add(cls));
    }
    setText(text: string): void {
      this.textContent = text;
    }
    setAttribute(): void {}
    prepend(): void {}
    appendText(): void {}
    addEventListener(): void {}
    empty(): void {
      this.children = [];
    }
    querySelector(): null {
      return null;
    }
    querySelectorAll(): Element[] {
      return [];
    }
    count(cls: string): number {
      return (
        Number(this.classes.has(cls)) + this.children.reduce((n, child) => n + child.count(cls), 0)
      );
    }
  }
  class Control {
    toggleEl = new Element();
    change: (value: boolean) => void = () => {};
    setValue(): this {
      return this;
    }
    setDisabled(): this {
      return this;
    }
    setLimits(): this {
      return this;
    }
    setDynamicTooltip(): this {
      return this;
    }
    setIcon(): this {
      return this;
    }
    setTooltip(): this {
      return this;
    }
    setButtonText(): this {
      return this;
    }
    addOptions(): this {
      return this;
    }
    onClick(): this {
      return this;
    }
    onChange(callback: (value: boolean) => void): this {
      this.change = callback;
      return this;
    }
  }
  const modals: Element[] = [];
  const toggles: Control[] = [];
  return {
    Element,
    Control,
    modals,
    toggles,
    views: new Map<string, (leaf: WorkspaceLeaf) => View>(),
  };
});
vi.mock('../src/views/modal-layout', () => ({
  MovableModal: class {
    titleEl = new host.Element();
    contentEl = new host.Element();
    setTitle(): void {}
    open(): void {
      host.modals.push(this.contentEl);
    }
    close(): void {}
  },
}));
vi.mock('../src/views/timestamp-renderer', () => ({ renderTimestamp: vi.fn() }));
vi.mock('../src/views/speaker-renderer', () => ({ renderSpeaker: vi.fn() }));
vi.mock('obsidian', () => ({
  getLanguage: () => 'en',
  setIcon: vi.fn(),
  setTooltip: vi.fn(),
  apiVersion: '1.15.1',
  Plugin: class {
    constructor(public app: unknown) {}
    loadData = async () => null;
    registerView(type: string, factory: (leaf: WorkspaceLeaf) => View): void {
      host.views.set(type, factory);
    }
    register(): void {}
    registerEvent(): void {}
    addCommand(): void {}
    addSettingTab(): void {}
  },
  ItemView: class {},
  PluginSettingTab: class {},
  Modal: class {},
  Notice: class {},
  MarkdownView: class {},
  TFile: class {},
  Component: class {},
  ToggleComponent: class extends host.Control {
    constructor() {
      super();
      host.toggles.push(this);
    }
  },
  Setting: class {
    settingEl: InstanceType<typeof host.Element>;
    controlEl = new host.Element();
    nameEl = new host.Element();
    constructor(parent: InstanceType<typeof host.Element>) {
      this.settingEl = parent.createDiv({ cls: 'setting-item' });
    }
    setName(): this {
      return this;
    }
    setDesc(): this {
      return this;
    }
    addToggle(callback: (control: InstanceType<typeof host.Control>) => void): this {
      callback(new host.Control());
      return this;
    }
    addDropdown = this.addToggle;
    addText = this.addToggle;
    addSlider = this.addToggle;
    addButton = this.addToggle;
    addExtraButton = this.addToggle;
    addColorPicker = this.addToggle;
  },
}));
import TranscriptStudioPlugin from '../src/main';

it('replaces all settings sections and footer instead of accumulating them when scope changes', async () => {
  const app = {
    workspace: { on: vi.fn(), onLayoutReady: vi.fn(), requestSaveLayout: vi.fn() },
    vault: { on: vi.fn() },
    metadataCache: { on: vi.fn() },
  };
  const plugin = new TranscriptStudioPlugin(app as unknown as App, {
    id: 'transcript-studio',
    name: 'Test',
    version: '0.1.4',
    minAppVersion: '1.8.0',
    author: 'Test',
    description: 'Test',
  });
  await plugin.onload();
  const view = host.views.get('transcript-studio')?.({} as WorkspaceLeaf) as unknown as {
    openDisplaySettings(): void;
    applyDisplaySettings(): void;
    app: typeof app;
  };
  view.app = app;
  view.applyDisplaySettings = vi.fn();
  view.openDisplaySettings();
  const root = host.modals[0];
  const toggle = host.toggles[0];
  expect(root).toBeDefined();
  const count = root?.count('ts-display-card');
  expect(count).toBe(5);
  for (const local of [true, false, true, false, true, false]) {
    toggle?.change(local);
    expect(root?.count('ts-display-card')).toBe(count);
    expect(root?.count('ts-display-footer')).toBe(1);
    expect(root?.count('ts-display-scope-toggle')).toBe(1);
  }
  expect(host.toggles).toHaveLength(1);
});
