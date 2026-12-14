import { AnnotationConfirmation } from './confirmation';
import { renderAnnotationMarkdown } from './markdown';
import { DEFAULT_CALLOUT, readCallout, writeCallout } from './callout';
import type { CalloutStyle } from './callout';
import { ButtonComponent, Component, Platform, Menu, setIcon } from 'obsidian';
import type { App } from 'obsidian';
import { MovableModal } from '../views/modal-layout';
import { t } from '../i18n';
import type { AnnotationKind } from './reader';
import {
  nearestAllowedPlacement,
  placementAllowed,
  type AnnotationPlacement,
  type PlacementExcerpt,
} from './placement';

/** Retained for reading existing plugin preferences; the editor now uses direct controls. */
export type AnnotationPreviewLayout = 'replace' | 'below' | 'side';

export interface AnnotationEditorContext {
  readonly time: string;
  readonly speaker?: string;
  readonly text: string;
}

export interface AnnotationEditorPlacement {
  readonly placement: AnnotationPlacement;
  readonly excerpt: PlacementExcerpt;
}

function positionLabel(position: AnnotationPlacement['position']): string {
  if (position === 'start') return t('annotations.position.start');
  if (position === 'cursor') return t('annotations.position.cursor');
  if (position === 'selection') return t('annotations.position.selection');
  return t('annotations.position.end');
}

export class AnnotationEditor extends MovableModal {
  private disposePreview?: () => void;
  private disposeLayout?: () => void;
  private text: string;
  private callout: CalloutStyle = DEFAULT_CALLOUT;
  private kind: AnnotationKind;
  private saved = false;
  private confirmation?: AnnotationConfirmation;
  private initialState = '';
  private currentState?: () => string;
  private pending = false;
  private readonly previewComponent = new Component();
  constructor(
    app: App,
    private readonly options: {
      readonly anchor?: () => HTMLElement | null;
      readonly workspace?: HTMLElement;
      readonly text: string;
      readonly kind: AnnotationKind;
      readonly editing: boolean;
      readonly confirmDelete?: boolean;
      readonly context: AnnotationEditorContext;
      readonly path: string;
      readonly placements?: readonly AnnotationEditorPlacement[];
      readonly initialPlacement?: AnnotationPlacement;
      readonly placementChanged?: (kind: AnnotationKind, placement: AnnotationPlacement) => void;
      readonly save: (
        text: string,
        kind: AnnotationKind,
        callout: CalloutStyle,
        placement?: AnnotationPlacement,
      ) => Promise<void>;
      readonly remove?: () => Promise<void>;
      readonly closed: () => void;
    },
  ) {
    super(app);
    this.text = options.text;
    this.kind = options.kind;
    const parsed = options.kind === 'callout' && options.editing ? readCallout(options.text) : null;
    if (parsed) {
      this.text = parsed.text;
      this.callout = parsed.style;
    }
  }
  override onOpen(): void {
    this.setTitle(this.options.editing ? t('annotations.edit') : t('annotations.create'));
    super.onOpen();
    this.previewComponent.load();
    this.contentEl.addClass('ts-annotation-editor');
    this.modalEl.addClass('ts-annotation-editor-modal');
    const closeButton = this.modalEl.querySelector<HTMLElement>(
      '.modal-close-button, .modal-header-button',
    );
    if (closeButton) {
      closeButton.setAttribute('role', 'button');
      closeButton.setAttribute('aria-label', t('annotations.close'));
      closeButton.setAttribute('title', t('annotations.close'));
      closeButton.tabIndex = 0;
      closeButton.onkeydown = (event) => {
        if ((event.key === 'Enter' || event.key === ' ') && !event.metaKey && !event.ctrlKey) {
          event.preventDefault();
          this.close();
        }
      };
    }
    const contextText = [
      this.options.context.time.replace(/[.,]\d+$/, '').replace(/^00:(?=\d{2}:)/, ''),
      this.options.context.speaker,
      this.options.context.text,
    ]
      .filter(Boolean)
      .join(' · ');
    if (contextText)
      this.contentEl.createDiv({
        cls: 'ts-annotation-editor-context-line',
        text: contextText,
        attr: { title: contextText },
      });
    let placement = this.options.initialPlacement;
    const controls = this.contentEl.createDiv({ cls: 'ts-annotation-controls' });
    const formatHost = controls.createDiv({
      cls: 'ts-annotation-icon-group',
      attr: { role: 'group', 'aria-label': t('annotations.format') },
    });
    const placementHost = controls.createDiv({
      cls: 'ts-annotation-icon-group',
      attr: { role: 'group', 'aria-label': t('annotations.position') },
    });
    const calloutFields = this.contentEl.createDiv();
    const iconButton = (
      host: HTMLElement,
      icon: string,
      label: string,
      active: boolean,
      disabled: boolean,
      action: () => void,
    ): HTMLButtonElement => {
      const button = host.createEl('button', {
        cls: 'clickable-icon ts-annotation-choice',
        attr: { type: 'button', title: label, 'aria-label': label, 'aria-pressed': String(active) },
      });
      setIcon(button, icon);
      button.disabled = disabled;
      button.onclick = () => {
        if (!this.pending) action();
      };
      button.onkeydown = (event) => {
        if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
        const buttons = Array.from(
          host.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'),
        );
        const index = buttons.indexOf(button);
        const next =
          event.key === 'Home'
            ? 0
            : event.key === 'End'
              ? buttons.length - 1
              : (index + (event.key === 'ArrowRight' ? 1 : -1) + buttons.length) % buttons.length;
        event.preventDefault();
        buttons[next]?.focus();
        buttons[next]?.click();
      };
      return button;
    };
    const notifyPlacement = (): void => {
      if (placement) this.options.placementChanged?.(this.kind, placement);
    };
    const renderPosition = (): void => {
      placementHost.empty();
      if (!placement || !this.options.placements?.length) {
        placementHost.hidden = true;
        notifyPlacement();
        return;
      }
      placementHost.hidden = false;
      const allowed = this.options.placements.filter((item) =>
        placementAllowed(this.kind, item.placement.position),
      );
      if (!allowed.some((item) => item.placement.position === placement?.position))
        placement = nearestAllowedPlacement(
          this.options.placements.map((item) => item.placement),
          this.kind,
          placement,
        );
      const positions =
        this.kind === 'callout'
          ? (['start', 'end'] as const)
          : ([
              'start',
              'cursor',
              'end',
              ...(allowed.some((item) => item.placement.position === 'selection')
                ? ['selection' as const]
                : []),
            ] as const);
      const icons = {
        start: 'arrow-left-to-line',
        cursor: 'text-cursor',
        end: 'arrow-right-to-line',
        selection: 'text-select',
      };
      for (const position of positions) {
        const chosen = allowed.find((item) => item.placement.position === position);
        const label =
          this.kind === 'callout'
            ? t(position === 'start' ? 'annotations.beforeParagraph' : 'annotations.afterParagraph')
            : positionLabel(position);
        iconButton(
          placementHost,
          icons[position],
          chosen ? label : t('annotations.cursorUnavailable'),
          placement?.position === position,
          !chosen,
          () => {
            if (!chosen) return;
            placement = chosen.placement;
            renderPosition();
          },
        );
      }
      notifyPlacement();
    };
    const renderTypes = (): void => {
      formatHost.empty();
      const types = [
        ['obsidian', 'message-square', t('annotations.obsidian')],
        ['html', 'code', t('annotations.html')],
        ['callout', 'sticky-note', t('annotations.callouts')],
        ['footnote', 'superscript', t('annotations.footnotes')],
      ] as const;
      for (const [kind, icon, label] of types) {
        const disabled = this.options.editing || kind === 'html';
        iconButton(
          formatHost,
          icon,
          disabled && kind !== this.kind
            ? label + ' · ' + t('annotations.formatUnavailable')
            : label,
          this.kind === kind,
          disabled && kind !== this.kind,
          () => {
            if (this.options.editing || kind === 'html') return;
            this.kind = kind;
            calloutFields.hidden = kind !== 'callout';
            renderTypes();
            renderPosition();
            update();
            renderPreview();
          },
        );
      }
    };
    renderTypes();
    calloutFields.hidden = this.kind !== 'callout';
    calloutFields.addClass('ts-annotation-callout-options');
    const calloutTypes = [
      ['note', 'pencil', 'annotations.calloutNote'],
      ['info', 'info', 'annotations.calloutInfo'],
      ['tip', 'lightbulb', 'annotations.calloutTip'],
      ['warning', 'alert-triangle', 'annotations.calloutWarning'],
      ['danger', 'zap', 'annotations.calloutDanger'],
      ['success', 'check', 'annotations.calloutSuccess'],
      ['question', 'help-circle', 'annotations.calloutQuestion'],
    ] as const;
    const type = calloutFields.createEl('button', {
      cls: 'ts-annotation-callout-selector callout',
      attr: { type: 'button', 'aria-label': t('annotations.calloutType'), 'aria-haspopup': 'menu' },
    });
    const renderCalloutType = (): void => {
      const choice = calloutTypes.find(([value]) => value === this.callout.type.toLowerCase());
      type.empty();
      type.dataset.callout = this.callout.type.toLowerCase();
      const label = type.createSpan({ cls: 'callout-title' });
      setIcon(
        label.createSpan({ cls: 'ts-annotation-callout-icon' }),
        choice?.[1] ?? 'sticky-note',
      );
      label.createSpan({ text: choice ? t(choice[2]) : this.callout.type });
      setIcon(label.createSpan({ cls: 'ts-annotation-callout-chevron' }), 'chevron-down');
    };
    renderCalloutType();
    type.onclick = () => {
      if (this.pending) return;
      const menu = new Menu().setUseNativeMenu(false);
      const choices: { value: string; icon: string; label: string }[] = calloutTypes.map(
        ([value, icon, key]) => ({ value, icon, label: t(key) }),
      );
      if (!choices.some(({ value }) => value === this.callout.type.toLowerCase()))
        choices.push({ value: this.callout.type, icon: 'sticky-note', label: this.callout.type });
      for (const { value, icon, label } of choices) {
        const fragment = type.ownerDocument.createDocumentFragment();
        const option = fragment.createSpan({ cls: 'callout ts-annotation-callout-menu-option' });
        option.dataset.callout = value.toLowerCase();
        const title = option.createSpan({ cls: 'callout-title' });
        setIcon(title.createSpan(), icon);
        title.createSpan({ text: label });
        menu.addItem((item) =>
          item
            .setTitle(fragment)
            .setChecked(this.callout.type.toLowerCase() === value.toLowerCase())
            .onClick(() => {
              this.callout = { ...this.callout, type: value };
              renderCalloutType();
              update();
              renderPreview();
            }),
        );
      }
      const rect = type.getBoundingClientRect();
      menu.showAtPosition({ x: rect.left, y: rect.bottom }, type.ownerDocument);
    };
    const title = calloutFields.createEl('input', {
      type: 'text',
      placeholder: t('annotations.calloutTitle'),
      attr: { 'aria-label': t('annotations.calloutTitle') },
    });
    title.value = this.callout.title;
    title.oninput = () => {
      this.callout = { ...this.callout, title: title.value };
      update();
      renderPreview();
    };
    renderPosition();
    const editor = this.contentEl.createDiv({ cls: 'ts-annotation-content-editor' });
    const input = editor.createEl('textarea');
    input.value = this.text;
    input.rows = 3;
    input.setAttribute('aria-label', t('annotations.content'));
    const previewBody = editor.createDiv({ cls: 'ts-annotation-content-preview' });
    previewBody.hidden = true;
    const split = editor.createDiv({ cls: 'ts-annotation-preview-split' });
    const hint = t('annotations.togglePreview');
    const toggle = split.createEl('button', {
      cls: 'clickable-icon',
      attr: { type: 'button', 'aria-label': hint, title: hint, 'aria-pressed': 'false' },
    });
    const belowButton = split.createEl('button', {
      cls: 'clickable-icon',
      attr: {
        type: 'button',
        'aria-label': t('annotations.expandPreview'),
        title: t('annotations.expandPreview'),
        'aria-expanded': 'false',
      },
    });
    setIcon(toggle, 'eye');
    setIcon(belowButton, 'chevron-down');
    let previewLayout: 'edit' | 'replace' | 'below' = 'edit';
    let selection:
      | { start: number; end: number; direction: 'forward' | 'backward' | 'none'; scroll: number }
      | undefined;
    const captureSelection = (): void => {
      if (input.hidden) return;
      selection = {
        start: input.selectionStart,
        end: input.selectionEnd,
        direction: input.selectionDirection,
        scroll: input.scrollTop,
      };
    };
    const restoreSelection = (): void => {
      input.focus({ preventScroll: true });
      if (!selection) return;
      input.setSelectionRange(selection.start, selection.end, selection.direction);
      input.scrollTop = selection.scroll;
    };
    const resizeInput = (): void => {
      if (input.hidden || !input.ownerDocument.defaultView) return;
      input.style.height = 'auto';
      input.style.height = Math.max(140, Math.min(input.scrollHeight, 320)) + 'px';
    };
    const applyPreviewLayout = (): void => {
      const height = input.hidden
        ? previewBody.getBoundingClientRect().height
        : input.getBoundingClientRect().height;
      editor.dataset.previewLayout = previewLayout;
      input.hidden = previewLayout === 'replace';
      previewBody.hidden = previewLayout === 'edit';
      previewBody.style.height = previewLayout === 'replace' ? Math.max(140, height) + 'px' : '';
      previewBody.style.minHeight = '';
      toggle.hidden = previewLayout === 'below';
      toggle.setAttribute('aria-pressed', String(previewLayout === 'replace'));
      const toggleLabel = t(
        previewLayout === 'replace' ? 'annotations.editContent' : 'annotations.togglePreview',
      );
      toggle.setAttribute('aria-label', toggleLabel);
      toggle.setAttribute('title', toggleLabel);
      setIcon(toggle, previewLayout === 'replace' ? 'pencil' : 'eye');
      const below = previewLayout === 'below';
      const belowLabel = t(below ? 'annotations.collapsePreview' : 'annotations.expandPreview');
      belowButton.setAttribute('aria-label', belowLabel);
      belowButton.setAttribute('title', belowLabel);
      belowButton.setAttribute('aria-expanded', String(below));
      setIcon(belowButton, below ? 'chevron-up' : 'chevron-down');
    };
    toggle.onclick = () => {
      captureSelection();
      previewLayout = previewLayout === 'replace' ? 'edit' : 'replace';
      applyPreviewLayout();
      renderPreview();
      if (!input.hidden) restoreSelection();
    };
    belowButton.onclick = () => {
      captureSelection();
      previewLayout = previewLayout === 'below' ? 'edit' : 'below';
      applyPreviewLayout();
      renderPreview();
      restoreSelection();
    };
    const win = editor.ownerDocument.defaultView;
    if (win) {
      let editorWidth = editor.clientWidth;
      const observer = new ResizeObserver(() => {
        applyPreviewLayout();
        if (editorWidth !== editor.clientWidth) {
          editorWidth = editor.clientWidth;
          if (!input.hidden) resizeInput();
        }
      });
      observer.observe(editor);
      this.disposePreview = () => observer.disconnect();
      resizeInput();
    }
    const validation = this.contentEl.createEl('p', {
      cls: 'ts-annotation-error',
      attr: { role: 'alert' },
    });
    const error = this.contentEl.createEl('p', {
      cls: 'ts-annotation-error',
      attr: { role: 'alert' },
    });
    const actionHost = this.contentEl.createDiv();
    actionHost.addClass('ts-annotation-footer');
    const primary = actionHost.createDiv({ cls: 'ts-annotation-primary-actions' });
    this.confirmation = new AnnotationConfirmation(actionHost, input);
    this.currentState = () =>
      JSON.stringify({
        text: this.text,
        kind: this.kind,
        callout: this.kind === 'callout' ? this.callout : null,
        placement,
      });
    this.initialState = this.currentState();
    const run = async (remove = false): Promise<void> => {
      if (this.pending || (!remove && saveButton?.disabled)) return;
      this.pending = true;
      update();
      error.textContent = '';
      try {
        if (remove) await this.options.remove?.();
        else if (placement) await this.options.save(this.text, this.kind, this.callout, placement);
        else await this.options.save(this.text, this.kind, this.callout);
        this.saved = true;
        this.close();
      } catch {
        error.textContent = t('annotations.saveFailed');
      } finally {
        this.pending = false;
        update();
      }
    };
    let saveButton: HTMLButtonElement | null = null;
    new ButtonComponent(primary).setButtonText(t('annotations.cancel')).onClick(() => this.close());
    saveButton = new ButtonComponent(primary)
      .setButtonText(t(this.options.editing ? 'annotations.saveChanges' : 'annotations.add'))
      .setCta()
      .onClick(() => {
        void run();
      }).buttonEl;
    if (this.options.remove) {
      const remove = new ButtonComponent(actionHost).setIcon('trash-2').onClick(() => {
        if (!this.pending)
          this.confirmation?.show('delete', () => {
            void run(true);
          });
      });
      remove.buttonEl.createSpan({ text: t('annotations.deleteAction') });
      remove.buttonEl.addClass('ts-annotation-delete');
      actionHost.prepend(remove.buttonEl);
    }
    const update = (): void => {
      input.disabled = this.pending;
      let invalid = !this.text.trim();
      try {
        if (this.kind === 'callout') writeCallout(this.text, this.callout);
        else if (this.kind === 'obsidian' && this.text.includes('%%')) invalid = true;
        else if (this.kind === 'html' && this.text.includes('--')) invalid = true;
      } catch {
        invalid = true;
      }
      validation.textContent = invalid && this.text.trim() ? t('annotations.delimiter') : '';
      type.disabled = this.pending;
      title.disabled = this.pending;
      if (saveButton) saveButton.disabled = this.pending || invalid;
    };
    this.modalEl.onkeydown = (event) => {
      if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        if (!this.confirmation?.active) void run();
      }
    };
    input.oninput = () => {
      error.textContent = '';
      this.text = input.value;
      resizeInput();
      update();
      renderPreview();
    };
    let previewRevision = 0;
    const renderPreview = (): void => {
      const revision = ++previewRevision;
      if (previewLayout === 'edit') return;
      const renderHost = previewBody.ownerDocument.createElement('div');
      let markdown: string;
      try {
        markdown = this.kind === 'callout' ? writeCallout(this.text, this.callout) : this.text;
      } catch {
        previewBody.empty();
        return;
      }
      void renderAnnotationMarkdown(
        this.app,
        markdown,
        renderHost,
        this.options.path,
        this.previewComponent,
      )
        .then(() => {
          if (revision === previewRevision && previewLayout !== 'edit')
            previewBody.replaceChildren(renderHost);
        })
        .catch(() => {
          if (revision !== previewRevision) return;
          error.textContent = t('annotations.previewFailed');
        });
    };

    update();
    this.mountAdaptiveLayout();
    input.focus({ preventScroll: true });
    if (this.options.confirmDelete)
      this.confirmation.show('delete', () => {
        void run(true);
      });
  }
  private mountAdaptiveLayout(): void {
    const workspace = this.options.workspace;
    const win = workspace?.ownerDocument.defaultView;
    if (!workspace || !win) return;
    const container = this.modalEl.parentElement;
    container?.addClass('ts-annotation-adaptive-container');
    this.modalEl.addClass('ts-annotation-adaptive');
    const layout = (): void => {
      const bounds = workspace.getBoundingClientRect();
      const viewport = win.visualViewport;
      const left = Math.max(8, bounds.left);
      const right = Math.min(win.innerWidth - 8, bounds.right);
      const top = Math.max(8, bounds.top, viewport?.offsetTop ?? 0);
      const bottom =
        Math.min(
          bounds.bottom,
          (viewport?.offsetTop ?? 0) + (viewport?.height ?? win.innerHeight),
        ) - 8;
      const anchor = this.options.anchor?.()?.getBoundingClientRect();
      const sheet = Platform.isMobile || right - left < 480;
      this.modalEl.dataset.presentation = sheet ? 'sheet' : 'popover';
      const width = Math.max(0, Math.min(sheet ? right - left : 500, right - left));
      this.modalEl.style.width = `${width}px`;
      this.modalEl.style.maxHeight = `${Math.max(0, bottom - top)}px`;
      const height = Math.min(this.modalEl.getBoundingClientRect().height, bottom - top);
      const below = anchor ? bottom - anchor.bottom - 8 : 0;
      const above = anchor ? anchor.top - top - 8 : 0;
      const y = sheet
        ? bottom - height
        : anchor && above > below && below < height
          ? anchor.top - height - 8
          : (anchor?.bottom ?? top) + 8;
      this.modalEl.style.setProperty(
        '--ts-chapter-left',
        `${Math.max(left, Math.min(anchor?.left ?? left, right - width))}px`,
      );
      this.modalEl.style.setProperty(
        '--ts-chapter-top',
        `${Math.max(top, Math.min(y, bottom - height))}px`,
      );
    };
    const keepPosition = (): void => {
      const viewport = win.visualViewport;
      const bounds = workspace.getBoundingClientRect();
      const bottom =
        Math.min(
          bounds.bottom,
          (viewport?.offsetTop ?? 0) + (viewport?.height ?? win.innerHeight),
        ) - 8;
      const top = Math.max(8, bounds.top, viewport?.offsetTop ?? 0);
      const rect = this.modalEl.getBoundingClientRect();
      this.modalEl.style.setProperty(
        '--ts-chapter-top',
        Math.max(top, Math.min(rect.top, bottom - rect.height)) + 'px',
      );
    };
    const observer = new ResizeObserver(keepPosition);
    observer.observe(workspace);
    observer.observe(this.modalEl);
    win.addEventListener('resize', layout);
    workspace.addEventListener('scroll', layout, true);
    win.visualViewport?.addEventListener('resize', layout);
    win.visualViewport?.addEventListener('scroll', layout);
    layout();
    this.disposeLayout = () => {
      observer.disconnect();
      win.removeEventListener('resize', layout);
      workspace.removeEventListener('scroll', layout, true);
      win.visualViewport?.removeEventListener('resize', layout);
      win.visualViewport?.removeEventListener('scroll', layout);
      container?.removeClass('ts-annotation-adaptive-container');
    };
  }
  override close(): void {
    if (this.pending && !this.saved) return;
    if (this.confirmation?.active) {
      this.confirmation.cancel();
      return;
    }
    if (!this.saved && this.currentState?.() !== this.initialState) {
      this.confirmation?.show('discard', () => {
        this.saved = true;
        this.close();
      });
      return;
    }
    super.close();
  }
  override onClose(): void {
    this.confirmation?.dismiss(false);
    this.disposeLayout?.();
    this.disposePreview?.();
    this.previewComponent.unload();
    super.onClose();
    this.options.closed();
  }
}
