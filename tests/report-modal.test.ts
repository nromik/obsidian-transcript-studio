import { afterEach, expect, it, vi } from 'vitest';
import type { App } from 'obsidian';

const host = vi.hoisted(() => {
  const open = vi.fn();
  const controls: {
    name: string;
    label: string;
    disabled: boolean;
    change?: (value: never) => void;
    click?: () => void;
  }[] = [];
  class Element {
    value = '';
    text = '';
    children: Element[] = [];
    ownerDocument = { defaultView: { open } };
    constructor(
      readonly tag = '',
      readonly attr: Record<string, string> = {},
    ) {}
    createEl(tag: string, options: { text?: string; attr?: Record<string, string> } = {}): Element {
      const element = new Element(tag, options.attr);
      element.text = options.text ?? '';
      this.children.push(element);
      return element;
    }
    addClass(): void {}
    setAttribute(): void {}
    setText(text: string): void {
      this.text = text;
    }
    empty(): void {
      this.children = [];
    }
    querySelectorAll(): typeof controls {
      return controls.filter((control) => control.click);
    }
  }
  class Modal {
    contentEl = new Element();
    modalEl = new Element();
    constructor(readonly app: unknown) {}
    setTitle(): void {}
    onOpen(): void {}
    onClose(): void {}
    close(): void {
      this.onClose();
    }
  }
  class Setting {
    name = '';
    settingEl = new Element();
    setName(name: string): this {
      this.name = name;
      return this;
    }
    addTextArea(callback: (control: unknown) => void): this {
      return this.add(callback);
    }
    addToggle(callback: (control: unknown) => void): this {
      return this.add(callback);
    }
    addButton(callback: (control: unknown) => void): this {
      return this.add(callback);
    }
    private add(callback: (control: unknown) => void): this {
      const state: (typeof controls)[number] = { name: this.name, label: '', disabled: false };
      controls.push(state);
      const control = {
        inputEl: new Element(),
        onChange(action: (value: never) => void) {
          state.change = action;
          return control;
        },
        onClick(action: () => void) {
          state.click = action;
          return control;
        },
        setButtonText(label: string) {
          state.label = label;
          return control;
        },
        setDisabled(disabled: boolean) {
          state.disabled = disabled;
          return control;
        },
      };
      callback(control);
      return this;
    }
  }
  return { Modal, Setting, controls, open };
});
vi.mock('obsidian', () => ({ Setting: host.Setting }));
vi.mock('../src/views/modal-layout', () => ({ MovableModal: host.Modal }));
import { ReportModal } from '../src/support/report-modal';
import { Diagnostics } from '../src/diagnostics/diagnostics';

afterEach(() => {
  host.controls.length = 0;
  host.open.mockClear();
  vi.unstubAllGlobals();
});

it('previews locally, requires consent, copies/exports exact preview and never claims submission', async () => {
  const copy = vi.fn<(text: string) => Promise<void>>(async () => {});
  const create = vi.fn<(path: string, text: string) => Promise<void>>(async () => {});
  vi.stubGlobal('navigator', { clipboard: { writeText: copy } });
  const modal = new ReportModal(
    { vault: { create } } as unknown as App,
    new Diagnostics(),
    'https://github.com/example/feedback',
  );
  modal.onOpen();
  expect(copy).not.toHaveBeenCalled();
  expect(create).not.toHaveBeenCalled();
  expect(host.open).not.toHaveBeenCalled();
  const github = host.controls.find((control) => control.label === 'Continue to GitHub');
  expect(github?.disabled).toBe(true);
  github?.click?.();
  expect(host.open).not.toHaveBeenCalled();
  const description = host.controls.find((control) => control.name === 'Problem description');
  description?.change?.('A visible problem' as never);
  const preview = (
    modal.contentEl as unknown as InstanceType<typeof host.Modal>['contentEl']
  ).children.find((element) => element.attr['aria-label'] === 'Full report preview');
  expect(preview?.value).toContain('A visible problem');
  host.controls.find((control) => control.label === 'Copy report')?.click?.();
  await vi.waitFor(() => expect(copy).toHaveBeenCalledWith(preview?.value));
  await vi.waitFor(() =>
    expect(host.controls.find((control) => control.label === 'Export report')?.disabled).toBe(
      false,
    ),
  );
  host.controls.find((control) => control.label === 'Export report')?.click?.();
  await vi.waitFor(() =>
    expect(create).toHaveBeenCalledWith(
      expect.stringMatching(/^transcript-studio-report-[\w-]+\.md$/),
      preview?.value,
    ),
  );
  await vi.waitFor(() =>
    expect(host.controls.find((control) => control.label === 'Export report')?.disabled).toBe(
      false,
    ),
  );
  host.controls.find((control) => control.name.startsWith('I reviewed'))?.change?.(true as never);
  expect(github?.disabled).toBe(false);
  github?.click?.();
  await vi.waitFor(() => expect(host.open).toHaveBeenCalledOnce());
  const body = new URL(host.open.mock.calls[0]?.[0] as string).searchParams.get('body');
  expect(body).toBe(preview?.value);
  modal.onClose();
  github?.click?.();
  expect(host.open).toHaveBeenCalledOnce();
});
