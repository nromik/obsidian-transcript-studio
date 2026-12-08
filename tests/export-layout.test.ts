import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { App, TFile } from 'obsidian';

const host = vi.hoisted(() => {
  class Element {
    children: Element[] = [];
    textContent = '';
    value = '';
    tabIndex = -1;
    attrs = new Map<string, string>();
    classes: string[] = [];
    style = { setProperty: vi.fn() };
    ownerDocument = {
      defaultView: {
        innerWidth: 1400,
        innerHeight: 1000,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      },
    };
    onpointerdown: ((event: PointerEvent) => void) | null = null;
    onpointermove: ((event: PointerEvent) => void) | null = null;
    onpointerup: (() => void) | null = null;
    onpointercancel: (() => void) | null = null;
    onlostpointercapture: (() => void) | null = null;
    onkeydown: ((event: KeyboardEvent) => void) | null = null;
    setPointerCapture = vi.fn();
    hasPointerCapture = () => true;
    releasePointerCapture = vi.fn();
    getBoundingClientRect = () => ({ left: 100, top: 80, width: 1000, height: 600 });
    addClass(...names: string[]): void {
      this.classes.push(...names);
    }
    setText(text: string): void {
      this.textContent = text;
    }
    setAttribute(key: string, value: string): void {
      this.attrs.set(key, value);
    }
    empty(): void {
      this.children = [];
    }
    createEl(
      _tag: string,
      options?: { cls?: string; text?: string; attr?: Record<string, string> },
    ): Element {
      const child = new Element();
      if (options?.cls) child.classes.push(options.cls);
      child.textContent = options?.text ?? '';
      for (const [key, value] of Object.entries(options?.attr ?? {})) child.attrs.set(key, value);
      this.children.push(child);
      return child;
    }
    createDiv(options?: { cls?: string }): Element {
      return this.createEl('div', options);
    }
  }
  class Button {
    text = '';
    disabled = false;
    run: () => void | Promise<void> = () => {};
    setButtonText(text: string): this {
      this.text = text;
      return this;
    }
    setDisabled(value: boolean): this {
      this.disabled = value;
      return this;
    }
    onClick(run: () => void | Promise<void>): this {
      this.run = run;
      return this;
    }
  }
  return {
    Element,
    Button,
    buttons: new Map<string, Button>(),
    textChanges: new Map<string, (value: string) => void>(),
    fields: new Map<string, { inputEl: Element; disabled: boolean }>(),
    notices: [] as string[],
    changes: new Map<string, (value: boolean) => void>(),
    source: '[speaker: Speaker Alice]\n[00:00:01.000-00:00:02.000]\nHello.\n',
  };
});
vi.mock('obsidian', () => ({
  Modal: class {
    modalEl = new host.Element();
    titleEl = new host.Element();
    contentEl = new host.Element();
    constructor(public app: unknown) {}
  },
  Notice: class {
    constructor(text: string) {
      host.notices.push(text);
    }
  },
  parseYaml: () => ({}),
  Setting: class {
    name = '';
    setName(name: string): this {
      this.name = name;
      return this;
    }
    addToggle(build: (control: unknown) => void): this {
      const control = {
        setValue: () => control,
        onChange: (change: (value: boolean) => void) => {
          host.changes.set(this.name, change);
          return control;
        },
      };
      build(control);
      return this;
    }
    addText(build: (control: unknown) => void): this {
      const control = {
        inputEl: new host.Element(),
        disabled: false,
        setValue(value: string) {
          control.inputEl.value = value;
          return control;
        },
        setDisabled(value: boolean) {
          control.disabled = value;
          return control;
        },
        onChange: (change: (value: string) => void) => {
          host.textChanges.set(this.name, (value) => {
            control.inputEl.value = value;
            change(value);
          });
          return control;
        },
      };
      host.fields.set(this.name, control);
      build(control);
      return this;
    }
    addDropdown(): this {
      return this;
    }
    addButton(build: (button: InstanceType<typeof host.Button>) => void): this {
      const button = new host.Button();
      build(button);
      host.buttons.set(button.text, button);
      return this;
    }
  },
}));
import { ExportModal } from '../src/export/export-modal';
beforeEach(() => {
  host.buttons.clear();
  host.fields.clear();
  host.textChanges.clear();
  host.changes.clear();
  host.notices.length = 0;
});
afterEach(() => vi.unstubAllGlobals());

it('keeps a live preview beside settings, supports divider drag/keyboard and releases handlers', async () => {
  const app = { vault: { read: async () => host.source } } as unknown as App;
  const modal = new ExportModal(app, { basename: 'note' } as TFile);
  modal.onOpen();
  const root = modal.contentEl as unknown as InstanceType<typeof host.Element>;
  await vi.waitFor(() => expect(root.children).toHaveLength(3));
  const [settings, divider, output] = root.children;
  expect(settings?.classes).toContain('transcript-studio-export-settings');
  expect(output?.classes).toContain('transcript-studio-export-output');
  const preview = output?.children.find((child) =>
    child.classes.includes('transcript-studio-export-preview'),
  );
  expect(preview?.value).toContain('Speaker Alice');
  host.changes.get('Speakers')?.(false);
  expect(preview?.value).not.toContain('Speaker Alice');
  expect(preview?.value).toContain('Hello.');
  expect(divider?.attrs.get('role')).toBe('separator');
  const preventDefault = vi.fn();
  divider?.onkeydown?.({ key: 'End', preventDefault } as unknown as KeyboardEvent);
  expect(divider?.attrs.get('aria-valuenow')).toBe('75');
  divider?.onkeydown?.({ key: 'Home', preventDefault } as unknown as KeyboardEvent);
  expect(divider?.attrs.get('aria-valuenow')).toBe('20');
  divider?.onpointerdown?.({ button: 0, pointerId: 1, preventDefault } as unknown as PointerEvent);
  divider?.onpointermove?.({ pointerId: 1, clientX: 600 } as PointerEvent);
  expect(divider?.attrs.get('aria-valuenow')).toBe('50');
  divider?.onpointermove?.({ pointerId: 1, clientX: 5000 } as PointerEvent);
  expect(divider?.attrs.get('aria-valuenow')).toBe('75');
  modal.onClose();
  expect(divider?.releasePointerCapture).toHaveBeenCalledWith(1);
  expect(divider?.onkeydown).toBeNull();
  expect(divider?.onpointermove).toBeNull();
  expect(root.children).toHaveLength(0);
  const title = modal.titleEl as unknown as InstanceType<typeof host.Element>;
  expect(title.onpointerdown).toBeNull();
  const panel = modal.modalEl as unknown as InstanceType<typeof host.Element>;
  expect(panel.ownerDocument.defaultView.removeEventListener).toHaveBeenCalledWith(
    'resize',
    expect.any(Function),
  );
});

it('localizes export controls and accessibility text without translating the exported source', async () => {
  const i18n = await import('../src/i18n');
  const { pseudoT } = await import('./helpers/pseudolocale');
  const translation = vi.spyOn(i18n, 't').mockImplementation(pseudoT);
  const modal = new ExportModal(
    { vault: { read: async () => host.source } } as unknown as App,
    { basename: 'note' } as TFile,
  );
  try {
    modal.onOpen();
    const root = modal.contentEl as unknown as InstanceType<typeof host.Element>;
    await vi.waitFor(() => expect(root.children).toHaveLength(3));
    expect(modal.titleEl.textContent).toBe(pseudoT('command.export'));
    const output = root.children[2];
    const preview = output?.children.find((child) =>
      child.classes.includes('transcript-studio-export-preview'),
    );
    expect(preview?.attrs.get('aria-label')).toBe(pseudoT('export.exportModal.exportPreview'));
    expect(preview?.value).toContain('Speaker Alice');
    expect(preview?.value).toContain('Hello.');
    expect(host.changes.has(pseudoT('export.exportModal.speakers'))).toBe(true);
  } finally {
    modal.onClose();
    translation.mockRestore();
  }
});

async function openExport(overrides: Record<string, unknown> = {}) {
  const vault = {
    read: async () => host.source,
    getAbstractFileByPath: (path: string) => (path === '_exports' ? {} : null),
    createFolder: vi.fn(async () => {}),
    create: vi.fn(async () => {}),
    ...overrides,
  };
  const modal = new ExportModal(
    { vault } as unknown as App,
    { basename: 'note', path: 'source.md' } as TFile,
  );
  modal.onOpen();
  const root = modal.contentEl as unknown as InstanceType<typeof host.Element>;
  await vi.waitFor(() => expect(root.children).toHaveLength(3));
  const preview = root.children[2]?.children.find((child) =>
    child.classes.includes('transcript-studio-export-preview'),
  );
  const pathError = root.children[0]?.children.find((child) =>
    child.classes.includes('transcript-studio-export-path-error'),
  );
  const copyStatus = root.children[2]?.children
    .filter((child) => child.attrs.get('role') === 'status')
    .at(-1);
  return { modal, root, preview, pathError, copyStatus, vault };
}

it('reports copy success and failure without changing preview or creating a file', async () => {
  const writeText = vi.fn(async () => {});
  vi.stubGlobal('navigator', { clipboard: { writeText } });
  const view = await openExport();
  const text = view.preview?.value;
  await host.buttons.get('Copy')?.run();
  expect(writeText).toHaveBeenCalledWith(text);
  expect(view.copyStatus?.textContent).toBe('Copied.');
  writeText.mockRejectedValueOnce(new Error('Clipboard denied'));
  await host.buttons.get('Copy')?.run();
  expect(view.copyStatus?.textContent).toContain('Could not copy');
  expect(view.preview?.value).toBe(text);
  expect(view.vault.create).not.toHaveBeenCalled();
  view.modal.onClose();
});

it('shows Creating, locks destination fields and rejects repeated creation until completion', async () => {
  let complete: (() => void) | undefined;
  const create = vi.fn(
    () =>
      new Promise<void>((resolve) => {
        complete = resolve;
      }),
  );
  const view = await openExport({ create });
  const button = host.buttons.get('Create export file');
  const pending = button?.run();
  expect(button?.text).toBe('Creating…');
  expect(button?.disabled).toBe(true);
  expect(host.fields.get('Export directory')?.disabled).toBe(true);
  expect(host.fields.get('Filename without extension')?.disabled).toBe(true);
  await button?.run();
  expect(create).toHaveBeenCalledExactlyOnceWith('_exports/note-export.md', view.preview?.value);
  complete?.();
  await pending;
  expect(button?.text).toBe('Create export file');
  expect(button?.disabled).toBe(false);
  expect(host.fields.get('Export directory')?.disabled).toBe(false);
  view.modal.onClose();
});

it('shows destination conflicts beside the path and supports correcting the name without losing preview', async () => {
  const view = await openExport({
    getAbstractFileByPath: (path: string) => (path === '_exports/new-name.md' ? null : {}),
  });
  const text = view.preview?.value;
  await host.buttons.get('Create export file')?.run();
  expect(view.pathError?.textContent).toContain('Destination already exists');
  expect(host.fields.get('Filename without extension')?.inputEl.attrs.get('aria-describedby')).toBe(
    view.pathError?.attrs.get('id'),
  );
  expect(host.fields.get('Filename without extension')?.inputEl.attrs.get('aria-invalid')).toBe(
    'true',
  );
  expect(view.vault.create).not.toHaveBeenCalled();
  host.textChanges.get('Filename without extension')?.('new-name');
  expect(view.pathError?.textContent).toBe('');
  expect(view.preview?.value).toBe(text);
  await host.buttons.get('Create export file')?.run();
  expect(view.vault.create).toHaveBeenCalledWith('_exports/new-name.md', text);
  view.modal.onClose();
});

it('retains fields and preview after write failure, allows retry, and validates paths before writing', async () => {
  const create = vi
    .fn()
    .mockRejectedValueOnce(new Error('Private filesystem details'))
    .mockResolvedValue(undefined);
  const view = await openExport({ create });
  const text = view.preview?.value;
  await host.buttons.get('Create export file')?.run();
  expect(view.pathError?.textContent).toContain('Could not create the export');
  expect(view.pathError?.textContent).not.toContain('Private filesystem details');
  expect(host.fields.get('Filename without extension')?.inputEl.value).toBe('note-export');
  expect(view.preview?.value).toBe(text);
  expect(host.buttons.get('Create export file')?.disabled).toBe(false);
  host.textChanges.get('Export directory')?.('../invalid');
  await host.buttons.get('Create export file')?.run();
  expect(view.pathError?.textContent).toContain('relative vault directory');
  expect(create).toHaveBeenCalledTimes(1);
  host.textChanges.get('Export directory')?.('_exports');
  await host.buttons.get('Create export file')?.run();
  expect(create).toHaveBeenCalledTimes(2);
  view.modal.onClose();
});

it('does not post late success feedback after the dialog closes', async () => {
  let complete: (() => void) | undefined;
  const view = await openExport({
    create: () =>
      new Promise<void>((resolve) => {
        complete = resolve;
      }),
  });
  const pending = host.buttons.get('Create export file')?.run();
  view.modal.onClose();
  complete?.();
  await pending;
  expect(host.notices).toHaveLength(0);
  expect(view.root.children).toHaveLength(0);
});

it('prevents duplicate copy requests and ignores completion after close', async () => {
  let complete: (() => void) | undefined;
  const writeText = vi.fn(
    () =>
      new Promise<void>((resolve) => {
        complete = resolve;
      }),
  );
  vi.stubGlobal('navigator', { clipboard: { writeText } });
  const view = await openExport();
  const button = host.buttons.get('Copy');
  const pending = button?.run();
  expect(button?.disabled).toBe(true);
  await button?.run();
  expect(writeText).toHaveBeenCalledOnce();
  view.modal.onClose();
  complete?.();
  await pending;
  expect(view.copyStatus?.textContent).toBe('');
});
