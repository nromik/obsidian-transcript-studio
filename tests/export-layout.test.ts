import { expect, it, vi } from 'vitest';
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
  return {
    Element,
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
  Notice: class {},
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
    addText(): this {
      return this;
    }
    addDropdown(): this {
      return this;
    }
    addButton(): this {
      return this;
    }
  },
}));
import { ExportModal } from '../src/export/export-modal';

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
