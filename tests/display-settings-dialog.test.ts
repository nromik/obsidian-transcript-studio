import { beforeEach, expect, it, vi } from 'vitest';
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
    change: (value: boolean | string) => void = () => {};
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
    onChange(callback: (value: boolean | string) => void): this {
      this.change = callback;
      return this;
    }
  }
  const modals: Element[] = [];
  const toggles: Control[] = [];
  const dropdowns: {
    settingEl: Element;
    nameEl: Element;
    descEl: Element;
    control: Control;
  }[] = [];
  return {
    Element,
    Control,
    modals,
    toggles,
    dropdowns,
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
    saveData = vi.fn(async () => {});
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
    controlEl: InstanceType<typeof host.Element>;
    nameEl: InstanceType<typeof host.Element>;
    descEl: InstanceType<typeof host.Element>;
    constructor(parent: InstanceType<typeof host.Element>) {
      this.settingEl = parent.createDiv({ cls: 'setting-item' });
      const info = this.settingEl.createDiv({ cls: 'setting-item-info' });
      this.nameEl = info.createDiv({ cls: 'setting-item-name' });
      this.descEl = info.createDiv({ cls: 'setting-item-description' });
      this.controlEl = this.settingEl.createDiv({ cls: 'setting-item-control' });
    }
    setName(name: string): this {
      this.nameEl.setText(name);
      return this;
    }
    setDesc(description: string): this {
      this.descEl.setText(description);
      return this;
    }
    addToggle(callback: (control: InstanceType<typeof host.Control>) => void): this {
      callback(new host.Control());
      return this;
    }
    addDropdown(callback: (control: InstanceType<typeof host.Control>) => void): this {
      const control = new host.Control();
      host.dropdowns.push({ ...this, control });
      callback(control);
      return this;
    }
    addText = this.addToggle;
    addSlider = this.addToggle;
    addButton = this.addToggle;
    addExtraButton = this.addToggle;
    addColorPicker = this.addToggle;
  },
}));
import TranscriptStudioPlugin from '../src/main';

beforeEach(() => {
  host.modals.length = 0;
  host.toggles.length = 0;
  host.dropdowns.length = 0;
  host.views.clear();
});

async function openSettings() {
  const app = {
    workspace: {
      on: vi.fn(),
      onLayoutReady: vi.fn(),
      requestSaveLayout: vi.fn(),
      getLeavesOfType: () => [],
    },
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
  return host.modals[0];
}

it('replaces all settings sections and footer instead of accumulating them when scope changes', async () => {
  const root = await openSettings();
  const toggle = host.toggles[0];
  expect(root).toBeDefined();
  const count = root?.count('ts-display-card');
  expect(count).toBe(7);
  for (const local of [true, false, true, false, true, false]) {
    toggle?.change(local);
    expect(root?.count('ts-display-card')).toBe(count);
    expect(root?.count('ts-display-footer')).toBe(1);
    expect(root?.count('ts-display-scope-toggle')).toBe(1);
  }
  expect(host.toggles).toHaveLength(1);
});

it('keeps the width description below its name through mode and scope changes', async () => {
  await openSettings();
  for (const local of [false, true]) {
    host.toggles[0]?.change(local);
    for (const mode of ['custom', 'full', 'obsidian']) {
      const current = () =>
        host.dropdowns.filter((row) => row.nameEl.textContent === 'Transcript width').at(-1);
      const dropdown = current();
      expect(dropdown).toBeDefined();
      dropdown?.control.change(mode);
      const row = current();
      expect(row?.descEl.textContent).toBe(
        'Control the maximum width of transcript content.' +
          (local ? ' Overridden for this view' : ''),
      );
      expect(row?.settingEl.children).toHaveLength(2);
      expect(row?.settingEl.children[0]?.classes.has('setting-item-info')).toBe(true);
      expect(row?.settingEl.children[0]?.children).toEqual([row?.nameEl, row?.descEl]);
    }
  }
});
