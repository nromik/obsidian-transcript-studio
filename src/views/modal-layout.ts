import { t } from '../i18n';
import { Modal } from 'obsidian';

/** Native modal with the project's shared movement and resize behavior. */
export class MovableModal extends Modal {
  private disposeMovement: (() => void) | null = null;

  override onOpen(): void {
    this.modalEl.addClass('transcript-studio', 'transcript-studio-movable-modal');
    this.disposeMovement = enableModalMovement(this.modalEl, this.titleEl);
  }

  override onClose(): void {
    this.disposeMovement?.();
    this.disposeMovement = null;
  }
}

export function enableModalMovement(modalEl: HTMLElement, titleEl: HTMLElement): () => void {
  const win = modalEl.ownerDocument.defaultView;
  if (!win) return () => {};
  const move = (left: number, top: number): void => {
    const rect = modalEl.getBoundingClientRect();
    const x = Math.max(12, Math.min(left, win.innerWidth - rect.width - 12));
    const y = Math.max(12, Math.min(top, win.innerHeight - rect.height - 12));
    modalEl.style.setProperty('--ts-chapter-left', `${x}px`);
    modalEl.style.setProperty('--ts-chapter-top', `${y}px`);
  };
  let drag: { x: number; y: number; left: number; top: number; pointerId: number } | null = null;
  titleEl.tabIndex = 0;
  titleEl.setAttribute(
    'aria-label',
    t('modalLayout.dragToMoveOrUseArrowKeys', {
      title: titleEl.textContent ?? t('modalLayout.dialog'),
    }),
  );
  titleEl.onpointerdown = (event) => {
    if (event.button !== 0) return;
    const rect = modalEl.getBoundingClientRect();
    drag = {
      x: event.clientX,
      y: event.clientY,
      left: rect.left,
      top: rect.top,
      pointerId: event.pointerId,
    };
    titleEl.setPointerCapture(event.pointerId);
    event.preventDefault();
  };
  titleEl.onpointermove = (event) => {
    if (drag) move(drag.left + event.clientX - drag.x, drag.top + event.clientY - drag.y);
  };
  titleEl.onpointerup = (event) => {
    drag = null;
    if (titleEl.hasPointerCapture(event.pointerId)) titleEl.releasePointerCapture(event.pointerId);
  };
  titleEl.onlostpointercapture = () => {
    drag = null;
  };
  titleEl.onkeydown = (event) => {
    const directions: Record<string, readonly [number, number]> = {
      ArrowLeft: [-20, 0],
      ArrowRight: [20, 0],
      ArrowUp: [0, -20],
      ArrowDown: [0, 20],
    };
    const direction = directions[event.key];
    if (!direction) return;
    const rect = modalEl.getBoundingClientRect();
    move(rect.left + direction[0], rect.top + direction[1]);
    event.preventDefault();
  };
  const fit = (): void => {
    const rect = modalEl.getBoundingClientRect();
    move(rect.left, rect.top);
  };
  win.addEventListener('resize', fit);
  return () => {
    win.removeEventListener('resize', fit);
    if (drag && titleEl.hasPointerCapture(drag.pointerId))
      titleEl.releasePointerCapture(drag.pointerId);
    titleEl.onpointerdown = null;
    titleEl.onpointermove = null;
    titleEl.onpointerup = null;
    titleEl.onlostpointercapture = null;
    titleEl.onkeydown = null;
    drag = null;
  };
}

/** Accessible divider; the ratio remains proportional when the dialog is resized. */
export function enableExportSplit(container: HTMLElement, divider: HTMLElement): () => void {
  let percent = 42;
  let pointer: number | null = null;
  const set = (value: number): void => {
    percent = Math.max(20, Math.min(value, 75));
    container.style.setProperty('--ts-export-settings', `${percent}%`);
    divider.setAttribute('aria-valuenow', String(Math.round(percent)));
  };
  divider.tabIndex = 0;
  divider.setAttribute('role', 'separator');
  divider.setAttribute('aria-orientation', 'vertical');
  divider.setAttribute('aria-label', t('modalLayout.resizeExportSettingsAndPreview'));
  divider.setAttribute('aria-valuemin', '20');
  divider.setAttribute('aria-valuemax', '75');
  set(percent);
  divider.onpointerdown = (event) => {
    if (event.button !== 0) return;
    pointer = event.pointerId;
    divider.setPointerCapture(pointer);
    event.preventDefault();
  };
  divider.onpointermove = (event) => {
    if (pointer !== event.pointerId) return;
    const rect = container.getBoundingClientRect();
    if (rect.width > 0) set(((event.clientX - rect.left) / rect.width) * 100);
  };
  const release = (): void => {
    const captured = pointer;
    pointer = null;
    if (captured !== null && divider.hasPointerCapture(captured))
      divider.releasePointerCapture(captured);
  };
  divider.onpointerup = release;
  divider.onpointercancel = release;
  divider.onlostpointercapture = () => {
    pointer = null;
  };
  divider.onkeydown = (event) => {
    switch (event.key) {
      case 'ArrowLeft':
        set(percent - 2);
        break;
      case 'ArrowRight':
        set(percent + 2);
        break;
      case 'Home':
        set(20);
        break;
      case 'End':
        set(75);
        break;
      default:
        return;
    }
    event.preventDefault();
  };
  return () => {
    release();
    divider.onpointerdown = null;
    divider.onpointermove = null;
    divider.onpointerup = null;
    divider.onpointercancel = null;
    divider.onlostpointercapture = null;
    divider.onkeydown = null;
  };
}
