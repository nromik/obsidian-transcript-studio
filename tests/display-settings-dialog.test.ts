import { beforeEach, expect, it, vi } from 'vitest';
import type { App, WorkspaceLeaf, View, PluginSettingTab } from 'obsidian';

const host = vi.hoisted(() => {
  class Element {
    parentElement: Element | null = null;
    children: Element[] = [];
    classes = new Set<string>();
    textContent = '';
    scrollTop = 0;
    style = { setProperty: () => {} };
    createEl(_tag: string, options?: { text?: string; cls?: string }): Element {
      const child = new Element();
      child.textContent = options?.text ?? '';
      for (const cls of options?.cls?.split(' ') ?? []) child.classes.add(cls);
      this.append(child);
      return child;
    }
    append(child: Element): void {
      if (child.parentElement)
        child.parentElement.children = child.parentElement.children.filter(
          (item) => item !== child,
        );
      child.parentElement = this;
      this.children.push(child);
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
    change: (value: boolean | string | number) => void = () => {};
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
    onChange(callback: (value: boolean | string | number) => void): this {
      this.change = callback;
      return this;
    }
  }
  const sliders: { control: Control; description: Element }[] = [];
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
    sliders,
    toggles,
    dropdowns,
    settingTabs: [] as PluginSettingTab[],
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
  requireApiVersion: () => host.settingTabs.some((tab) => 'update' in tab),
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
    addSettingTab(tab: PluginSettingTab): void {
      host.settingTabs.push(tab);
    }
  },
  ItemView: class {},
  PluginSettingTab: class {
    containerEl = new host.Element();
  },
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
    setHeading(): this {
      return this;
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
    addText = (callback: Parameters<this['addToggle']>[0]): this => this.addToggle(callback);
    addSlider(callback: Parameters<this['addToggle']>[0]): this {
      const control = new host.Control();
      host.sliders.push({ control, description: this.descEl });
      callback(control);
      return this;
    }
    addButton = (callback: Parameters<this['addToggle']>[0]): this => this.addToggle(callback);
    addExtraButton = (callback: Parameters<this['addToggle']>[0]): this => this.addToggle(callback);
    addColorPicker = (callback: Parameters<this['addToggle']>[0]): this => this.addToggle(callback);
  },
}));
import TranscriptStudioPlugin from '../src/main';

beforeEach(() => {
  host.modals.length = 0;
  host.sliders.length = 0;
  host.toggles.length = 0;
  host.dropdowns.length = 0;
  host.views.clear();
  host.settingTabs.length = 0;
});

async function loadPlugin() {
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
  return { plugin, app };
}

async function openSettings() {
  const { app } = await loadPlugin();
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

it('indexes real settings and preserves working controls on hosts without the declarative API', async () => {
  const { plugin } = await loadPlugin();
  const tab = host.settingTabs[0];
  if (!tab) throw new Error('Settings tab not registered');
  const definitions = tab.getSettingDefinitions();
  const names = definitions.flatMap((item) => ('name' in item ? [item.name] : []));
  expect(names).toContain('Interface language');
  expect(names).toContain('Default view when opening a note');
  expect('update' in tab).toBe(false);
  tab.display();
  const field = host.dropdowns.find(
    (item) => item.nameEl.textContent === 'Default view when opening a note',
  );
  if (!field) throw new Error('Legacy default-view control not rendered');
  field.control.change('markdown');
  await vi.waitFor(() => expect(vi.spyOn(plugin, 'saveData')).toHaveBeenCalled());
  expect(plugin.preferences.defaultView).toBe('markdown');
});

it('renders a searchable setting independently through its definition with normal persistence', async () => {
  const { plugin } = await loadPlugin();
  const tab = host.settingTabs[0];
  const definition = tab
    ?.getSettingDefinitions()
    .find((item) => 'name' in item && item.name === 'Default view when opening a note');
  if (!definition || !('render' in definition) || !definition.render)
    throw new Error('Searchable default-view renderer missing');
  const { Setting } = await import('obsidian');
  const row = new Setting(new host.Element() as unknown as HTMLElement).setName(definition.name);
  Reflect.apply(definition.render, tab, [row]);
  host.dropdowns[0]?.control.change('markdown');
  await vi.waitFor(() => expect(vi.spyOn(plugin, 'saveData')).toHaveBeenCalled());
  expect(plugin.preferences.defaultView).toBe('markdown');
});

it('lets modern hosts refresh definitions without duplicating legacy setting rows', async () => {
  await loadPlugin();
  const tab = host.settingTabs[0];
  if (!tab) throw new Error('Settings tab not registered');
  const update = vi.fn();
  Object.assign(tab, { update });
  tab.display();
  expect(update).toHaveBeenCalledOnce();
  expect(host.dropdowns).toHaveLength(0);
  expect(tab.containerEl.children).toHaveLength(0);
});

it('keeps the scope description as a full-width sibling of the label and toggle', async () => {
  const root = await openSettings();
  const scope = root?.children.find((element) => element.classes.has('ts-display-scope-toggle'));
  if (!scope) throw new Error('Scope setting missing');
  const description = scope.children.find((element) =>
    element.classes.has('setting-item-description'),
  );
  expect(description?.textContent).not.toBe('');
  expect(description?.parentElement).toBe(scope);
  expect(scope.count('setting-item-description')).toBe(1);
});

it('keeps the video height visible when the slider changes without dynamic tooltips', async () => {
  await openSettings();
  const slider = host.sliders[0];
  if (!slider) throw new Error('Video height slider missing');
  expect(slider.description.textContent).toMatch(/\d+ px \(200–900\)/);
  slider.control.change(650);
  expect(slider.description.textContent).toBe('This view only · 650 px (200–900).');
});
