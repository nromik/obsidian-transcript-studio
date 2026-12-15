import { afterEach, expect, it, vi } from 'vitest';
import type { App } from 'obsidian';

const host = vi.hoisted(() => {
  class Element {
    namespaceURI = 'http://www.w3.org/1999/xhtml';
    ownerDocument = {
      activeElement: null,
      createElement: () => new Element(),
      createDocumentFragment: () => new Element(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    };
    instanceOf(type: typeof Element): boolean {
      return this instanceof type;
    }
    setCssStyles(properties: Record<string, string>): void {
      Object.assign(this.style, properties);
    }
    setCssProps(properties: Record<string, string>): void {
      Object.assign(this.style, properties);
    }
    inert = false;
    remove(): void {}
    tag = '';
    children: Element[] = [];
    value = '';
    disabled = false;
    hidden = false;
    textContent = '';
    attributes: Record<string, string> = {};
    onclick?: (event: { shiftKey: boolean }) => void;
    style: Record<string, string> = {};
    clientWidth = 500;
    selectionStart = 0;
    selectionEnd = 0;
    selectionDirection = 'none';
    scrollTop = 0;
    setSelectionRange = vi.fn();
    getBoundingClientRect(): { height: number } {
      return { height: 96 };
    }
    querySelectorAll(): Element[] {
      return [];
    }
    replaceChildren(...children: Element[]): void {
      this.children = children;
    }
    dataset: Record<string, string> = {};
    oninput: (() => void) | null = null;
    onkeydown:
      | ((event: {
          key: string;
          metaKey: boolean;
          ctrlKey: boolean;
          preventDefault: () => void;
        }) => void)
      | null = null;
    ontoggle: (() => void) | null = null;
    open = false;
    createEl(tag: string, options?: unknown): Element {
      void tag;
      const attrs = (options as { attr?: Record<string, string> } | undefined)?.attr;
      const el = new Element();
      el.tag = tag;
      el.attributes = attrs ?? {};
      el.textContent = (options as { text?: string } | undefined)?.text ?? '';
      el.value = (options as { value?: string } | undefined)?.value ?? '';
      this.children.push(el);
      return el;
    }
    createDiv(options?: unknown): Element {
      return this.createEl('div', options);
    }
    createSpan(options?: unknown): Element {
      return this.createEl('span', options);
    }
    classes = new Set<string>();
    addClass(...names: string[]): void {
      names.forEach((name) => this.classes.add(name));
    }
    removeClass(...names: string[]): void {
      names.forEach((name) => this.classes.delete(name));
    }
    setAttribute(name: string, value: string): void {
      this.attributes[name] = value;
    }
    prepend(): void {}
    empty(): void {
      this.children = [];
    }
    focus(): void {}
    querySelector(): Element | null {
      return null;
    }
  }
  const controls: {
    name: string;
    label: string;
    buttonEl: Element;
    options: Record<string, string>;
    value: string;
    change?: (value: string) => void;
    click?: () => void;
  }[] = [];
  class Setting {
    name = '';
    constructor(readonly el: unknown) {}
    setName(value: string): this {
      this.name = value;
      return this;
    }
    addDropdown(callback: (control: unknown) => void): this {
      return this.add(callback);
    }
    addText(callback: (control: unknown) => void): this {
      return this.add(callback);
    }
    addButton(callback: (control: unknown) => void): this {
      return this.add(callback);
    }
    add(callback: (control: unknown) => void): this {
      const entry: (typeof controls)[number] = {
        name: this.name,
        label: '',
        buttonEl: new Element(),
        options: {},
        value: '',
      };
      controls.push(entry);
      const control = {
        buttonEl: entry.buttonEl,
        addOptions: (options: Record<string, string>) => {
          entry.options = options;
          return control;
        },
        setValue: (value: string) => {
          entry.value = value;
          return control;
        },
        setDisabled: () => control,
        setCta: () => control,
        setWarning: () => control,
        setButtonText: (value: string) => {
          entry.label = value;
          return control;
        },
        onChange: (action: (value: string) => void) => {
          entry.change = action;
          return control;
        },
        onClick: (action: () => void) => {
          entry.click = action;
          return control;
        },
      };
      callback(control);
      return this;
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
    open(): void {
      this.onOpen();
    }
  }
  class ButtonComponent {
    buttonEl = new Element();
    entry = {
      name: '',
      label: '',
      buttonEl: this.buttonEl,
      options: {},
      value: '',
      click: () => {},
    };
    constructor(_host: unknown) {
      void _host;
      controls.push(this.entry);
    }
    setButtonText(text: string): this {
      this.entry.label = text;
      return this;
    }
    setCta(): this {
      return this;
    }
    setIcon(): this {
      return this;
    }
    setWarning(): this {
      return this;
    }
    onClick(action: () => void): this {
      this.entry.click = action;
      return this;
    }
  }
  const menuItems: { title: string; checked: boolean; click: () => void }[] = [];
  class Menu {
    addItem(callback: (item: unknown) => void): this {
      const entry = { title: '', checked: false, click: () => {} };
      const item = {
        setTitle(title: string) {
          entry.title = title;
          return item;
        },
        setChecked(checked: boolean) {
          entry.checked = checked;
          return item;
        },
        onClick(click: () => void) {
          entry.click = click;
          return item;
        },
      };
      callback(item);
      menuItems.push(entry);
      return this;
    }
    setUseNativeMenu(): this {
      return this;
    }
    showAtMouseEvent(): void {}
    showAtPosition(): void {}
  }
  return {
    Menu,
    menuItems,
    Element,
    ButtonComponent,
    controls,
    Setting,
    Modal,
    render: vi.fn().mockResolvedValue(undefined),
  };
});
vi.mock('obsidian', () => ({
  requireApiVersion: () => false,
  Menu: host.Menu,
  ButtonComponent: host.ButtonComponent,
  setIcon: vi.fn(),
  Setting: host.Setting,
  Component: class {
    load(): void {}
    unload(): void {}
  },
  MarkdownRenderer: { render: host.render },
}));
vi.mock('../src/views/modal-layout', () => ({ MovableModal: host.Modal }));
import { AnnotationEditor } from '../src/annotations/editor';
import { AnnotationConfirmation } from '../src/annotations/confirmation';

afterEach(() => {
  vi.unstubAllGlobals();
  host.controls.length = 0;
  host.menuItems.length = 0;
  vi.clearAllMocks();
});

function setup(
  save = vi.fn().mockResolvedValue(undefined),
  text = '',
  withPlacements = false,
  remove?: () => Promise<void>,
  kind: 'obsidian' | 'callout' | 'html' | 'footnote' = 'obsidian',
  editing = false,
) {
  vi.stubGlobal('HTMLElement', host.Element);
  vi.stubGlobal('createDiv', () => new host.Element());
  vi.stubGlobal('createFragment', () => new host.Element());
  const closed = vi.fn();
  const placementChanged = vi.fn();
  const placements = [
    { position: 'start' as const, offset: 8 },
    { position: 'cursor' as const, offset: 12 },
    {
      position: 'selection' as const,
      offset: 15,
      target: { start: 12, end: 15, text: 'two' },
    },
    { position: 'end' as const, offset: 20 },
  ];
  const modal = new AnnotationEditor({} as App, {
    text,
    kind,
    editing,
    context: { time: '00:00', text: 'Transcript text' },
    path: 'test.md',
    ...(withPlacements
      ? {
          placements: placements.map((placement) => ({
            placement,
            excerpt: {
              before: 'One ',
              target: placement.target?.text ?? '',
              after: ' three',
              point: !placement.target,
            },
          })),
          initialPlacement: placements[1],
          placementChanged,
        }
      : {}),
    save,
    ...(remove ? { remove } : {}),
    closed,
  });
  modal.onOpen();
  const input = (
    modal.contentEl as unknown as InstanceType<typeof host.Modal>['contentEl']
  ).children
    .flatMap((child) => [child, ...child.children])
    .find((child) => child.tag === 'textarea');
  if (!input) throw new Error('missing textarea');
  type MockElement = InstanceType<typeof host.Modal>['contentEl'];
  const elements = (element: MockElement): MockElement[] => [
    element,
    ...element.children.flatMap(elements),
  ];
  const choice = (label: string) =>
    elements(modal.contentEl as unknown as MockElement).find(
      (element) => element.attributes['aria-label'] === label,
    );
  const all = () => elements(modal.contentEl as unknown as MockElement);
  return { modal, input, save, closed, placementChanged, choice, all };
}
it('shows and saves multiline comment text without storage escapes', async () => {
  const save = vi.fn().mockResolvedValue(undefined);
  const { input } = setup(save, 'line one\n\nline two with C:\\notes');
  expect(input.value).toBe('line one\n\nline two with C:\\notes');
  host.controls
    .find((control) => ['Save changes', 'Add annotation'].includes(control.label))
    ?.click?.();
  await vi.waitFor(() =>
    expect(save).toHaveBeenCalledWith('line one\n\nline two with C:\\notes', 'obsidian', {
      type: 'note',
      title: '',
      fold: '',
    }),
  );
});
it('keeps text when switching annotation format and disables empty saves', async () => {
  const { input, save, choice } = setup();
  const button = host.controls.find((control) =>
    ['Save changes', 'Add annotation'].includes(control.label),
  );
  expect(button?.buttonEl.disabled).toBe(true);
  input.value = 'draft';
  input.oninput?.();
  choice('Callouts')?.onclick?.({ shiftKey: false });
  expect(input.value).toBe('draft');
  expect(button?.buttonEl.disabled).toBe(false);
  button?.click?.();
  await vi.waitFor(() =>
    expect(save).toHaveBeenCalledWith('draft', 'callout', { type: 'note', title: '', fold: '' }),
  );
});
it('retains the open draft after a failed save and allows retry', async () => {
  const save = vi.fn().mockRejectedValueOnce(new Error('stale')).mockResolvedValueOnce(undefined);
  const { input, closed } = setup(save);
  input.value = 'keep me';
  input.oninput?.();
  const button = host.controls.find((control) =>
    ['Save changes', 'Add annotation'].includes(control.label),
  );
  button?.click?.();
  await vi.waitFor(() => expect(input.disabled).toBe(false));
  expect(input.value).toBe('keep me');
  expect(closed).not.toHaveBeenCalled();
  button?.click?.();
  await vi.waitFor(() => expect(closed).toHaveBeenCalledOnce());
  expect(save).toHaveBeenCalledTimes(2);
});

it('creates HTML comments at the selected placement and validates delimiters after format changes', async () => {
  const { input, save, choice, placementChanged } = setup(
    vi.fn().mockResolvedValue(undefined),
    '',
    true,
  );
  const button = host.controls.find((control) => control.label === 'Add annotation');
  const html = choice('HTML comments');
  expect(html).toBeDefined();
  expect(html?.disabled).toBe(false);
  html?.onclick?.({ shiftKey: false });
  expect(button?.buttonEl.disabled).toBe(true);
  choice('Selected text')?.onclick?.({ shiftKey: false });
  expect(placementChanged).toHaveBeenLastCalledWith(
    'html',
    expect.objectContaining({ position: 'selection' }),
  );
  input.value = 'invalid--comment';
  input.oninput?.();
  expect(button?.buttonEl.disabled).toBe(true);
  choice('Obsidian comments')?.onclick?.({ shiftKey: false });
  expect(input.value).toBe('invalid--comment');
  expect(button?.buttonEl.disabled).toBe(false);
  choice('HTML comments')?.onclick?.({ shiftKey: false });
  expect(button?.buttonEl.disabled).toBe(true);
  input.value = 'Review **this**\nNext line';
  input.oninput?.();
  expect(button?.buttonEl.disabled).toBe(false);
  button?.click?.();
  await vi.waitFor(() =>
    expect(save).toHaveBeenCalledWith(
      input.value,
      'html',
      { type: 'note', title: '', fold: '' },
      { position: 'selection', offset: 15, target: { start: 12, end: 15, text: 'two' } },
    ),
  );
});

it('filters unsafe callout positions, updates placement and saves it', async () => {
  const { input, save, placementChanged, choice } = setup(
    vi.fn().mockResolvedValue(undefined),
    '',
    true,
  );
  expect(placementChanged).toHaveBeenLastCalledWith(
    'obsidian',
    expect.objectContaining({ position: 'cursor' }),
  );
  choice('Callouts')?.onclick?.({ shiftKey: false });
  expect(choice('Before paragraph')).toBeDefined();
  expect(choice('After paragraph')).toBeDefined();
  expect(choice('Cursor')).toBeUndefined();
  expect(placementChanged).toHaveBeenLastCalledWith(
    'callout',
    expect.objectContaining({ position: 'start' }),
  );
  choice('After paragraph')?.onclick?.({ shiftKey: false });
  input.value = 'Block note';
  input.oninput?.();
  host.controls
    .find((control) => ['Save changes', 'Add annotation'].includes(control.label))
    ?.click?.();
  await vi.waitFor(() =>
    expect(save).toHaveBeenCalledWith(
      'Block note',
      'callout',
      { type: 'note', title: '', fold: '' },
      expect.objectContaining({ position: 'end' }),
    ),
  );
});

it('confirms dirty dismissal inline and discards without saving', () => {
  const { modal, input, closed, save, all } = setup();
  input.value = 'draft';
  input.oninput?.();
  modal.close();
  expect(closed).not.toHaveBeenCalled();
  const footer = all().find((element) => element.classes.has('is-confirming'));
  expect(footer).toBeDefined();
  host.controls.find((control) => control.label === 'Keep editing')?.click?.();
  expect(input.value).toBe('draft');
  expect(footer?.classes.has('is-confirming')).toBe(false);
  modal.close();
  host.controls.find((control) => control.label === 'Discard')?.click?.();
  expect(closed).toHaveBeenCalledOnce();
  expect(save).not.toHaveBeenCalled();
});
it('closes immediately when text is unchanged or reverted', () => {
  const { modal, input, closed } = setup(undefined, 'original');
  input.value = 'edited';
  input.oninput?.();
  input.value = 'original';
  input.oninput?.();
  modal.close();
  expect(closed).toHaveBeenCalledOnce();
});

it('cancels local deletion without losing a draft, then removes only through its callback', async () => {
  const remove = vi.fn().mockResolvedValue(undefined);
  const { input, save, closed } = setup(undefined, 'original', false, remove);
  input.value = 'draft';
  input.oninput?.();
  host.controls
    .find((control) => control.buttonEl.children.some((child) => child.textContent === 'Delete'))
    ?.click?.();
  host.controls
    .filter((control) => control.label === 'Cancel')
    .at(-1)
    ?.click?.();
  expect(input.value).toBe('draft');
  expect(remove).not.toHaveBeenCalled();
  host.controls
    .find((control) => control.buttonEl.children.some((child) => child.textContent === 'Delete'))
    ?.click?.();
  host.controls
    .filter((control) => control.label === 'Delete')
    .at(-1)
    ?.click?.();
  await vi.waitFor(() => expect(closed).toHaveBeenCalledOnce());
  expect(remove).toHaveBeenCalledOnce();
  expect(save).not.toHaveBeenCalled();
});

it('replaces the editor without losing selection or scroll', () => {
  const { input, choice, all, save } = setup(undefined, 'Markdown **draft**');
  const toggle = choice('Toggle preview');
  input.selectionStart = 2;
  input.selectionEnd = 8;
  input.scrollTop = 12;
  toggle?.onclick?.({ shiftKey: false });
  expect(input.hidden).toBe(true);
  expect(toggle?.attributes['aria-label']).toBe('Edit annotation text');
  expect(all().some((element) => element.dataset.previewLayout === 'replace')).toBe(true);
  const preview = all().find((element) => element.style.height === '140px');
  expect(preview?.hidden).toBe(false);
  toggle?.onclick?.({ shiftKey: false });
  expect(input.hidden).toBe(false);
  expect(input.setSelectionRange).toHaveBeenLastCalledWith(2, 8, 'none');
  expect(input.scrollTop).toBe(12);
  expect(preview?.style.height).toBe('');
  expect(preview?.style.minHeight).toBe('');
  expect(save).not.toHaveBeenCalled();
});

it('opens live preview below directly and leaves only its collapse control visible', async () => {
  const { input, choice, all, save } = setup(undefined, 'Markdown **draft**');
  const eye = choice('Toggle preview');
  const arrow = choice('Show preview below');
  expect(eye?.hidden).toBe(false);
  expect(arrow?.attributes['aria-haspopup']).toBeUndefined();
  arrow?.onclick?.({ shiftKey: false });
  expect(input.hidden).toBe(false);
  expect(eye?.hidden).toBe(true);
  expect(arrow?.attributes['aria-expanded']).toBe('true');
  expect(arrow?.attributes['aria-label']).toBe('Hide preview below');
  expect(all().some((element) => element.dataset.previewLayout === 'below')).toBe(true);
  expect(host.menuItems).toHaveLength(0);
  input.value = 'Updated draft';
  input.oninput?.();
  await vi.waitFor(() =>
    expect(host.render).toHaveBeenLastCalledWith(
      expect.anything(),
      'Updated draft',
      expect.anything(),
      'test.md',
      expect.anything(),
    ),
  );
  arrow?.onclick?.({ shiftKey: false });
  expect(eye?.hidden).toBe(false);
  expect(arrow?.attributes['aria-expanded']).toBe('false');
  expect(arrow?.attributes['aria-label']).toBe('Show preview below');
  expect(input.value).toBe('Updated draft');
  expect(all().some((element) => element.dataset.previewLayout === 'edit')).toBe(true);
  expect(save).not.toHaveBeenCalled();
});

it('switches from replacement preview to preview below without losing the draft', () => {
  const { input, choice } = setup(undefined, 'draft');
  const eye = choice('Toggle preview');
  const arrow = choice('Show preview below');
  eye?.onclick?.({ shiftKey: false });
  expect(input.hidden).toBe(true);
  arrow?.onclick?.({ shiftKey: false });
  expect(input.hidden).toBe(false);
  expect(input.value).toBe('draft');
  expect(eye?.hidden).toBe(true);
  arrow?.onclick?.({ shiftKey: false });
  expect(eye?.hidden).toBe(false);
  eye?.onclick?.({ shiftKey: false });
  expect(input.hidden).toBe(true);
});

it('loads callout fields and renders the current type, title and body on every change', async () => {
  const { choice, all, input, save } = setup(
    undefined,
    '> [!warning]- Original\n> комент',
    false,
    undefined,
    'callout',
    true,
  );
  expect(input.value).toBe('комент');
  const title = choice('Title (optional)');
  expect(title?.value).toBe('Original');
  const selector = choice('Callout type');
  expect(selector?.dataset.callout).toBe('warning');
  if (!title) throw new Error('missing title');
  title.value = 'title';
  title?.oninput?.();
  choice('Toggle preview')?.onclick?.({ shiftKey: false });
  await vi.waitFor(() =>
    expect(host.render).toHaveBeenLastCalledWith(
      expect.anything(),
      '> [!warning]- title\n> комент',
      expect.anything(),
      'test.md',
      expect.anything(),
    ),
  );
  expect(
    all()
      .filter((el) => el.attributes.role === 'alert')
      .every((el) => !el.textContent),
  ).toBe(true);
  expect(save).not.toHaveBeenCalled();
});

it('rejects closing delimiters per format and revalidates on switching formats', () => {
  const { input, choice } = setup(undefined, 'bad %% delimiter');
  const button = host.controls.find((control) => control.label === 'Add annotation');
  expect(button?.buttonEl.disabled).toBe(true);
  choice('Callouts')?.onclick?.({ shiftKey: false });
  expect(button?.buttonEl.disabled).toBe(false);
  choice('Obsidian comments')?.onclick?.({ shiftKey: false });
  expect(button?.buttonEl.disabled).toBe(true);
  input.value = 'valid';
  input.oninput?.();
  expect(button?.buttonEl.disabled).toBe(false);
});

it('retains the write failure message after re-enabling the editor', async () => {
  const save = vi.fn().mockRejectedValue(new Error('write failed'));
  const { all, input } = setup(save, 'draft');
  host.controls.find((control) => control.label === 'Add annotation')?.click?.();
  await vi.waitFor(() => expect(save).toHaveBeenCalledOnce());
  await vi.waitFor(() => expect(input.disabled).toBe(false));
  expect(
    all().some((el) => el.attributes.role === 'alert' && el.textContent.includes('Could not')),
  ).toBe(true);
});

it('saves with the keyboard shortcut', async () => {
  const { modal, save } = setup(undefined, 'draft');
  const keydown = (modal.modalEl as unknown as InstanceType<typeof host.Element>).onkeydown;
  keydown?.({ key: 'Enter', metaKey: true, ctrlKey: false, preventDefault: vi.fn() });
  await vi.waitFor(() => expect(save).toHaveBeenCalledOnce());
});

it('preserves an existing custom callout type and fold flag when saving', async () => {
  const { save } = setup(
    undefined,
    '> [!my-custom]+ title\n> body',
    false,
    undefined,
    'callout',
    true,
  );
  host.controls.find((control) => control.label === 'Save changes')?.click?.();
  await vi.waitFor(() =>
    expect(save).toHaveBeenCalledWith('body', 'callout', {
      type: 'my-custom',
      title: 'title',
      fold: '+',
    }),
  );
});

it('blocks the save shortcut while the local destructive confirmation is active', () => {
  const { modal, save } = setup(undefined, 'draft', false, vi.fn().mockResolvedValue(undefined));
  host.controls
    .find((control) => control.buttonEl.children.some((child) => child.textContent === 'Delete'))
    ?.click?.();
  const keydown = (modal.modalEl as unknown as InstanceType<typeof host.Element>).onkeydown;
  keydown?.({ key: 'Enter', metaKey: true, ctrlKey: false, preventDefault: vi.fn() });
  expect(save).not.toHaveBeenCalled();
});

it('restores foreign-realm HTML focus and preserves sibling inert states without treating SVG as HTML', () => {
  const parent = new host.Element();
  const fallback = new host.Element();
  const focused = {
    namespaceURI: 'http://www.w3.org/1999/xhtml',
    isConnected: true,
    focus: vi.fn(),
  };
  Object.assign(parent.ownerDocument, { activeElement: focused });
  const html = new host.Element();
  const inertHtml = new host.Element();
  inertHtml.inert = true;
  const svg = new host.Element();
  svg.namespaceURI = 'http://www.w3.org/2000/svg';
  parent.children.push(html, inertHtml, svg);
  const confirmation = new AnnotationConfirmation(
    parent as unknown as HTMLElement,
    fallback as unknown as HTMLElement,
  );
  confirmation.show('delete', vi.fn());
  expect(html.inert).toBe(true);
  expect(inertHtml.inert).toBe(true);
  expect(svg.inert).toBe(false);
  confirmation.cancel();
  expect(html.inert).toBe(false);
  expect(inertHtml.inert).toBe(true);
  expect(svg.inert).toBe(false);
  expect(focused.focus).toHaveBeenCalledWith({ preventScroll: true });
});
