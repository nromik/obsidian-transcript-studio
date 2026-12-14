import { renderAnnotationMarkdown } from './markdown';
import { renderAnnotationMetadata } from './metadata-view';
import { Component, Platform, setIcon } from 'obsidian';
import type { App } from 'obsidian';
import { MovableModal, enableModalMovement } from '../views/modal-layout';
import { t } from '../i18n';
import type { Annotation } from './reader';

const activePreviews = new WeakMap<Document, { marker: HTMLElement; close: () => void }>();

export function showAnnotationPreview(
  app: App,
  marker: HTMLElement,
  notes: readonly Annotation[],
  path: string,
  parent: Component,
  edit?: (note: Annotation) => void,
): void {
  const document = marker.ownerDocument;
  const keyboardOpen = marker.matches(':focus-visible');
  const existing = activePreviews.get(document);
  if (existing) {
    existing.close();
    if (existing.marker === marker) return;
  }
  const lifecycle = parent.addChild(new Component());
  const preview = document.createElement('div');
  preview.className = 'transcript-studio ts-annotation-preview';
  const nativePopover = !Platform.isMobile && typeof preview.showPopover === 'function';
  let modal: MovableModal | null = null;
  let closed = false;
  const close = (): void => {
    if (closed) return;
    closed = true;
    activePreviews.delete(document);
    modal?.close();
    parent.removeChild(lifecycle);
    marker.setAttribute('aria-expanded', 'false');
    if (marker.isConnected) marker.focus({ preventScroll: true });
  };
  activePreviews.set(document, { marker, close });
  lifecycle.register(() => {
    if (activePreviews.get(document)?.marker === marker) activePreviews.delete(document);
  });
  let host: HTMLElement;
  if (nativePopover) {
    preview.setAttribute('popover', 'auto');
    preview.setAttribute('role', 'dialog');
    preview.setAttribute('aria-label', t('annotations.preview'));
    (marker.closest('.transcript-studio') ?? document.body).append(preview);
    host = preview;
    lifecycle.register(() => preview.remove());
  } else {
    modal = new MovableModal(app);
    modal.setTitle(t('annotations.preview'));
    modal.modalEl.setAttribute('aria-label', t('annotations.preview'));
    modal.modalEl.addClass('ts-annotation-preview-modal');
    const onClose = modal.onClose.bind(modal);
    modal.onClose = () => {
      onClose();
      close();
    };
    lifecycle.register(() => {
      if (!closed) {
        closed = true;
        modal?.close();
      }
    });
    modal.open();
    host = modal.contentEl;
  }
  const surface = modal?.modalEl ?? preview;
  host.addClass('ts-annotation-preview-content');
  lifecycle.registerDomEvent(host, 'click', (event) => event.stopPropagation());
  lifecycle.registerDomEvent(host, 'keydown', (event) => {
    event.stopPropagation();
    if (event.key === 'Escape') {
      event.preventDefault();
      close();
    }
  });
  let dismiss: HTMLButtonElement | undefined;
  for (const [index, note] of notes.entries()) {
    const article = host.createEl('article', { cls: 'ts-annotation-preview-row' });
    const header = article.createDiv({ cls: 'ts-annotation-preview-header' });
    const metadataHost = header.createDiv({ cls: 'ts-annotation-preview-meta' });
    if (!renderAnnotationMetadata(metadataHost, note, lifecycle)) metadataHost.remove();
    const actions = header.createDiv({ cls: 'ts-annotation-preview-actions' });
    lifecycle.registerDomEvent(actions, 'pointerdown', (event) => event.stopPropagation());
    if (index === 0) {
      header.addClass('is-draggable');
      lifecycle.register(enableModalMovement(surface, header));
      header.setAttribute(
        'aria-label',
        t('modalLayout.dragToMoveOrUseArrowKeys', { title: t('annotations.preview') }),
      );
    }
    const body = article.createDiv({ cls: 'ts-annotation-preview-text' });
    void renderAnnotationMarkdown(app, note.text, body, path, lifecycle).catch(() =>
      body.setText(t('annotations.previewFailed')),
    );
    if (edit) {
      const button = actions.createEl('button', {
        cls: 'clickable-icon ts-annotation-preview-edit',
        attr: {
          type: 'button',
          'aria-label': t('annotations.edit'),
          title: t('annotations.edit'),
        },
      });
      setIcon(button, 'pencil');
      lifecycle.registerDomEvent(button, 'click', () => {
        close();
        edit(note);
      });
    }
    if (index === 0) {
      dismiss = actions.createEl('button', {
        cls: 'clickable-icon ts-annotation-preview-close',
        attr: {
          type: 'button',
          'aria-label': t('annotations.closePreview'),
          title: t('annotations.closePreview'),
        },
      });
      setIcon(dismiss, 'x');
      lifecycle.registerDomEvent(dismiss, 'click', close);
    }
  }
  if (nativePopover) {
    const position = (): void => {
      const win = document.defaultView;
      if (!win) return;
      const anchor = marker.getBoundingClientRect();
      const bounds = preview.getBoundingClientRect();
      const left = Math.max(8, Math.min(anchor.left, win.innerWidth - bounds.width - 8));
      const below = anchor.bottom + 8;
      const top =
        below + bounds.height <= win.innerHeight - 8
          ? below
          : Math.max(8, anchor.top - bounds.height - 8);
      for (const [property, maximum] of [
        ['--ts-chapter-left', win.innerWidth - bounds.width - 8],
        ['--ts-chapter-top', win.innerHeight - bounds.height - 8],
      ] as const) {
        const moved = Number.parseFloat(preview.style.getPropertyValue(property));
        if (Number.isFinite(moved))
          preview.style.setProperty(property, `${Math.max(8, Math.min(moved, maximum))}px`);
      }
      preview.style.left = `var(--ts-chapter-left, ${left}px)`;
      preview.style.top = `var(--ts-chapter-top, ${top}px)`;
    };
    preview.showPopover();
    position();
    const observer = new ResizeObserver(position);
    observer.observe(preview);
    lifecycle.register(() => observer.disconnect());
    if (document.defaultView) lifecycle.registerDomEvent(document.defaultView, 'resize', position);
    lifecycle.registerDomEvent(preview, 'toggle', () => {
      if (!preview.matches(':popover-open')) close();
    });
  }
  if (keyboardOpen) dismiss?.focus({ preventScroll: true });
}
