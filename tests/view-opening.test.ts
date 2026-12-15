import { beforeEach, expect, it, vi } from 'vitest';
import type { Menu, TAbstractFile, View, WorkspaceLeaf } from 'obsidian';
import type { ChapterDialogSettings } from '../src/chapters/dialog-settings';

const host = vi.hoisted(() => {
  let data: unknown = null;
  return {
    exportOpen: vi.fn(),
    editorArguments: [] as unknown[][],
    desktop: true,
    layoutReady: null as (() => void) | null,
    views: new Map<string, (leaf: WorkspaceLeaf) => View>(),
    fileMenu: null as null | ((menu: Menu, file: TAbstractFile) => void),
    commands: [] as { id: string; checkCallback?: (checking: boolean) => boolean }[],
    enabled: true,
    version: 1,
    get data(): unknown {
      return data;
    },
    set data(value: unknown) {
      data = value;
    },
    applied: null as null | ((before: string, after: string) => void),
    editorMatches: true,
    dialogSettings: null as ChapterDialogSettings | null,
    settingsChanged: null as ((settings: ChapterDialogSettings) => Promise<void>) | null,
    saveData: vi.fn<(data: unknown) => Promise<void>>().mockResolvedValue(undefined),
    leaf: {
      view: {},
      getViewState: vi.fn(() => ({ type: 'markdown', state: { mode: 'preview' } })),
      setViewState: vi.fn().mockResolvedValue(undefined),
      loadIfDeferred: vi.fn().mockResolvedValue(undefined),
      detach: vi.fn(),
    },
  };
});
vi.mock('../src/proofreading/inline-editor', () => ({
  InlineSegmentEditor: class {
    constructor(...args: unknown[]) {
      host.editorArguments.push(args);
    }
    updatePlayback(): void {}
  },
}));
vi.mock('../src/export/export-modal', () => ({
  ExportModal: class {
    open = host.exportOpen;
    close(): void {}
  },
}));
vi.mock('../src/chapters/import-modal', () => ({
  chapterEditorsMatch: () => host.editorMatches,
  ChapterImportModal: class {
    preferences: ChapterDialogSettings = {
      nearest: true,
      toleranceMs: 1000,
      sort: false,
      merge: false,
      debug: false,
    };
    onPreferencesChanged: (settings: ChapterDialogSettings) => Promise<void> = async () => {};
    onApplied: (before: string, after: string) => void = () => {};
    open(): void {
      host.applied = this.onApplied;
      host.dialogSettings = this.preferences;
      host.settingsChanged = this.onPreferencesChanged;
    }
  },
}));
vi.mock('obsidian', () => ({
  getLanguage: () => 'en',
  setIcon: vi.fn(),
  setTooltip: vi.fn(),
  App: class {},
  Plugin: class {
    constructor(public app: unknown) {}
    loadData = async () => host.data;
    saveData = host.saveData;
    addCommand(command: { id: string; checkCallback?: (checking: boolean) => boolean }): void {
      host.commands.push(command);
    }
    register(): void {}
    registerView(type: string, factory: (leaf: WorkspaceLeaf) => View): void {
      host.views.set(type, factory);
    }
    registerEvent(): void {}
    addSettingTab(): void {}
  },
  ItemView: class {
    app = { workspace: { requestSaveLayout: vi.fn() } };
    async setState(): Promise<void> {}
  },
  Platform: {
    get isDesktopApp() {
      return host.desktop;
    },
  },
  Component: class {},
  Modal: class {},
  PluginSettingTab: class {},
  Setting: class {},
  Notice: class {},
  TFile: class {},
  MarkdownView: class {},
  MarkdownRenderer: {},
  parseYaml: vi.fn(),
  stringifyYaml: vi.fn(),
}));
import { App, MarkdownView, TFile } from 'obsidian';
import TranscriptStudioPlugin from '../src/main';

beforeEach(() => {
  host.leaf.view = {};
  host.leaf.setViewState.mockResolvedValue(undefined);
  host.commands.length = 0;
  host.editorArguments.length = 0;
  host.views.clear();
  host.layoutReady = null;
  host.desktop = true;
  host.fileMenu = null;
  host.enabled = true;
  host.version = 1;
  host.data = null;
  host.applied = null;
  host.editorMatches = true;
  vi.clearAllMocks();
  host.leaf.loadIfDeferred.mockResolvedValue(undefined);
});
async function open(): Promise<TranscriptStudioPlugin> {
  const file = Object.assign(new TFile(), { path: 'transcript.md', extension: 'md' });
  const app = Object.assign(new App(), {
    workspace: {
      requestSaveLayout: vi.fn(),
      getActiveViewOfType: () => null,
      getActiveFile: () => file,
      getLeavesOfType: () => [],
      detachLeavesOfType: vi.fn(),
      getLeaf: vi.fn(() => host.leaf),
      getMostRecentLeaf: vi.fn(() => host.leaf),
      createLeafBySplit: vi.fn(() => host.leaf),
      on: vi.fn((event: string, callback: (menu: Menu, file: TAbstractFile) => void) => {
        if (event === 'file-menu') host.fileMenu = callback;
      }),
      onLayoutReady: vi.fn((callback: () => void) => {
        host.layoutReady = callback;
      }),
    },
    metadataCache: {
      getFileCache: () => ({
        frontmatter: {
          'transcript-studio': host.enabled,
          'transcript-format-version': host.version,
        },
      }),
      on: vi.fn(),
    },
    vault: { on: vi.fn() },
  });
  const plugin = new TranscriptStudioPlugin(app, {
    id: 'transcript-studio',
    name: 'Transcript Studio',
    author: 'Test',
    version: '0.1.0',
    minAppVersion: '1.8.0',
    description: 'Test',
  });
  await plugin.onload();
  const command = host.commands.find((item) => item.id === 'open-transcript-view');
  expect(command?.checkCallback?.(false)).toBe(true);
  return plugin;
}
it('binds the note in the current leaf and explicitly loads the view', async () => {
  await open();
  await vi.waitFor(() => expect(host.leaf.loadIfDeferred).toHaveBeenCalledOnce());
  expect(host.leaf.setViewState).toHaveBeenCalledWith({
    type: 'transcript-studio',
    active: true,
    state: { file: 'transcript.md' },
  });
  expect(host.leaf.setViewState.mock.invocationCallOrder[0]).toBeLessThan(
    host.leaf.loadIfDeferred.mock.invocationCallOrder[0] ?? 0,
  );
  expect(host.leaf.detach).not.toHaveBeenCalled();
});
it('rechecks activation after deferred loading instead of opening a disabled note', async () => {
  host.leaf.loadIfDeferred.mockImplementationOnce(async () => {
    host.enabled = false;
  });
  await open();
  await vi.waitFor(() =>
    expect(host.leaf.setViewState).toHaveBeenLastCalledWith({
      type: 'markdown',
      state: { file: 'transcript.md' },
    }),
  );
  expect(host.leaf.detach).not.toHaveBeenCalled();
});

it('persists custom profiles together with existing settings and reloads the selected profile', async () => {
  const plugin = await open();
  const options = {
    mode: 'paragraph',
    time: 'none',
    speakers: false,
    milliseconds: false,
    joinSentences: true,
    collapsed: false,
  } as const;
  plugin.profiles = [{ name: 'My profile', options }];
  plugin.defaultProfile = 'My profile';
  plugin.preferences.autoOpen = false;
  await plugin.persistPreferences();
  expect(host.saveData).toHaveBeenCalledWith({
    ...plugin.preferences,
    displaySettings: plugin.displaySettings,
    profiles: plugin.profiles,
    defaultProfile: 'My profile',
    chapterSettings: plugin.chapterSettings,
    annotationMetadata: {
      includeAuthor: false,
      authorName: '',
      includeDate: false,
      dateTime: false,
    },
    annotationFormat: 'obsidian',
    annotationPreviewLayout: 'replace',
  });
  host.data = { ...plugin.preferences, profiles: plugin.profiles, defaultProfile: 'My profile' };
  const reloaded = await open();
  expect(reloaded.defaultProfile).toBe('My profile');
  expect(reloaded.profileOptions('My profile')).toEqual(options);
  expect(reloaded.preferences.autoOpen).toBe(false);
});

it('undoes the last import through a guarded vault transaction and refuses newer edits', async () => {
  const plugin = await open();
  host.commands.find((item) => item.id === 'import-chapters')?.checkCallback?.(false);
  expect(host.applied).not.toBeNull();
  host.applied?.('original', 'applied');
  let content = 'new edit';
  const process = vi.fn(async (_file: TFile, update: (current: string) => string) => {
    content = update(content);
    return content;
  });
  Object.assign(plugin.app.vault, { process });
  const undo = host.commands.find((item) => item.id === 'undo-chapter-import');
  expect(undo?.checkCallback?.(false)).toBe(true);
  await vi.waitFor(() => expect(process).toHaveBeenCalledTimes(1));
  expect(content).toBe('new edit');
  content = 'applied';
  host.editorMatches = false;
  undo?.checkCallback?.(false);
  await vi.waitFor(() => expect(process).toHaveBeenCalledTimes(2));
  expect(content).toBe('applied');
  host.editorMatches = true;
  undo?.checkCallback?.(false);
  await vi.waitFor(() => expect(content).toBe('original'));
  await vi.waitFor(() => expect(undo?.checkCallback?.(true)).toBe(false));
});

it('shares persisted chapter dialog settings between command/direct entry and after plugin reload', async () => {
  const plugin = await open();
  host.commands.find((item) => item.id === 'import-chapters')?.checkCallback?.(false);
  const settings: ChapterDialogSettings = {
    nearest: true,
    toleranceMs: 7000,
    sort: true,
    merge: true,
    debug: true,
  };
  await host.settingsChanged?.(settings);
  expect(host.saveData).toHaveBeenLastCalledWith(
    expect.objectContaining({ chapterSettings: settings }),
  );
  const file = plugin.app.workspace.getActiveFile();
  if (!file) throw new Error('Missing file');
  plugin.openChapterDialog(file);
  expect(host.dialogSettings).toEqual(settings);
  host.data = host.saveData.mock.calls.at(-1)?.[0];
  const reloaded = await open();
  expect(reloaded.chapterSettings).toEqual(settings);
  expect(reloaded.defaultProfile).toBe('Reading');
});

it('opens unsupported versions for diagnostics while disabling chapter and export commands', async () => {
  await open();
  host.version = 2;
  host.leaf.setViewState.mockClear();
  const command = host.commands.find((item) => item.id === 'open-transcript-view');
  await vi.waitFor(() => expect(host.leaf.loadIfDeferred).toHaveBeenCalled());
  // Allow the first open operation to finish before reopening the file.
  await new Promise((resolve) => setTimeout(resolve, 0));
  expect(command?.checkCallback?.(false)).toBe(true);
  await vi.waitFor(() => expect(host.leaf.setViewState).toHaveBeenCalled());
  expect(host.leaf.detach).not.toHaveBeenCalled();
  expect(
    host.commands.find((item) => item.id === 'transcript-chapters')?.checkCallback?.(true),
  ).toBe(false);
  expect(host.commands.find((item) => item.id === 'export-transcript')?.checkCallback?.(true)).toBe(
    false,
  );
});

it('offers export from the native file menu and opens the same dialog as the command', async () => {
  await open();
  const file = Object.assign(new TFile(), { path: 'transcript.md', extension: 'md' });
  const menu = { addItem: vi.fn() };
  const item = {
    setTitle: vi.fn().mockReturnThis(),
    setIcon: vi.fn().mockReturnThis(),
    onClick: vi.fn().mockReturnThis(),
  };
  menu.addItem.mockImplementation((build: (value: typeof item) => void) => build(item));
  host.fileMenu?.(menu as unknown as Menu, file);
  expect(item.setTitle).toHaveBeenCalledWith('Export transcript');
  const click = item.onClick.mock.calls.at(-1)?.[0] as (() => void) | undefined;
  click?.();
  expect(host.exportOpen).toHaveBeenCalledOnce();
  host.commands.find((command) => command.id === 'export-transcript')?.checkCallback?.(false);
  expect(host.exportOpen).toHaveBeenCalledTimes(2);
  host.version = 2;
  menu.addItem.mockClear();
  host.fileMenu?.(menu as unknown as Menu, file);
  expect(menu.addItem).not.toHaveBeenCalled();
  click?.();
  expect(host.exportOpen).toHaveBeenCalledTimes(2);
});

it('keeps video location in each transcript view state and falls back to inline on mobile', async () => {
  const plugin = await open();
  const factory = host.views.get('transcript-studio');
  if (!factory) throw new Error('Transcript view not registered');
  const first = factory(host.leaf as unknown as WorkspaceLeaf);
  const second = factory(host.leaf as unknown as WorkspaceLeaf);
  await first.setState({ videoLocation: 'window' }, { history: false });
  expect(first.getState()).toMatchObject({ videoLocation: 'window' });
  expect(second.getState()).toMatchObject({ videoLocation: 'inline' });
  await first.setState({ videoLocation: 'unsupported' }, { history: false });
  expect(first.getState()).toMatchObject({ videoLocation: 'inline' });
  host.desktop = false;
  await first.setState({ videoLocation: 'window' }, { history: false });
  expect(first.getState()).toMatchObject({ videoLocation: 'inline' });
  expect(host.views.has('transcript-studio-video')).toBe(true);
  plugin.onunload();
  expect(vi.spyOn(plugin.app.workspace, 'detachLeavesOfType')).not.toHaveBeenCalled();
});

it('removes restored unbound video leaves without loading a player or making a new window', async () => {
  const plugin = await open();
  const detach = vi.fn();
  const leaf = { view: {}, detach };
  Object.assign(plugin.app.workspace, {
    getLeavesOfType: (type: string) => (type === 'transcript-studio-video' ? [leaf] : []),
    getActiveFile: () => null,
  });
  host.layoutReady?.();
  expect(detach).toHaveBeenCalledOnce();
});

it('saves inline text edits and provides revision-guarded one-operation undo', async () => {
  const plugin = await open();
  const file = plugin.app.workspace.getActiveFile();
  if (!file) throw new Error('Missing file');
  let source = 'before';
  const process = vi.fn(async (_file: TFile, update: (value: string) => string) => {
    source = update(source);
    return source;
  });
  Object.assign(plugin.app.vault, { read: async () => source, process });
  await plugin.saveTextEdit(file, { before: 'before', after: 'after' }, () => true);
  expect(source).toBe('after');
  const undo = host.commands.find((command) => command.id === 'undo-transcript-text-edit');
  expect(undo?.checkCallback?.(true)).toBe(true);
  source = 'later user edit';
  undo?.checkCallback?.(false);
  await vi.waitFor(() => expect(process).toHaveBeenCalledTimes(1));
  expect(source).toBe('later user edit');
  source = 'after';
  undo?.checkCallback?.(false);
  await vi.waitFor(() => expect(undo?.checkCallback?.(true)).toBe(false));
  expect(source).toBe('before');
});
it('refuses stale inline writes after context changes or plugin unload', async () => {
  const plugin = await open();
  const file = plugin.app.workspace.getActiveFile();
  if (!file) throw new Error('Missing file');
  const process = vi.fn();
  Object.assign(plugin.app.vault, { read: async () => 'original', process });
  await expect(
    plugin.saveTextEdit(file, { before: 'original', after: 'corrected' }, () => false),
  ).rejects.toThrow('context changed');
  expect(process).not.toHaveBeenCalled();
  await expect(
    plugin.saveTextEdit(file, { before: 'stale', after: 'corrected' }, () => true),
  ).rejects.toThrow('Source changed');
  plugin.onunload();
  await expect(
    plugin.saveTextEdit(file, { before: 'original', after: 'corrected' }, () => true),
  ).rejects.toThrow('context changed');
  expect(process).not.toHaveBeenCalled();
});

// Exercise the actual view handlers without starting an Obsidian window or YouTube.
class ToolbarButton {
  instanceOf(type: typeof ToolbarButton): boolean {
    return this instanceof type;
  }
  attributes = new Map<string, string>();
  disabled = false;
  onclick: (() => void) | null = null;
  setAttribute(name: string, value: string): void {
    this.attributes.set(name, value);
  }
  removeAttribute(name: string): void {
    this.attributes.delete(name);
  }
  getAttribute(name: string): string | null {
    return this.attributes.get(name) ?? null;
  }
}
async function toolbarView() {
  const plugin = await open();
  vi.stubGlobal('HTMLButtonElement', ToolbarButton);
  const buttons: ToolbarButton[] = [];
  const view = host.views.get('transcript-studio')?.({} as WorkspaceLeaf) as unknown as {
    toolbar: unknown;
    body: unknown;
    contentEl: unknown;
    mediaHost: unknown;
    viewport: unknown;
    follow: boolean;
    followPausedByScroll: boolean;
    followNotice: { hidden: boolean; offsetHeight?: number } | null;
    setFollow(enabled: boolean): void;
    highlight: boolean;
    pinned: boolean;
    videoLocation: string;
    active: unknown;
    selected: unknown;
    media: unknown;
    mediaId: string | null;
    segmentSources: Map<unknown, number>;
    beginEditing(element: unknown, sourceStart: number): void;
    editing: unknown;
    timedElements: unknown;
    expectedScrollTop: number | null;
    onTranscriptScroll(): void;
    pauseFollow(): void;
    beginManualScroll(): void;
    updateScrollPastEnd(): void;
    readingBounds(): { top: number; bottom: number } | null;
    activeFollowZone(): 'outside' | 'hold' | 'center';
    followBlocked(): boolean;
    syncToolbar(): void;
    updateActive(timeMs: number): void;
    revealActive(element: unknown): void;
  };
  view.toolbar = {
    ownerDocument: { defaultView: globalThis },
    children: { item: (index: number) => buttons[index] ?? null },
    createEl: () => {
      const button = new ToolbarButton();
      buttons.push(button);
      return button;
    },
    style: {},
  };
  view.contentEl = { ownerDocument: { defaultView: globalThis, getSelection: () => null } };
  view.syncToolbar();
  return { view, buttons, plugin };
}
it('keeps Follow, Highlight and Pin independent and exposes ten accessible controls', async () => {
  const { view, buttons } = await toolbarView();
  try {
    expect(buttons).toHaveLength(10);
    expect(buttons.map((button) => button.getAttribute('aria-label'))).toEqual([
      'Play video',
      'Stop following video',
      'Stop highlighting active block',
      'Unpin video',
      'Open video in separate window',
      'Show speakers',
      'Show timestamps',
      'Collapse all sections',
      'Annotations',
      'Edit current block (F2 on a focused block)',
    ]);
    expect(buttons[9]?.disabled).toBe(true);
    buttons[1]?.onclick?.();
    expect(view.follow).toBe(false);
    expect(view.highlight).toBe(true);
    buttons[2]?.onclick?.();
    expect(view.highlight).toBe(false);
    buttons[3]?.onclick?.();
    expect(view.pinned).toBe(false);
    expect(view.follow).toBe(false);
    view.videoLocation = 'window';
    view.syncToolbar();
    expect(buttons[3]?.disabled).toBe(true);
    expect(buttons[4]?.getAttribute('aria-label')).toBe('Restore embedded video');
    expect(buttons[9]?.getAttribute('aria-pressed')).toBeNull();
  } finally {
    vi.unstubAllGlobals();
  }
});
it('tracks active playback with highlighting off, suspends scrolling during edits and resumes Follow explicitly', async () => {
  const { view, buttons } = await toolbarView();
  try {
    const element = {
      removeClass: vi.fn(),
      removeAttribute: vi.fn(),
      toggleClass: vi.fn(),
      setAttribute: vi.fn(),
    };
    view.revealActive = vi.fn();
    view.highlight = false;
    view.editing = { editor: { updatePlayback: vi.fn() } };
    view.timedElements = [{ startMs: 1000, endMs: 2000, element }];
    view.updateActive(1500);
    expect(view.active).toBe(element);
    expect(element.toggleClass).toHaveBeenCalledWith('is-active', false);
    expect(vi.spyOn(view, 'revealActive')).not.toHaveBeenCalled();
    expect(view.follow).toBe(true);
    buttons[1]?.onclick?.();
    view.editing = null;
    buttons[1]?.onclick?.();
    expect(vi.spyOn(view, 'revealActive')).toHaveBeenCalledWith(element);
    expect(view.highlight).toBe(false);
    buttons[2]?.onclick?.();
    expect(element.toggleClass).toHaveBeenLastCalledWith('is-active', true);
    view.updateActive(3000);
    expect(view.active).toBeNull();
    expect(buttons[9]?.disabled).toBe(true);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('ignores programmatic scroll and suspends Follow for manual scroll without changing Highlight', async () => {
  const { view } = await toolbarView();
  try {
    view.viewport = { scrollTop: 200, offsetTop: 0 };
    view.expectedScrollTop = 200;
    view.onTranscriptScroll();
    expect(view.follow).toBe(true);
    view.viewport = { scrollTop: 300, offsetTop: 0 };
    view.activeFollowZone = () => 'outside';
    view.beginManualScroll();
    view.onTranscriptScroll();
    expect(view.follow).toBe(true);
    expect(view.followPausedByScroll).toBe(true);
    expect(view.highlight).toBe(true);
    view.follow = true;
    view.editing = { editor: { updatePlayback: vi.fn() } };
    view.pauseFollow();
    expect(view.follow).toBe(true);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('edits the currently playing segment after playback advances beyond the clicked segment', async () => {
  const { view, buttons } = await toolbarView();
  try {
    const segment = () => ({
      removeClass: vi.fn(),
      removeAttribute: vi.fn(),
      toggleClass: vi.fn(),
      setAttribute: vi.fn(),
    });
    const first = segment();
    const next = segment();
    view.follow = false;
    view.timedElements = [
      { startMs: 0, endMs: 1000, element: first },
      { startMs: 1000, endMs: 2000, element: next },
    ];
    view.segmentSources.set(first, 10);
    view.segmentSources.set(next, 50);
    view.updateActive(100);
    view.selected = first;
    view.beginEditing = vi.fn();
    view.updateActive(1200);
    buttons[9]?.onclick?.();
    expect(vi.spyOn(view, 'beginEditing')).toHaveBeenCalledWith(next, 50);
    // An explicit new selection still takes priority until playback advances again.
    view.selected = first;
    buttons[9]?.onclick?.();
    expect(vi.spyOn(view, 'beginEditing')).toHaveBeenLastCalledWith(first, 10);
  } finally {
    vi.unstubAllGlobals();
  }
});
it('keeps Play/Pause available for pinned, unpinned and detached video', async () => {
  const { view, buttons } = await toolbarView();
  try {
    const media = {
      playing: true,
      togglePlayback: vi.fn(() => {
        media.playing = !media.playing;
      }),
    };
    view.media = media;
    view.mediaId = 'M7lc1UVf-VE';
    for (const location of ['inline', 'window']) {
      view.videoLocation = location;
      for (const pinned of [true, false]) {
        view.pinned = pinned;
        view.syncToolbar();
        expect(buttons[0]?.disabled).toBe(false);
        expect(buttons[0]?.getAttribute('aria-label')).toBe('Pause video');
        buttons[0]?.onclick?.();
        expect(buttons[0]?.getAttribute('data-icon')).toBe('play');
        buttons[0]?.onclick?.();
        expect(media.playing).toBe(true);
      }
    }
    expect(media.togglePlayback).toHaveBeenCalledTimes(8);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('never measures or repositions the toolbar during scrolling or video layout changes', async () => {
  const { view, buttons } = await toolbarView();
  try {
    const style = { top: '', maxHeight: '' };
    Object.assign(view.toolbar as object, { style });
    const measure = vi.fn(() => {
      throw new Error('Toolbar must not depend on content geometry');
    });
    view.contentEl = { getBoundingClientRect: measure };
    view.body = { getBoundingClientRect: measure, toggleClass: vi.fn() };
    view.viewport = {
      scrollTop: 200,
      clientHeight: 600,
      style: { getPropertyValue: () => '', setProperty: vi.fn() },
      getBoundingClientRect: measure,
    };
    view.mediaHost = { hidden: false, toggleClass: vi.fn(), getBoundingClientRect: measure };
    view.onTranscriptScroll();
    buttons[3]?.onclick?.();
    view.mediaHost = { hidden: true, toggleClass: vi.fn(), getBoundingClientRect: measure };
    view.syncToolbar();
    buttons[7]?.onclick?.();
    expect(style).toEqual({ top: '', maxHeight: '' });
    expect(measure).not.toHaveBeenCalled();
  } finally {
    vi.unstubAllGlobals();
  }
});

it('toggles timestamp visibility from the side toolbar without changing playback', async () => {
  const { view, buttons } = await toolbarView();
  try {
    const follow = view.follow;
    const media = view.media;
    expect(buttons[6]?.getAttribute('aria-label')).toBe('Show timestamps');
    buttons[6]?.onclick?.();
    expect(buttons[6]?.getAttribute('aria-label')).toBe('Hide timestamps');
    expect(buttons[6]?.getAttribute('aria-pressed')).toBe('true');
    buttons[6]?.onclick?.();
    expect(buttons[6]?.getAttribute('aria-label')).toBe('Show timestamps');
    expect(view.follow).toBe(follow);
    expect(view.media).toBe(media);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('toggles all sections from the toolbar and clears individual fold choices', async () => {
  const { view, buttons } = await toolbarView();
  const folds = view as unknown as {
    folded: Set<string>;
    initializedFolds: boolean;
    overrideEnabled: boolean;
    overrides: Record<string, unknown>;
  };
  try {
    folds.overrideEnabled = true;
    folds.folded.add('individual-section');
    folds.initializedFolds = true;
    const follow = view.follow;
    buttons[7]?.onclick?.();
    expect(folds.overrides.collapsed).toBe(true);
    expect(folds.folded.size).toBe(0);
    expect(folds.initializedFolds).toBe(false);
    expect(buttons[7]?.getAttribute('aria-label')).toBe('Expand all sections');
    expect(buttons[7]?.getAttribute('aria-pressed')).toBe('true');
    buttons[7]?.onclick?.();
    expect(folds.overrides.collapsed).toBe(false);
    expect(buttons[7]?.getAttribute('aria-label')).toBe('Collapse all sections');
    expect(view.follow).toBe(follow);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('saves the native buffer before replacing its leaf and restores native mode on return', async () => {
  const plugin = await open();
  await vi.waitFor(() => expect(host.leaf.loadIfDeferred).toHaveBeenCalled());
  const file = plugin.app.workspace.getActiveFile();
  if (!file) throw new Error('Missing file');
  const save = vi.fn().mockResolvedValue(undefined);
  host.leaf.view = Object.assign(new MarkdownView(host.leaf as unknown as WorkspaceLeaf), {
    file,
    save,
  });
  host.leaf.setViewState.mockClear();
  host.commands.find((command) => command.id === 'open-transcript-view')?.checkCallback?.(false);
  await vi.waitFor(() => expect(host.leaf.setViewState).toHaveBeenCalledOnce());
  expect(save.mock.invocationCallOrder[0]).toBeLessThan(
    host.leaf.setViewState.mock.invocationCallOrder[0] ?? 0,
  );
  expect(vi.spyOn(plugin.app.workspace, 'createLeafBySplit')).not.toHaveBeenCalled();
  expect(vi.spyOn(plugin.app.workspace, 'getLeaf')).not.toHaveBeenCalled();
  await plugin.openMarkdown(file, host.leaf as unknown as WorkspaceLeaf);
  expect(host.leaf.setViewState).toHaveBeenLastCalledWith(
    expect.objectContaining({ type: 'markdown', state: { mode: 'preview', file: file.path } }),
  );
});

it('keeps a failed native save intact and never replaces or detaches that leaf', async () => {
  const plugin = await open();
  await vi.waitFor(() => expect(host.leaf.loadIfDeferred).toHaveBeenCalled());
  const file = plugin.app.workspace.getActiveFile();
  host.leaf.view = Object.assign(new MarkdownView(host.leaf as unknown as WorkspaceLeaf), {
    file,
    save: vi.fn().mockRejectedValue(new Error('disk full')),
  });
  host.leaf.setViewState.mockClear();
  host.commands.find((command) => command.id === 'open-transcript-view')?.checkCallback?.(false);
  await new Promise((resolve) => setTimeout(resolve, 0));
  expect(host.leaf.setViewState).not.toHaveBeenCalled();
  expect(host.leaf.detach).not.toHaveBeenCalled();
});

it('blocks same-leaf switching while an inline editor is open and permits an explicit side view', async () => {
  const plugin = await open();
  await vi.waitFor(() => expect(host.leaf.loadIfDeferred).toHaveBeenCalled());
  const view = host.views.get('transcript-studio')?.(host.leaf as unknown as WorkspaceLeaf);
  if (!view) throw new Error('Missing view');
  const file = plugin.app.workspace.getActiveFile();
  if (!file) throw new Error('Missing file');
  const focus = vi.fn();
  Object.assign(view, { file, editing: { editor: { focus } } });
  host.leaf.view = view;
  host.leaf.setViewState.mockClear();
  await plugin.openMarkdown(file, host.leaf as unknown as WorkspaceLeaf);
  expect(focus).toHaveBeenCalledOnce();
  expect(host.leaf.setViewState).not.toHaveBeenCalled();
  await plugin.openMarkdown(file, host.leaf as unknown as WorkspaceLeaf, true);
  expect(vi.spyOn(plugin.app.workspace, 'createLeafBySplit')).toHaveBeenCalledWith(
    host.leaf,
    'vertical',
    true,
  );
  expect(host.leaf.setViewState).toHaveBeenCalledWith(
    expect.objectContaining({ type: 'markdown' }),
  );
});

it('serializes requests in a leaf and abandons replacement if navigation occurs during save', async () => {
  const plugin = await open();
  await vi.waitFor(() => expect(host.leaf.loadIfDeferred).toHaveBeenCalled());
  const file = plugin.app.workspace.getActiveFile();
  let finish: (() => void) | undefined;
  const save = vi.fn(
    () =>
      new Promise<void>((resolve) => {
        finish = resolve;
      }),
  );
  host.leaf.view = Object.assign(new MarkdownView(host.leaf as unknown as WorkspaceLeaf), {
    file,
    save,
  });
  host.leaf.setViewState.mockClear();
  const command = host.commands.find((item) => item.id === 'open-transcript-view');
  command?.checkCallback?.(false);
  command?.checkCallback?.(false);
  expect(save).toHaveBeenCalledOnce();
  host.leaf.view = {};
  finish?.();
  await new Promise((resolve) => setTimeout(resolve, 0));
  expect(host.leaf.setViewState).not.toHaveBeenCalled();
});

it('keeps Export before Display settings in Studio without the unavailable Import action', async () => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe(): void {}
      disconnect(): void {}
    },
  );
  try {
    await open();
    const view = host.views.get('transcript-studio')?.({} as WorkspaceLeaf) as unknown as {
      onOpen(): Promise<void>;
      contentEl: unknown;
      register: unknown;
      addAction: unknown;
      displayButton: unknown;
    };
    const buttons: {
      icon: string;
      label: string;
      element: { classList: { toggle: ReturnType<typeof vi.fn> } };
    }[] = [];
    const headerComplete = new Error('Header captured');
    Object.assign(view, {
      register: vi.fn(),
      contentEl: {
        clientWidth: 600,
        addClass: () => {
          throw headerComplete;
        },
      },
      addAction: (icon: string, label: string) => {
        const element = {
          setAttribute: vi.fn(),
          addEventListener: vi.fn(),
          classList: { add: vi.fn(), toggle: vi.fn() },
        };
        buttons.unshift({ icon, label, element });
        return element;
      },
    });
    await expect(view.onOpen()).rejects.toBe(headerComplete);
    expect(buttons.map((button) => button.icon)).toEqual([
      'list-tree',
      'columns-2',
      'file-text',
      'download',
      'ellipsis',
      'sliders-horizontal',
    ]);
    expect(buttons.some((button) => button.label === 'Import')).toBe(false);
    expect(view.displayButton).toBe(buttons[5]?.element);
    expect(
      buttons.map(
        (button): unknown =>
          button.element.classList.toggle.mock.calls.find(
            ([name]: unknown[]) => name === 'is-group-start',
          )?.[1],
      ),
    ).toEqual([false, true, false, true, false, true]);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('offers a one-click pair, Chapters and Export in Markdown without duplicating header actions', async () => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe(): void {}
      disconnect(): void {}
    },
  );
  const plugin = await open();
  await vi.waitFor(() => expect(host.leaf.loadIfDeferred).toHaveBeenCalled());
  const file = plugin.app.workspace.getActiveFile();
  if (!file) throw new Error('Missing file');
  const buttons: {
    label: string;
    click: () => void;
    element: {
      hidden: boolean;
      setAttribute: ReturnType<typeof vi.fn>;
      remove: ReturnType<typeof vi.fn>;
      classList: { toggle: ReturnType<typeof vi.fn> };
    };
  }[] = [];
  const view = Object.assign(new MarkdownView(host.leaf as unknown as WorkspaceLeaf), {
    file,
    leaf: host.leaf,
    register: vi.fn(),
    save: vi.fn().mockResolvedValue(undefined),
    addAction: vi.fn((_icon: string, label: string, click: () => void) => {
      const element = {
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        hidden: false,
        setAttribute: vi.fn(),
        remove: vi.fn(),
        classList: { add: vi.fn(), toggle: vi.fn() },
      };
      buttons.unshift({ label, click, element });
      return element;
    }),
  });
  host.leaf.view = view;
  Object.assign(plugin.app.workspace, {
    getActiveViewOfType: (type: unknown) => (type === MarkdownView ? view : null),
  });
  plugin.preferences.autoOpen = false;
  host.layoutReady?.();
  host.layoutReady?.();
  expect(buttons.map((button) => button.label)).toEqual([
    'Chapters',
    'Open Markdown and Transcript Studio',
    'Open in Transcript Studio',
    'Export transcript',
    'More transcript actions',
  ]);
  for (const button of buttons)
    expect(button.element.setAttribute).toHaveBeenCalledWith('aria-label', button.label);
  expect(
    buttons.map(
      (button): unknown =>
        button.element.classList.toggle.mock.calls.find(
          ([name]: unknown[]) => name === 'is-group-start',
        )?.[1],
    ),
  ).toEqual([false, true, false, true, false]);
  const chapters = vi.spyOn(plugin, 'openChapterDialog').mockImplementation(() => {});
  const exports = vi.spyOn(plugin, 'openExportDialog').mockImplementation(() => {});
  const imports = vi.spyOn(plugin, 'openImportDialog').mockImplementation(() => {});
  buttons.find((button) => button.label === 'Chapters')?.click();
  expect(buttons.some((button) => button.label === 'Import')).toBe(false);
  buttons.find((button) => button.label === 'Export transcript')?.click();
  expect(chapters).toHaveBeenCalledWith(file);
  expect(chapters).toHaveBeenCalledOnce();
  expect(imports).not.toHaveBeenCalled();
  expect(exports).toHaveBeenCalledWith(file);
  buttons.find((button) => button.label === 'Open Markdown and Transcript Studio')?.click();
  await vi.waitFor(() =>
    expect(vi.spyOn(plugin.app.workspace, 'createLeafBySplit')).toHaveBeenCalledWith(
      host.leaf,
      'vertical',
      false,
    ),
  );
  expect(host.leaf.view).toBe(view);
  host.enabled = false;
  host.layoutReady?.();
  expect(buttons.every((button) => button.element.hidden)).toBe(true);
  vi.unstubAllGlobals();
});

it('keeps quick display controls local and preserves them across global setting changes', async () => {
  const { view, buttons, plugin } = await toolbarView();
  try {
    const global = { ...plugin.displaySettings };
    const sibling = host.views.get('transcript-studio')?.(host.leaf as unknown as WorkspaceLeaf);
    buttons[6]?.onclick?.();
    buttons[7]?.onclick?.();
    expect(plugin.displaySettings).toEqual(global);
    expect(host.saveData).not.toHaveBeenCalled();
    expect(sibling?.getState()).toMatchObject({ overrideEnabled: false, displayOverrides: {} });
    expect((view as unknown as { getState(): unknown }).getState()).toMatchObject({
      overrideEnabled: true,
      displayOverrides: { showTimestamps: true, collapsed: true },
    });
    plugin.displaySettings = { ...global, showTimestamps: false, collapsed: false };
    (view as unknown as { applyDisplaySettings(): void }).applyDisplaySettings();
    expect(buttons[6]?.getAttribute('aria-pressed')).toBe('true');
    expect(buttons[7]?.getAttribute('aria-pressed')).toBe('true');
    expect(buttons.map((button) => button.getAttribute('data-group-start'))).toEqual([
      'false',
      'false',
      'false',
      'true',
      'false',
      'true',
      'false',
      'false',
      'false',
      'true',
    ]);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('stores video sizing/visibility per view, clamps restored height and resizes without recreating media', async () => {
  const plugin = await open();
  const factory = host.views.get('transcript-studio');
  if (!factory) throw new Error('Missing view');
  const first = factory(host.leaf as unknown as WorkspaceLeaf);
  const second = factory(host.leaf as unknown as WorkspaceLeaf);
  const setProperty = vi.fn();
  const media = { hide: vi.fn() };
  Object.assign(first, { mediaHost: { style: { setProperty } }, media });
  await first.setState({ videoHeight: 640, videoHidden: false }, { history: false });
  expect(setProperty).toHaveBeenLastCalledWith('--ts-video-height', '640px');
  expect(media.hide).not.toHaveBeenCalled();
  expect(second.getState()).toMatchObject({ videoHeight: 360, videoHidden: false });
  await first.setState({ videoHeight: 10000, videoHidden: true }, { history: false });
  expect(first.getState()).toMatchObject({ videoHeight: 900, videoHidden: true });
  expect(media.hide).toHaveBeenCalledOnce();
  await second.setState({ videoHeight: -100 }, { history: false });
  expect(second.getState()).toMatchObject({ videoHeight: 200 });
  expect(host.saveData).not.toHaveBeenCalled();
  expect(plugin.displaySettings).not.toHaveProperty('videoHeight');
});

it('toggles speakers before Edit without changing playback or global settings', async () => {
  const { view, buttons, plugin } = await toolbarView();
  try {
    const global = { ...plugin.displaySettings };
    const media = view.media;
    const follow = view.follow;
    expect(buttons[5]?.getAttribute('data-icon')).toBe('users');
    expect(buttons[5]?.getAttribute('aria-pressed')).toBe('false');
    buttons[5]?.onclick?.();
    expect(buttons[5]?.getAttribute('aria-label')).toBe('Hide speakers');
    expect(buttons[5]?.getAttribute('aria-pressed')).toBe('true');
    buttons[5]?.onclick?.();
    expect(buttons[5]?.getAttribute('aria-label')).toBe('Show speakers');
    expect(plugin.displaySettings).toEqual(global);
    expect(view.media).toBe(media);
    expect(view.follow).toBe(follow);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('persists and resets individual colors while refreshing labels without rerendering transcript or media', async () => {
  const plugin = await open();
  const view = host.views.get('transcript-studio')?.({} as WorkspaceLeaf) as unknown as {
    body: unknown;
    refresh: () => void;
  };
  const style = { setProperty: vi.fn() };
  view.body = { querySelectorAll: () => [{ style, getAttribute: () => 'Alice' }] };
  view.refresh = vi.fn();
  vi.spyOn(plugin.app.workspace, 'getLeavesOfType').mockReturnValue([
    { view } as unknown as WorkspaceLeaf,
  ]);
  await plugin.setSpeakerColor('Alice', '#abcdef');
  expect(style.setProperty).toHaveBeenLastCalledWith('--ts-speaker-color', '#abcdef');
  expect(vi.spyOn(view, 'refresh')).not.toHaveBeenCalled();
  expect(host.saveData.mock.lastCall?.[0]).toMatchObject({
    displaySettings: { speakerColors: { Alice: '#abcdef' } },
  });
  await plugin.setSpeakerColor('Alice', null);
  expect(plugin.displaySettings.speakerColors).toEqual({});
  expect(style.setProperty).toHaveBeenLastCalledWith(
    '--ts-speaker-color',
    expect.stringContaining('var('),
  );
  await expect(plugin.setSpeakerColor('Alice', 'invalid')).rejects.toThrow();
});

it('recovers the last canceled edit only for the same file, revision and edit target', async () => {
  await open();
  const view = host.views.get('transcript-studio')?.(
    host.leaf as unknown as WorkspaceLeaf,
  ) as unknown as {
    contentEl: { empty(): void };
    onClose(): Promise<void>;
    cancelEditing(file: TFile, source: string, key: string, original: string, text?: string): void;
    canceledEditRecovery(file: TFile, source: string, key: string): { text: string } | undefined;
  };
  const file = Object.assign(new TFile(), { path: 'transcript.md' });
  view.cancelEditing(file, 'source revision', 'segment:0', 'Original', 'Accidental cancel');
  expect(view.canceledEditRecovery(file, 'source revision', 'segment:0')?.text).toBe(
    'Accidental cancel',
  );
  expect(view.canceledEditRecovery(file, 'changed source', 'segment:0')).toBeUndefined();
  expect(view.canceledEditRecovery(file, 'source revision', 'chapter:0')).toBeUndefined();
  expect(view.canceledEditRecovery(new TFile(), 'source revision', 'segment:0')).toBeUndefined();
  view.cancelEditing(file, 'source revision', 'segment:0', 'Original', 'Original');
  const recovery = view.canceledEditRecovery(file, 'source revision', 'segment:0');
  expect(recovery?.text).toBe('Accidental cancel');
  view.cancelEditing(file, 'source revision', 'segment:0', 'Original');
  expect(view.canceledEditRecovery(file, 'source revision', 'segment:0')).toBeUndefined();
  expect(host.saveData).not.toHaveBeenCalled();
  view.cancelEditing(file, 'source revision', 'segment:0', 'Original', 'Another correction');
  view.contentEl = { empty: vi.fn() };
  await view.onClose();
  expect(view.canceledEditRecovery(file, 'source revision', 'segment:0')).toBeUndefined();
});

it('keeps one canceled edit and treats Escape as an explicit discard', async () => {
  await open();
  const view = host.views.get('transcript-studio')?.(
    host.leaf as unknown as WorkspaceLeaf,
  ) as unknown as {
    cancelEditing(file: TFile, source: string, key: string, original: string, text?: string): void;
    canceledEditRecovery(file: TFile, source: string, key: string): { text: string } | undefined;
  };
  const file = new TFile();
  view.cancelEditing(file, 'source', 'segment:0', 'Original', 'First');
  view.cancelEditing(file, 'source', 'speaker:15', 'Alice', 'Bob');
  expect(view.canceledEditRecovery(file, 'source', 'segment:0')).toBeUndefined();
  expect(view.canceledEditRecovery(file, 'source', 'speaker:15')?.text).toBe('Bob');
  view.cancelEditing(file, 'source', 'segment:0', 'Original');
  expect(view.canceledEditRecovery(file, 'source', 'speaker:15')?.text).toBe('Bob');
  view.cancelEditing(file, 'source', 'speaker:15', 'Alice');
  expect(view.canceledEditRecovery(file, 'source', 'speaker:15')).toBeUndefined();
});

it('does not offer a chapter draft for ambiguous chapter times', async () => {
  await open();
  const view = host.views.get('transcript-studio')?.(
    host.leaf as unknown as WorkspaceLeaf,
  ) as unknown as {
    file: TFile;
    source: string;
    editing: unknown;
    addChild(editor: unknown): unknown;
    cancelEditing(file: TFile, source: string, key: string, original: string, text?: string): void;
    beginChapterEditing(details: HTMLDetailsElement, startMs: number, title: string): void;
  };
  const file = new TFile();
  view.file = file;
  view.addChild = (editor) => editor;
  const element = { querySelector: () => null };
  const details = {
    open: false,
    createDiv: () => element,
    querySelector: () => null,
  } as unknown as HTMLDetailsElement;
  view.source = '## 00:01 First\n## 00:01 Second\n';
  view.cancelEditing(file, view.source, 'chapter:1000', 'First', 'Canceled first title');
  view.beginChapterEditing(details, 1000, 'Second');
  expect(host.editorArguments.at(-1)?.[6]).toBeUndefined();
  view.editing = null;
  view.source = '## 00:01 First\n';
  view.cancelEditing(file, view.source, 'chapter:1000', 'First', 'Canceled first title');
  view.beginChapterEditing(details, 1000, 'First');
  expect(host.editorArguments.at(-1)?.[6]).toMatchObject({ text: 'Canceled first title' });
});

it('offers resume only after manual interruption and resumes without changing playback or highlighting', async () => {
  const { view, buttons, plugin } = await toolbarView();
  try {
    const media = { playing: true, togglePlayback: vi.fn() };
    const active = {};
    view.media = media;
    view.mediaId = 'M7lc1UVf-VE';
    view.active = active;
    view.followNotice = { hidden: true };
    view.revealActive = vi.fn();
    view.pauseFollow();
    expect(view.follow).toBe(true);
    expect(view.followPausedByScroll).toBe(true);
    expect(view.followNotice.hidden).toBe(false);
    expect(buttons[1]?.getAttribute('aria-label')).toBe('Continue following');
    const saves = vi.mocked(plugin.app.workspace.requestSaveLayout).mock.calls.length;
    view.pauseFollow();
    expect(vi.mocked(plugin.app.workspace.requestSaveLayout).mock.calls.length).toBe(saves);
    buttons[1]?.onclick?.();
    expect(view.follow).toBe(true);
    expect(view.followPausedByScroll).toBe(false);
    expect(view.followNotice.hidden).toBe(true);
    expect(vi.spyOn(view, 'revealActive')).toHaveBeenCalledWith(active);
    expect(media.playing).toBe(true);
    expect(media.togglePlayback).not.toHaveBeenCalled();
    expect(view.highlight).toBe(true);
    buttons[1]?.onclick?.();
    view.pauseFollow();
    expect(view.follow).toBe(false);
    expect(view.followPausedByScroll).toBe(false);
    expect(view.followNotice.hidden).toBe(true);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('hides the resume action without active playing media and during editing', async () => {
  const { view } = await toolbarView();
  try {
    const media = { playing: true };
    view.media = media;
    view.mediaId = 'M7lc1UVf-VE';
    view.active = {};
    view.followNotice = { hidden: true };
    view.pauseFollow();
    expect(view.followNotice.hidden).toBe(false);
    media.playing = false;
    view.syncToolbar();
    expect(view.followNotice.hidden).toBe(true);
    media.playing = true;
    view.editing = { editor: { updatePlayback: vi.fn() } };
    view.syncToolbar();
    expect(view.followNotice.hidden).toBe(true);
    view.editing = null;
    view.syncToolbar();
    expect(view.followNotice.hidden).toBe(false);
    view.active = null;
    view.syncToolbar();
    expect(view.followNotice.hidden).toBe(true);
    view.active = {};
    view.mediaId = null;
    view.syncToolbar();
    expect(view.followNotice.hidden).toBe(true);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('does not persist a manual-pause reason across restored view state', async () => {
  const { view } = await toolbarView();
  try {
    view.media = { playing: true };
    view.mediaId = 'M7lc1UVf-VE';
    view.active = {};
    view.followNotice = { hidden: true };
    view.pauseFollow();
    expect(view.followNotice.hidden).toBe(false);
    await (view as unknown as { setState(state: unknown, result: object): Promise<void> }).setState(
      { follow: false },
      {},
    );
    expect(view.follow).toBe(false);
    expect(view.followPausedByScroll).toBe(false);
    expect(view.followNotice.hidden).toBe(true);
    expect((view as unknown as { getState(): object }).getState()).not.toHaveProperty(
      'followPausedByScroll',
    );
  } finally {
    vi.unstubAllGlobals();
  }
});

it('does not pause again when hiding the resume notice clamps scroll at the bottom', async () => {
  const { view, buttons } = await toolbarView();
  try {
    const viewport = { scrollTop: 300, clientHeight: 400, style: { setProperty: vi.fn() } };
    view.viewport = viewport;
    view.media = { playing: true };
    view.mediaId = 'M7lc1UVf-VE';
    view.active = {};
    view.revealActive = vi.fn();
    view.followNotice = {
      get hidden() {
        return false;
      },
      set hidden(value: boolean) {
        if (value) viewport.scrollTop = 260;
      },
    };
    view.pauseFollow();
    buttons[1]?.onclick?.();
    expect(view.expectedScrollTop).toBe(260);
    view.onTranscriptScroll();
    expect(view.follow).toBe(true);
    expect(view.followPausedByScroll).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('anchors resume below pinned inline video and clamps it inside short viewports', async () => {
  const { view } = await toolbarView();
  try {
    const style = { setProperty: vi.fn() };
    const viewport = {
      scrollTop: 300,
      clientHeight: 400,
      clientTop: 0,
      style,
      getBoundingClientRect: () => ({ top: 0 }),
    };
    const mediaHost = {
      hidden: false,
      offsetHeight: 200,
      style: { setProperty: vi.fn() },
      toggleClass: vi.fn(),
      getBoundingClientRect: () => ({ bottom: 100 }),
    };
    view.viewport = viewport;
    view.mediaHost = mediaHost;
    view.media = { playing: true };
    view.mediaId = 'M7lc1UVf-VE';
    view.active = {};
    view.followNotice = { hidden: true, offsetHeight: 30 };
    view.pauseFollow();
    expect(style.setProperty).toHaveBeenLastCalledWith('--ts-follow-offset', '200px');
    mediaHost.offsetHeight = 250;
    (view as unknown as { applyVideoHeight(): void }).applyVideoHeight();
    expect(style.setProperty).toHaveBeenLastCalledWith('--ts-follow-offset', '250px');
    viewport.clientHeight = 220;
    view.syncToolbar();
    expect(style.setProperty).toHaveBeenLastCalledWith('--ts-follow-offset', '174px');
    viewport.clientHeight = 400;
    view.pinned = false;
    view.syncToolbar();
    expect(style.setProperty).toHaveBeenLastCalledWith('--ts-follow-offset', '100px');
    mediaHost.getBoundingClientRect = () => ({ bottom: -50 });
    view.onTranscriptScroll();
    expect(style.setProperty).toHaveBeenLastCalledWith('--ts-follow-offset', '0px');
    view.pinned = true;
    mediaHost.hidden = true;
    view.syncToolbar();
    expect(style.setProperty).toHaveBeenLastCalledWith('--ts-follow-offset', '0px');
    mediaHost.hidden = false;
    view.videoLocation = 'window';
    view.syncToolbar();
    expect(style.setProperty).toHaveBeenLastCalledWith('--ts-follow-offset', '0px');
  } finally {
    vi.unstubAllGlobals();
  }
});

it('resumes only after a manual return settles, preserving position and the enabled preference', async () => {
  vi.useFakeTimers();
  const { view } = await toolbarView();
  try {
    let zone: 'outside' | 'hold' | 'center' = 'center';
    view.active = {};
    view.activeFollowZone = () => zone;
    view.followBlocked = () => false;
    view.revealActive = vi.fn();
    view.beginManualScroll();
    view.onTranscriptScroll();
    expect(view.followPausedByScroll).toBe(false);
    zone = 'outside';
    view.onTranscriptScroll();
    expect(view.followPausedByScroll).toBe(true);
    expect((view as unknown as { getState(): { follow: boolean } }).getState().follow).toBe(true);
    zone = 'hold';
    view.onTranscriptScroll();
    await vi.advanceTimersByTimeAsync(400);
    expect(view.followPausedByScroll).toBe(true);
    zone = 'center';
    view.beginManualScroll();
    view.onTranscriptScroll();
    await vi.advanceTimersByTimeAsync(399);
    expect(view.followPausedByScroll).toBe(true);
    await vi.advanceTimersByTimeAsync(1);
    expect(view.followPausedByScroll).toBe(false);
    expect(vi.spyOn(view, 'revealActive')).not.toHaveBeenCalled();
    view.pauseFollow();
    view.followBlocked = () => true;
    view.beginManualScroll();
    view.onTranscriptScroll();
    await vi.advanceTimersByTimeAsync(400);
    expect(view.followPausedByScroll).toBe(true);
    view.followBlocked = () => false;
    view.beginManualScroll();
    view.onTranscriptScroll();
    view.active = {};
    await vi.advanceTimersByTimeAsync(400);
    expect(view.followPausedByScroll).toBe(true);
    view.setFollow(false);
    view.beginManualScroll();
    view.onTranscriptScroll();
    await vi.advanceTimersByTimeAsync(400);
    expect(view.follow).toBe(false);
  } finally {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  }
});

it('counts pinned video once and retries following the same active fragment after an interrupted tick', async () => {
  const { view } = await toolbarView();
  try {
    view.viewport = {
      getBoundingClientRect: () => ({ top: 0, bottom: 800 }),
      style: { getPropertyValue: () => '30' },
    };
    view.mediaHost = { hidden: false, getBoundingClientRect: () => ({ bottom: 250 }) };
    view.followNotice = Object.assign(
      { hidden: true },
      {
        parentElement: { getBoundingClientRect: () => ({ bottom: 300 }) },
      },
    );
    expect(view.readingBounds()).toEqual({ top: 280, bottom: 800 });
    view.mediaHost = { hidden: true };
    expect(view.readingBounds()).toEqual({ top: 30, bottom: 800 });
    view.followNotice = Object.assign(
      { hidden: false },
      {
        getBoundingClientRect: () => ({ bottom: 70 }),
      },
    );
    expect(view.readingBounds()).toEqual({ top: 100, bottom: 800 });
    const element = {};
    view.active = element;
    view.timedElements = [{ startMs: 0, endMs: 1000, element }];
    view.revealActive = vi.fn();
    view.updateActive(500);
    expect(vi.spyOn(view, 'revealActive')).toHaveBeenCalledWith(element);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('sizes scroll past end from the reading container independently of Follow without scrolling', async () => {
  const { view } = await toolbarView();
  try {
    const properties = new Map<string, string>([['--ts-sticky-speaker-height', '40']]);
    const setProperty = vi.fn((key: string, value: string) => properties.set(key, value));
    const viewport = {
      clientHeight: 800,
      scrollTop: 125,
      style: { getPropertyValue: (key: string) => properties.get(key) ?? '', setProperty },
    };
    view.viewport = viewport;
    view.body = {};
    view.mediaHost = { hidden: false, offsetHeight: 200 };
    view.updateScrollPastEnd();
    expect(properties.get('--ts-scroll-past-end')).toBe('280px');
    view.follow = false;
    view.updateScrollPastEnd();
    expect(setProperty).toHaveBeenCalledTimes(1);
    view.followPausedByScroll = true;
    viewport.clientHeight = 600;
    view.updateScrollPastEnd();
    expect(properties.get('--ts-scroll-past-end')).toBe('180px');
    view.mediaHost = { hidden: false, offsetHeight: 300 };
    view.updateScrollPastEnd();
    expect(properties.get('--ts-scroll-past-end')).toBe('130px');
    view.mediaHost = { hidden: true };
    view.updateScrollPastEnd();
    expect(properties.get('--ts-scroll-past-end')).toBe('280px');
    view.pinned = false;
    view.mediaHost = { hidden: false, offsetHeight: 300 };
    view.updateScrollPastEnd();
    expect(properties.get('--ts-scroll-past-end')).toBe('280px');
    expect(viewport.scrollTop).toBe(125);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('clears the active fragment at its end without following into the empty tail', async () => {
  const { view } = await toolbarView();
  try {
    const element = { removeClass: vi.fn(), removeAttribute: vi.fn() };
    view.active = element;
    view.timedElements = [{ startMs: 0, endMs: 1000, element }];
    view.revealActive = vi.fn();
    view.updateActive(1000);
    view.updateActive(1200);
    expect(view.active).toBeNull();
    expect(vi.spyOn(view, 'revealActive')).not.toHaveBeenCalled();
  } finally {
    vi.unstubAllGlobals();
  }
});

it.each(['footnote', 'html'] as const)(
  'persists %s format and optional metadata preferences across reloads',
  async (kind) => {
    const plugin = await open();
    expect(plugin.newCommentMetadata()).toEqual({});
    plugin.annotationMetadata = {
      includeAuthor: true,
      authorName: 'Roman Smith',
      includeDate: true,
      dateTime: false,
    };
    plugin.annotationFormat = kind;
    await plugin.persistPreferences();
    host.data = host.saveData.mock.lastCall?.[0];
    const reloaded = await open();
    expect(reloaded.newCommentMetadata()).toEqual({
      displayName: 'Roman Smith',
      createdAt: new Date().toISOString().slice(0, 10),
    });
    expect(reloaded.annotationFormat).toBe(kind);
  },
);

it('creates an annotation from the focused segment through the keyboard/menu entry point', async () => {
  const { view } = await toolbarView();
  try {
    const element = { ownerDocument: { getSelection: () => null } };
    const openEditor = vi.fn();
    Object.assign(view, { source: '[00:00] Speech.', openAnnotationEditor: openEditor });
    view.selected = element;
    view.segmentSources.set(element, 0);
    (view as unknown as { addAnnotation(): void }).addAnnotation();
    expect(openEditor).toHaveBeenCalledWith(undefined, 0, undefined, undefined, 'end');
    expect(host.commands.some((command) => command.id === 'add-annotation')).toBe(true);
  } finally {
    vi.unstubAllGlobals();
  }
});
it('blocks follow movement during annotation editing without changing media state', async () => {
  const { view } = await toolbarView();
  try {
    const media = { playing: true, position: 1234 };
    view.media = media;
    view.contentEl = { ownerDocument: { getSelection: () => null } };
    view.viewport = null;
    Object.assign(view, { annotationEditor: {} });
    expect(view.followBlocked()).toBe(true);
    view.pauseFollow();
    expect(view.follow).toBe(true);
    expect(view.followPausedByScroll).toBe(true);
    expect(media).toEqual({ playing: true, position: 1234 });
    Object.assign(view, { annotationEditor: null });
    expect(view.followBlocked()).toBe(false);
    expect(view.followPausedByScroll).toBe(true);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('captures the visible reading anchor and suspends Follow before annotation layout changes', async () => {
  const { view } = await toolbarView();
  try {
    const target = { getBoundingClientRect: () => ({ top: 140, bottom: 220 }) };
    view.segmentSources.set(target, 42);
    view.readingBounds = () => ({ top: 150, bottom: 600 });
    const refresh = vi.fn();
    Object.assign(view, {
      source: 'snapshot',
      overrideEnabled: true,
      overrides: { annotationMode: 'expanded' },
      refresh,
    });
    (view as unknown as { applyDisplaySettings(): void }).applyDisplaySettings();
    expect((view as unknown as { annotationScrollAnchor: unknown }).annotationScrollAnchor).toEqual(
      { source: 'snapshot', start: 42, top: 140 },
    );
    expect(view.follow).toBe(true);
    expect(view.followPausedByScroll).toBe(true);
    expect(refresh).toHaveBeenCalledOnce();
  } finally {
    vi.unstubAllGlobals();
  }
});

it('applies annotation density immediately without rerendering, source writes or following changes', async () => {
  const { view } = await toolbarView();
  try {
    const target = view as typeof view & {
      setQuickDisplay(patch: { annotationCompactLayout: boolean }): void;
      refresh(): void;
      getState(): Record<string, unknown>;
      source: string;
    };
    const toggleClass = vi.fn();
    target.body = { toggleClass };
    const refresh = vi.fn();
    target.refresh = refresh;
    target.source = '[00:00] Speech.%%Review%%';
    const following = target.follow;
    const paused = target.followPausedByScroll;
    target.setQuickDisplay({ annotationCompactLayout: true });
    expect(toggleClass).toHaveBeenLastCalledWith('ts-annotations-compact', true);
    expect(target.getState()).toMatchObject({
      overrideEnabled: true,
      displayOverrides: { annotationCompactLayout: true },
    });
    target.setQuickDisplay({ annotationCompactLayout: false });
    expect(toggleClass).toHaveBeenLastCalledWith('ts-annotations-compact', false);
    expect(refresh).not.toHaveBeenCalled();
    expect(target.source).toBe('[00:00] Speech.%%Review%%');
    expect(target.follow).toBe(following);
    expect(target.followPausedByScroll).toBe(paused);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('reloads valid annotation preview layouts and ignores invalid stored values', async () => {
  for (const layout of ['replace', 'below', 'side']) {
    host.data = { annotationPreviewLayout: layout };
    const plugin = await open();
    expect(plugin.annotationPreviewLayout).toBe(layout);
    await plugin.persistPreferences();
    expect(host.saveData).toHaveBeenLastCalledWith(
      expect.objectContaining({
        annotationPreviewLayout: layout,
      }),
    );
  }
  host.data = { annotationPreviewLayout: 'invalid' };
  expect((await open()).annotationPreviewLayout).toBe('replace');
});

it('preserves transcript leaves and state while stopping playback on plugin unload', async () => {
  const plugin = await open();
  const view = host.views.get('transcript-studio')?.(host.leaf as unknown as WorkspaceLeaf);
  if (!view) throw new Error('Missing transcript view');
  const stop = vi.fn();
  Object.assign(view, { media: { stop } });
  host.leaf.view = view;
  vi.spyOn(plugin.app.workspace, 'getLeavesOfType').mockReturnValue([
    host.leaf as unknown as WorkspaceLeaf,
  ]);
  const before = view.getState();
  host.leaf.setViewState.mockClear();
  plugin.onunload();
  expect(stop).toHaveBeenCalledExactlyOnceWith(true);
  expect(host.leaf.setViewState).not.toHaveBeenCalled();
  expect(host.leaf.detach).not.toHaveBeenCalled();
  expect(vi.spyOn(plugin.app.workspace, 'detachLeavesOfType')).not.toHaveBeenCalled();
  expect(view.getState()).toEqual(before);
});

it('cancels follow resumption in the window that created its timer after moving the view', async () => {
  const { view } = await toolbarView();
  try {
    const firstWindow = { setTimeout: vi.fn(() => 123), clearTimeout: vi.fn() };
    const secondWindow = { clearTimeout: vi.fn() };
    view.contentEl = { ownerDocument: { defaultView: firstWindow } };
    view.beginManualScroll();
    view.contentEl = { ownerDocument: { defaultView: secondWindow } };
    view.setFollow(false);
    expect(firstWindow.clearTimeout).toHaveBeenCalledExactlyOnceWith(123);
    expect(secondWindow.clearTimeout).not.toHaveBeenCalled();
  } finally {
    vi.unstubAllGlobals();
  }
});
