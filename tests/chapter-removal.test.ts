import { beforeEach, expect, it, vi } from 'vitest';

const host = vi.hoisted(() => {
  const win = {
    innerWidth: 1200,
    innerHeight: 900,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    navigator: { clipboard: { writeText: vi.fn().mockResolvedValue(undefined) } },
  };
  type Pointer = {
    button: number;
    pointerId: number;
    clientX: number;
    clientY: number;
    preventDefault: () => void;
  };
  class Element {
    ownerDocument = { defaultView: win };
    style = { setProperty: vi.fn(), removeProperty: vi.fn(), width: '', height: '' };
    onpointerdown: ((event: Pointer) => void) | null = null;
    onpointermove: ((event: Pointer) => void) | null = null;
    onpointerup: ((event: Pointer) => void) | null = null;
    onlostpointercapture: (() => void) | null = null;
    onkeydown: ((event: { key: string; preventDefault: () => void }) => void) | null = null;
    setAttribute(): void {}
    setPointerCapture = vi.fn();
    hasPointerCapture = () => true;
    releasePointerCapture = vi.fn();
    getBoundingClientRect = () => ({ left: 100, top: 80, width: 500, height: 400 });
    text = '';
    value = '';
    hidden = false;
    readOnly = false;
    focus = vi.fn();
    select = vi.fn();
    checked = false;
    valueAsNumber = 1;
    oninput: (() => void) | null = null;
    onchange: (() => void) | null = null;
    classList = { toggle: vi.fn() };
    onclick: (() => void) | null = null;
    disabled = false;
    children: Element[] = [];
    addClass(): void {}
    empty(): void {
      this.children = [];
    }
    setText(text: string): void {
      this.text = text;
    }
    createEl(_tag: string, options?: { text?: string }): Element {
      const child = new Element();
      child.text = options?.text ?? '';
      this.children.push(child);
      return child;
    }
    createDiv(): Element {
      return this.createEl('div');
    }
    find(text: string): Element | undefined {
      if (this.text === text) return this;
      for (const child of this.children) {
        const found = child.find(text);
        if (found) return found;
      }
      return undefined;
    }
  }
  return {
    Element,
    win,
    inputElement: new Element(),
    panel: new Element(),
    title: new Element(),
    root: new Element(),
    properties: {},
    inputChanged: null as null | ((value: string) => void),
    mergeChanged: null as null | ((value: string) => void),
    source: '',
    process: vi.fn(),
  };
});
class Dropdown {
  addOptions(): this {
    return this;
  }
  setValue(): this {
    return this;
  }
  onChange(handler: (value: string) => void): this {
    host.mergeChanged = handler;
    return this;
  }
}
vi.mock('obsidian', () => ({
  App: class {},
  TFile: class {},
  MarkdownView: class {},
  Notice: class {},
  Modal: class {
    modalEl = host.panel;
    titleEl = host.title;
    contentEl = host.root;
    constructor(public app: unknown) {}
    close(): void {}
  },
  Setting: class {
    settingEl = new host.Element();
    setName(): this {
      return this;
    }
    addTextArea(
      callback: (text: {
        inputEl: InstanceType<typeof host.Element>;
        onChange: (handler: (value: string) => void) => void;
      }) => void,
    ): this {
      callback({
        inputEl: host.inputElement,
        onChange: (handler) => {
          host.inputChanged = handler;
        },
      });
      return this;
    }
    addToggle(): this {
      return this;
    }
    addDropdown(callback: (dropdown: Dropdown) => void): this {
      callback(new Dropdown());
      return this;
    }
  },
  parseYaml: (text: string) => {
    try {
      const parsed: unknown = JSON.parse(text);
      return parsed;
    } catch {
      return structuredClone(host.properties);
    }
  },
  stringifyYaml: (properties: unknown) => JSON.stringify(properties),
}));
import { App, TFile } from 'obsidian';
import { ChapterImportModal } from '../src/chapters/import-modal';
import { parseTranscript } from '../src/transcript/parser';
import { restoreChapterImport } from '../src/chapters/chapters';
import type { ChapterDialogSettings } from '../src/chapters/dialog-settings';

beforeEach(() => {
  vi.clearAllMocks();
  host.root = new host.Element();
  host.inputElement = new host.Element();
  host.panel = new host.Element();
  host.title = new host.Element();
  host.properties = {
    chapters: ['00:00:01.000 Intro'],
    'chapter-labels': { '00:00:01.000': '[0:01] Intro' },
    custom: { keep: ['unknown'] },
    'transcript-studio': true,
  };
  host.source =
    '---\nchapters:\n  - 00:00:01.000 Intro\ncustom: { keep: [unknown] }\ntranscript-studio: true\n---\n\n[speaker: Speaker 1]\n[00:00:01.000-00:00:02.000]\nKeep this text.\n';
});
function modal(
  settings: Partial<ChapterDialogSettings> = {},
  save: (settings: ChapterDialogSettings) => Promise<void> = async () => {},
): { modal: ChapterImportModal; root: InstanceType<typeof host.Element> } {
  const app = Object.assign(new App(), {
    vault: {
      read: async () => host.source,
      process: host.process.mockImplementation(
        async (_file: TFile, update: (source: string) => string) => {
          host.source = update(host.source);
          return host.source;
        },
      ),
    },
    workspace: { getLeavesOfType: () => [] },
  });
  const modal = new ChapterImportModal(app, Object.assign(new TFile(), { path: 'note.md' }));
  modal.preferences = { ...modal.preferences, ...settings };
  modal.onPreferencesChanged = save;
  modal.onOpen();
  // The narrow native Modal/DOM boundary is mocked; source operations run unchanged.
  return { modal, root: host.root };
}
it('previews removal, requires apply, preserves unrelated Properties/body and supports undo', async () => {
  const before = host.source;
  const { modal: dialog, root } = modal();
  dialog.onApplied = vi.fn();
  root.find('Remove all chapters…')?.onclick?.();
  await vi.waitFor(() => expect(root.find('Remove 1 chapter')).toBeDefined());
  expect(host.process).not.toHaveBeenCalled();
  root.find('Remove 1 chapter')?.onclick?.();
  await vi.waitFor(() => expect(dialog.onApplied).toHaveBeenCalledOnce());
  const parsed = parseTranscript(host.source);
  expect(parsed.frontmatter).not.toBeNull();
  if (!parsed.frontmatter) throw new Error('Missing frontmatter');
  expect(JSON.parse(host.source.slice(parsed.frontmatter.start, parsed.frontmatter.end))).toEqual({
    custom: { keep: ['unknown'] },
    'transcript-studio': true,
    'transcript-format-version': 1,
  });
  expect(host.source.slice(parsed.blocks[0]?.end)).toBe(
    before.slice(before.indexOf('\n---\n') + 5),
  );
  expect(restoreChapterImport(host.source, host.source, before)).toBe(before);
});
it('refuses to apply a removal preview after the source changes', async () => {
  const { root } = modal();
  root.find('Remove all chapters…')?.onclick?.();
  await vi.waitFor(() => expect(root.find('Remove 1 chapter')).toBeDefined());
  host.source += 'new edit';
  const changed = host.source;
  root.find('Remove 1 chapter')?.onclick?.();
  await vi.waitFor(() => expect(host.process).toHaveBeenCalledOnce());
  expect(host.source).toBe(changed);
});
it('does not offer a write when the chapters Property is absent', async () => {
  host.properties = { custom: 'keep' };
  const { root } = modal();
  root.find('Remove all chapters…')?.onclick?.();
  await vi.waitFor(() => expect(root.find('This note has no chapters to remove.')).toBeDefined());
  expect(root.find('Remove 1 chapter')).toBeUndefined();
  expect(host.process).not.toHaveBeenCalled();
});

it('moves the dialog within the viewport, supports keyboard and removes handlers on close', () => {
  const { modal: dialog } = modal();
  const pointer = { button: 0, pointerId: 1, clientX: 120, clientY: 100, preventDefault: vi.fn() };
  host.title.onpointerdown?.(pointer);
  host.title.onpointermove?.({ ...pointer, clientX: 9999, clientY: 9999 });
  expect(host.panel.style.setProperty).toHaveBeenCalledWith('--ts-chapter-left', '688px');
  expect(host.panel.style.setProperty).toHaveBeenCalledWith('--ts-chapter-top', '488px');
  host.title.onpointerup?.(pointer);
  expect(host.title.releasePointerCapture).toHaveBeenCalledWith(1);
  host.title.onkeydown?.({ key: 'ArrowLeft', preventDefault: vi.fn() });
  expect(host.panel.style.setProperty).toHaveBeenCalledWith('--ts-chapter-left', '80px');
  host.title.onpointerdown?.(pointer);
  dialog.onClose();
  expect(host.title.releasePointerCapture).toHaveBeenCalledTimes(2);
  expect(host.title.onpointerdown).toBeNull();
  expect(host.title.onpointermove).toBeNull();
  expect(host.title.onkeydown).toBeNull();
  expect(host.win.removeEventListener).toHaveBeenCalledWith('resize', expect.any(Function));
});

it('hides diagnostics until debug is enabled and Back invalidates the previous confirmation', async () => {
  const { modal: dialog, root } = modal();
  root.find('Remove all chapters…')?.onclick?.();
  await vi.waitFor(() => expect(root.find('Remove 1 chapter')).toBeDefined());
  const staleApply = root.find('Remove 1 chapter');
  const details = root.find('\n1 source segments. Nearest tolerance: 1 s.');
  expect(details?.hidden).toBe(true);
  const debug = root.find('Show information/debug ')?.children[0];
  if (!debug) throw new Error('Missing debug checkbox');
  debug.checked = true;
  debug.onchange?.();
  expect(details?.hidden).toBe(false);
  debug.checked = false;
  debug.onchange?.();
  expect(details?.hidden).toBe(true);
  root.find('Back')?.onclick?.();
  expect(host.inputElement.focus).toHaveBeenCalledOnce();
  expect(root.find('Remove 1 chapter')).toBeUndefined();
  staleApply?.onclick?.();
  expect(host.process).not.toHaveBeenCalled();
  expect(dialog.preferences.debug).toBe(false);
});

it('writes canonical Markdown chapter headings without changing nonchapter text', async () => {
  const before = host.source;
  const { root } = modal();
  host.inputChanged?.('## [0:01–0:02] — Intro');
  root.find('Preview')?.onclick?.();
  await vi.waitFor(() => expect(root.find('Apply chapters')).toBeDefined());
  root.find('Apply chapters')?.onclick?.();
  await vi.waitFor(() => expect(host.process).toHaveBeenCalledOnce());
  const document = parseTranscript(host.source);
  if (!document.frontmatter) throw new Error('Missing frontmatter');
  expect(
    JSON.parse(host.source.slice(document.frontmatter.start, document.frontmatter.end)),
  ).toEqual({
    custom: { keep: ['unknown'] },
    'transcript-studio': true,
    'transcript-format-version': 1,
  });
  expect(document.chapters[0]?.title).toBe('Intro');
  expect(host.source).toContain('## 00:00:01.000 Intro');
  expect(
    host.source.slice(document.blocks[0]?.end).replace('\n## 00:00:01.000 Intro\n\n', ''),
  ).toBe(before.slice(before.indexOf('\n---\n') + 5));
});
it('merges new headings with legacy chapters without losing legacy label text', async () => {
  host.source += '[00:00:03.000-00:00:04.000]\nsecond';
  const { root } = modal();
  host.inputChanged?.('## (0:03) Second');
  host.mergeChanged?.('merge');
  root.find('Preview')?.onclick?.();
  await vi.waitFor(() => expect(root.find('Apply chapters')).toBeDefined());
  expect(root.find('## 00:00:01.000 [0:01] Intro\n## 00:00:03.000 Second')).toBeDefined();
  root.find('Apply chapters')?.onclick?.();
  await vi.waitFor(() => expect(host.process).toHaveBeenCalledOnce());
  expect(parseTranscript(host.source).chapters.map((chapter) => chapter.title)).toEqual([
    '[0:01] Intro',
    'Second',
  ]);
});
it('remembers valid tolerance/preferences across reopen and does not persist textarea or invalid values', async () => {
  let saved: ChapterDialogSettings | null = null;
  const save = vi.fn(async (settings: ChapterDialogSettings) => {
    saved = settings;
  });
  const { root, modal: dialog } = modal({ toleranceMs: 2500, debug: true, sort: true }, save);
  const input = root.find('Nearest tolerance (seconds) ')?.children[0];
  if (!input) throw new Error('Missing tolerance input');
  expect(input.value).toBe('2.5');
  input.valueAsNumber = 5;
  input.oninput?.();
  await vi.waitFor(() =>
    expect(save).toHaveBeenCalledWith({
      nearest: true,
      toleranceMs: 5000,
      sort: true,
      merge: false,
      debug: true,
    }),
  );
  host.inputChanged?.('private chapter input');
  const calls = save.mock.calls.length;
  input.valueAsNumber = NaN;
  input.oninput?.();
  input.onchange?.();
  expect(save).toHaveBeenCalledTimes(calls);
  expect(input.value).toBe('5');
  dialog.onClose();
  const reopened = modal(saved ?? {});
  expect(reopened.root.find('Nearest tolerance (seconds) ')?.children[0]?.value).toBe('5');
  expect(reopened.root.find('Show information/debug ')?.children[0]?.checked).toBe(true);
});
it('copies a complete plain-text report and exposes selectable readonly preview without enabling debug', async () => {
  const { root } = modal();
  host.inputChanged?.('0:01 Intro');
  root.find('Preview')?.onclick?.();
  await vi.waitFor(() => expect(root.find('Apply chapters')).toBeDefined());
  const preview = root.find('## 00:00:01.000 Intro');
  expect(preview?.readOnly).toBe(true);
  expect(preview?.hidden).toBe(false);
  root.find('Copy report')?.onclick?.();
  await vi.waitFor(() =>
    expect(host.win.navigator.clipboard.writeText).toHaveBeenCalledWith(
      expect.stringContaining('Warning: Line 1: first time used'),
    ),
  );
  expect(host.process).not.toHaveBeenCalled();
});
it('selects the report for manual copy when clipboard access fails', async () => {
  const { root } = modal();
  host.inputChanged?.('0:01 Intro');
  root.find('Preview')?.onclick?.();
  await vi.waitFor(() => expect(root.find('Apply chapters')).toBeDefined());
  host.win.navigator.clipboard.writeText.mockRejectedValueOnce(new Error('Permission denied'));
  root.find('Copy report')?.onclick?.();
  const preview = root.find('## 00:00:01.000 Intro');
  await vi.waitFor(() => expect(preview?.select).toHaveBeenCalledOnce());
  expect(preview?.value).toContain('Warning: Line 1');
});
it('copies blocked errors and keeps form state when returning Back', async () => {
  const { root } = modal();
  host.inputChanged?.('missing timestamp');
  root.find('Preview')?.onclick?.();
  await vi.waitFor(() =>
    expect(root.find('Changes blocked: Line 1: no valid time or title found')).toBeDefined(),
  );
  expect(root.find('Apply chapters')).toBeUndefined();
  root.find('Copy report')?.onclick?.();
  await vi.waitFor(() =>
    expect(host.win.navigator.clipboard.writeText).toHaveBeenCalledWith(
      expect.stringContaining('Error: Line 1'),
    ),
  );
  root.find('Back')?.onclick?.();
  expect(root.find('Preview')).toBeDefined();
  root.find('Preview')?.onclick?.();
  await vi.waitFor(() =>
    expect(root.find('Changes blocked: Line 1: no valid time or title found')).toBeDefined(),
  );
});

it('ignores an async preview after Back and prevents duplicate writes during apply', async () => {
  const { root, modal: dialog } = modal();
  host.inputChanged?.('0:01 Intro');
  const snapshot = host.source;
  let finishRead: (text: string) => void = () => {};
  const read = new Promise<string>((resolve) => {
    finishRead = resolve;
  });
  Object.assign(dialog.app.vault, { read: () => read });
  root.find('Preview')?.onclick?.();
  root.find('Back')?.onclick?.();
  finishRead(snapshot);
  await read;
  await Promise.resolve();
  expect(root.find('Apply chapters')).toBeUndefined();
  expect(root.find('Preview')).toBeDefined();
  root.find('Preview')?.onclick?.();
  await vi.waitFor(() => expect(root.find('Apply chapters')).toBeDefined());
  let finishWrite: () => void = () => {};
  const writing = new Promise<void>((resolve) => {
    finishWrite = resolve;
  });
  host.process.mockImplementationOnce(async (_file: TFile, update: (text: string) => string) => {
    await writing;
    host.source = update(host.source);
    return host.source;
  });
  const apply = root.find('Apply chapters');
  apply?.onclick?.();
  apply?.onclick?.();
  expect(root.find('Back')?.disabled).toBe(true);
  expect(host.process).toHaveBeenCalledOnce();
  finishWrite();
  await vi.waitFor(() => expect(host.source).toContain('## 00:00:01.000 Intro'));
});

it('does not offer format migration', () => {
  expect(modal().root.find('Preview migration')).toBeUndefined();
});
