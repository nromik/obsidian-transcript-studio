import { ButtonComponent, setIcon } from 'obsidian';
import { t } from '../i18n';

/** A local layer: positioning and scrolling are bounded by the editor, never the workspace. */
export class AnnotationConfirmation {
  private layer: HTMLElement | undefined;
  private restoreFocus?: HTMLElement;
  private release: (() => void) | undefined;

  constructor(
    private readonly parent: HTMLElement,
    private readonly fallbackFocus: HTMLElement,
  ) {}

  get active(): boolean {
    return !!this.layer;
  }

  show(kind: 'delete' | 'discard', accept: () => void): void {
    if (this.active) return;
    const doc = this.parent.ownerDocument;
    const focused = doc.activeElement;
    this.restoreFocus =
      kind === 'delete' && focused instanceof HTMLElement ? focused : this.fallbackFocus;
    const siblings = Array.from(this.parent.children).filter(
      (child): child is HTMLElement => child instanceof HTMLElement,
    );
    const inert = siblings.map((child) => child.inert);
    siblings.forEach((child) => {
      child.inert = true;
    });
    const layer = this.parent.createDiv({ cls: 'ts-annotation-confirmation-layer' });
    this.layer = layer;
    const card = layer.createDiv({
      cls: 'ts-annotation-confirmation',
      attr: {
        role: 'alertdialog',
        'aria-label': t(kind === 'delete' ? 'annotations.confirmDelete' : 'annotations.discard'),
        'aria-description': t(
          kind === 'delete' ? 'annotations.deleteDescription' : 'annotations.discardDescription',
        ),
      },
    });
    card.dataset.kind = kind;
    const row = card.createDiv({ cls: 'ts-annotation-confirmation-message' });
    const icon = row.createSpan({
      cls: 'ts-annotation-confirmation-icon',
      attr: { 'aria-hidden': 'true' },
    });
    setIcon(icon, kind === 'delete' ? 'trash-2' : 'alert-triangle');
    const copy = row.createDiv();
    copy.createEl('strong', {
      text: t(kind === 'delete' ? 'annotations.confirmDelete' : 'annotations.discard'),
    });
    const actions = card.createDiv({ cls: 'ts-annotation-confirmation-actions' });
    const safe = new ButtonComponent(actions)
      .setButtonText(t(kind === 'delete' ? 'annotations.cancel' : 'annotations.keepEditing'))
      .onClick(() => this.cancel());
    const destructive = new ButtonComponent(actions)
      .setButtonText(
        t(kind === 'delete' ? 'annotations.deleteAction' : 'annotations.discardAction'),
      )
      .setWarning()
      .onClick(() => {
        this.dismiss(false);
        accept();
      });
    const keydown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopImmediatePropagation();
        this.cancel();
      } else if (event.key === 'Enter') {
        event.preventDefault();
        event.stopImmediatePropagation();
      } else if (event.key === 'Tab') {
        event.preventDefault();
        (doc.activeElement === safe.buttonEl ? destructive : safe).buttonEl.focus();
      }
    };
    doc.addEventListener('keydown', keydown, true);
    this.release = () => {
      doc.removeEventListener('keydown', keydown, true);
      siblings.forEach((child, index) => {
        child.inert = inert[index] ?? false;
      });
    };
    safe.buttonEl.focus({ preventScroll: true });
  }

  cancel(): void {
    this.dismiss(true);
  }

  dismiss(restore: boolean): void {
    if (!this.layer) return;
    this.layer.remove();
    this.layer = undefined;
    this.release?.();
    this.release = undefined;
    if (restore) {
      const target = this.restoreFocus?.isConnected ? this.restoreFocus : this.fallbackFocus;
      target.focus({ preventScroll: true });
    }
  }
}
