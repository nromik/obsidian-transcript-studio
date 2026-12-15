import { expect, it, vi } from 'vitest';
vi.mock('obsidian', () => ({ Component: class {}, setIcon: vi.fn(), setTooltip: vi.fn() }));
import { InlineSegmentEditor } from '../src/proofreading/inline-editor';

class Element {
  children: Element[] = [];
  style = {};
  setCssProps(properties: Record<string, string>): void {
    Object.assign(this.style, properties);
  }
  scrollHeight = 24;
  setAttribute(key: string, value: string): void {
    this.attr[key] = value;
  }
  value = '';
  textContent = '';
  disabled = false;
  readOnly = false;
  focus = vi.fn();
  remove = vi.fn();
  before(): void {}
  onclick: (() => void) | null = null;
  onkeydown:
    | ((event: {
        key: string;
        ctrlKey?: boolean;
        metaKey?: boolean;
        preventDefault(): void;
        stopPropagation(): void;
      }) => void)
    | null = null;
  constructor(
    readonly tag = 'div',
    readonly text = '',
    readonly attr: Record<string, string> = {},
  ) {}
  createEl(tag: string, options?: { text?: string; attr?: Record<string, string> }): Element {
    const child = new Element(tag, options?.text, options?.attr);
    this.children.push(child);
    return child;
  }
  createDiv(): Element {
    return this.createEl('div');
  }
  find(match: (element: Element) => boolean): Element {
    if (match(this)) return this;
    for (const child of this.children) {
      const result = child.all().find(match);
      if (result) return result;
    }
    throw new Error('Missing test element');
  }
  all(): Element[] {
    return [this, ...this.children.flatMap((child) => child.all())];
  }
}
function setup(save: (text: string) => Promise<void>) {
  const root = new Element();
  const cancel = vi.fn();
  const editor = new InlineSegmentEditor(
    root as unknown as HTMLElement,
    'Original text',
    save,
    cancel,
  );
  return {
    root,
    editor,
    cancel,
    input: root.find((item) => item.tag === 'textarea'),
    save: root.find((item) => item.text === 'Save'),
    cancelButton: root.find((item) => item.text === 'Cancel'),
    status: root.find((item) => item.attr.role === 'status'),
  };
}
it('keeps the draft after a rejected save and allows retry without duplicate submissions', async () => {
  const save = vi.fn(async () => {
    throw new Error('Source changed');
  });
  const host = setup(save);
  host.input.value = 'My correction';
  host.save.onclick?.();
  host.save.onclick?.();
  await vi.waitFor(() => expect(host.status.textContent).toContain('Your draft is still here'));
  expect(save).toHaveBeenCalledOnce();
  expect(save).toHaveBeenCalledWith('My correction');
  expect(host.input.value).toBe('My correction');
  expect(host.input.readOnly).toBe(false);
  host.editor.onunload();
});
it('supports Escape cancellation and Cmd/Ctrl+Enter save', async () => {
  const save = vi.fn(async () => {});
  const host = setup(save);
  const preventDefault = vi.fn();
  const stopPropagation = vi.fn();
  host.input.onkeydown?.({ key: 'Escape', preventDefault, stopPropagation });
  expect(host.cancel).toHaveBeenCalledOnce();
  expect(save).not.toHaveBeenCalled();
  host.input.onkeydown?.({ key: 'Enter', ctrlKey: true, preventDefault, stopPropagation });
  await vi.waitFor(() => expect(save).toHaveBeenCalledOnce());
  host.editor.onunload();
});
it('blocks cancel during save and ignores completion after the source view closes', async () => {
  let complete: (() => void) | undefined;
  const host = setup(
    () =>
      new Promise<void>((resolve) => {
        complete = resolve;
      }),
  );
  host.save.onclick?.();
  host.cancelButton.onclick?.();
  expect(host.cancel).not.toHaveBeenCalled();
  expect(host.cancelButton.disabled).toBe(true);
  host.editor.onunload();
  host.input.onkeydown?.({ key: 'Escape', preventDefault: vi.fn(), stopPropagation: vi.fn() });
  expect(host.cancel).not.toHaveBeenCalled();
  complete?.();
  await Promise.resolve();
  expect(host.cancelButton.disabled).toBe(true);
});

it('updates the fragment icon and keeps Cancel beside Save in one group', () => {
  const root = new Element();
  const editor = new InlineSegmentEditor(
    root as unknown as HTMLElement,
    'Text',
    async () => {},
    () => {},
    {
      replay: vi.fn(),
      toggle: vi.fn(),
      loop: () => false,
    },
  );
  editor.updatePlayback(true);
  expect(root.find((item) => item.attr['aria-label'] === 'Pause fragment')).toBeDefined();
  editor.updatePlayback(false);
  expect(root.find((item) => item.attr['aria-label'] === 'Play fragment')).toBeDefined();
  const group = root.find((item) => item.children.some((child) => child.text === 'Cancel'));
  expect(group.children.map((child) => child.text)).toEqual(['Cancel', 'Save']);
});

it('shows only Save and Cancel when playback actions are omitted for chapter titles', () => {
  const host = setup(async () => {});
  expect(
    host.root
      .all()
      .filter((element) => element.tag === 'button')
      .map((element) => element.text),
  ).toEqual(['Cancel', 'Save']);
  host.cancelButton.onclick?.();
  expect(host.cancel).toHaveBeenCalledOnce();
});

it('offers independent current/all saves with shared error and submission guards', async () => {
  const root = new Element();
  const current = vi.fn(async () => {});
  const all = vi.fn(async () => {
    throw new Error('Source changed');
  });
  const editor = new InlineSegmentEditor(
    root as unknown as HTMLElement,
    'Alice',
    current,
    vi.fn(),
    undefined,
    all,
  );
  const input = root.find((item) => item.tag === 'textarea');
  input.value = 'Виталий';
  const buttons = root.find((item) => item.children.some((child) => child.text === 'Cancel'));
  expect(buttons.children.map((child) => child.text)).toEqual(['Cancel', 'Save', 'Save for all']);
  root.find((item) => item.text === 'Save for all').onclick?.();
  root.find((item) => item.text === 'Save').onclick?.();
  await vi.waitFor(() =>
    expect(root.find((item) => item.attr.role === 'status').textContent).toContain(
      'Your draft is still here',
    ),
  );
  expect(all).toHaveBeenCalledExactlyOnceWith('Виталий');
  expect(current).not.toHaveBeenCalled();
  expect(input.value).toBe('Виталий');
  root.find((item) => item.text === 'Save').onclick?.();
  await vi.waitFor(() => expect(current).toHaveBeenCalledExactlyOnceWith('Виталий'));
  editor.onunload();
});

it('renders expanded Unicode labels while preserving the source draft', async () => {
  const i18n = await import('../src/i18n');
  const { pseudoT } = await import('./helpers/pseudolocale');
  const translation = vi.spyOn(i18n, 't').mockImplementation(pseudoT);
  try {
    const root = new Element();
    const source = '日本語 — Привіт 🌍';
    const editor = new InlineSegmentEditor(
      root as unknown as HTMLElement,
      source,
      async () => {},
      () => {},
    );
    expect(root.find((element) => element.tag === 'textarea').value).toBe(source);
    expect(root.find((element) => element.text === pseudoT('ui.save')).text).toContain('⟦');
    expect(root.find((element) => element.tag === 'textarea').attr['aria-label']).toBe(
      pseudoT('proofreading.inlineEditor.editSegmentText'),
    );
    editor.onunload();
  } finally {
    translation.mockRestore();
  }
});

it('Cancel returns the unsaved text without saving or asking for confirmation', () => {
  const save = vi.fn(async () => {});
  const host = setup(save);
  host.input.value = 'Accidental cancel';
  host.cancelButton.onclick?.();
  expect(host.cancel).toHaveBeenCalledExactlyOnceWith('Accidental cancel');
  expect(save).not.toHaveBeenCalled();
});

it('Escape still asks before discarding dirty text and never returns a recovery draft', () => {
  const host = setup(vi.fn(async () => {}));
  const confirm = vi.fn(() => false);
  Object.assign(host.input, { ownerDocument: { defaultView: { confirm } } });
  host.input.value = 'Unsaved';
  const escape = () =>
    host.input.onkeydown?.({ key: 'Escape', preventDefault: vi.fn(), stopPropagation: vi.fn() });
  escape();
  expect(confirm).toHaveBeenCalledOnce();
  expect(host.cancel).not.toHaveBeenCalled();
  confirm.mockReturnValue(true);
  escape();
  expect(host.cancel).toHaveBeenCalledExactlyOnceWith();
});

it('offers canceled text explicitly and saves it only after restore and Save', async () => {
  const root = new Element();
  const save = vi.fn(async () => {});
  const editor = new InlineSegmentEditor(
    root as unknown as HTMLElement,
    'Original',
    save,
    vi.fn(),
    undefined,
    undefined,
    { text: 'Recovered correction' },
  );
  const input = root.find((item) => item.tag === 'textarea');
  expect(input.value).toBe('Original');
  root.find((item) => item.text === 'Restore').onclick?.();
  expect(input.value).toBe('Recovered correction');
  expect(save).not.toHaveBeenCalled();
  root.find((item) => item.text === 'Save').onclick?.();
  await vi.waitFor(() => expect(save).toHaveBeenCalledExactlyOnceWith('Recovered correction'));
  editor.onunload();
});

it('dismisses only the offer without changing the original text or writing source', () => {
  const root = new Element();
  const save = vi.fn(async () => {});
  const recovery = { text: 'Canceled text' };
  const editor = new InlineSegmentEditor(
    root as unknown as HTMLElement,
    'Original',
    save,
    vi.fn(),
    undefined,
    undefined,
    recovery,
  );
  const input = root.find((item) => item.tag === 'textarea');
  const offer = root.find((item) =>
    item.children.some((child) => child.text === 'Canceled edit available.'),
  );
  input.focus.mockClear();
  root.find((item) => item.attr['aria-label'] === 'Hide draft suggestion').onclick?.();
  expect(offer.remove).toHaveBeenCalledOnce();
  expect(input.focus).toHaveBeenCalledOnce();
  expect(root.find((item) => item.tag === 'textarea').value).toBe('Original');
  expect(save).not.toHaveBeenCalled();
  editor.onunload();
  const reopened = new Element();
  const second = new InlineSegmentEditor(
    reopened as unknown as HTMLElement,
    'Original',
    save,
    vi.fn(),
    undefined,
    undefined,
    recovery,
  );
  reopened.find((item) => item.text === 'Restore').onclick?.();
  expect(reopened.find((item) => item.tag === 'textarea').value).toBe('Canceled text');
  expect(save).not.toHaveBeenCalled();
  second.onunload();
});

it('blocks recovery actions while a save is pending and restores them after failure', async () => {
  const root = new Element();
  let fail: ((error: Error) => void) | undefined;
  const editor = new InlineSegmentEditor(
    root as unknown as HTMLElement,
    'Original',
    () =>
      new Promise<void>((_resolve, reject) => {
        fail = reject;
      }),
    vi.fn(),
    undefined,
    undefined,
    { text: 'Canceled text' },
  );
  const restore = root.find((item) => item.text === 'Restore');
  const remove = root.find((item) => item.attr['aria-label'] === 'Hide draft suggestion');
  root.find((item) => item.text === 'Save').onclick?.();
  expect(restore.disabled).toBe(true);
  expect(remove.disabled).toBe(true);
  restore.onclick?.();
  remove.onclick?.();
  expect(root.find((item) => item.tag === 'textarea').value).toBe('Original');
  fail?.(new Error('Save failed'));
  await vi.waitFor(() => expect(restore.disabled).toBe(false));
  restore.onclick?.();
  expect(root.find((item) => item.tag === 'textarea').value).toBe('Canceled text');
  editor.onunload();
});
