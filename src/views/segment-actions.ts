interface SegmentActions {
  play?: () => void;
  immediateClick?: (event: MouseEvent) => boolean;
  canEdit?: (event: Event) => boolean;
  edit(): void;
  editing(): boolean;
}

/** Keep single-click playback separate from double-click/tap editing. */
export function bindSegmentActions(element: HTMLElement, actions: SegmentActions): () => void {
  const win = element.ownerDocument.defaultView;
  let timer: number | null = null;
  let touchStart: { time: number; x: number; y: number } | null = null;
  let lastTap: { time: number; x: number; y: number } | null = null;
  const cancelPlay = (): void => {
    if (timer !== null) win?.clearTimeout(timer);
    timer = null;
  };
  const isControl = (event: Event): boolean => {
    const target = event.target;
    return !!(
      target &&
      'closest' in target &&
      typeof target.closest === 'function' &&
      (target as Element).closest(
        'a, button, input, textarea, audio, video, .transcript-studio-inline-editor',
      )
    );
  };
  const edit = (event: Event): void => {
    cancelPlay();
    if (isControl(event) || actions.editing() || actions.canEdit?.(event) === false) return;
    event.preventDefault();
    actions.edit();
  };
  const click = (event: MouseEvent): void => {
    if (
      isControl(event) ||
      actions.editing() ||
      event.detail > 1 ||
      event.ctrlKey ||
      event.metaKey ||
      element.ownerDocument.getSelection()?.toString()
    )
      return;
    cancelPlay();
    if (actions.immediateClick?.(event)) {
      actions.play?.();
      return;
    }
    if (actions.play && win)
      timer = win.setTimeout(() => {
        timer = null;
        if (!actions.editing()) actions.play?.();
      }, 350);
  };
  const keydown = (event: KeyboardEvent): void => {
    if (event.target !== element || actions.editing()) return;
    if (event.key === 'F2') edit(event);
    else if (actions.play && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      cancelPlay();
      actions.play();
    }
  };
  const pointerdown = (event: PointerEvent): void => {
    touchStart =
      event.pointerType === 'touch' && !isControl(event)
        ? { time: Date.now(), x: event.clientX, y: event.clientY }
        : null;
  };
  const pointerup = (event: PointerEvent): void => {
    const start = touchStart;
    touchStart = null;
    const time = Date.now();
    if (
      !start ||
      time - start.time > 500 ||
      Math.hypot(event.clientX - start.x, event.clientY - start.y) > 12
    ) {
      lastTap = null;
      return;
    }
    if (
      lastTap &&
      time - lastTap.time <= 350 &&
      Math.hypot(event.clientX - lastTap.x, event.clientY - lastTap.y) <= 24
    ) {
      lastTap = null;
      edit(event);
    } else lastTap = { time, x: event.clientX, y: event.clientY };
  };
  const pointercancel = (): void => {
    touchStart = null;
    lastTap = null;
    cancelPlay();
  };
  element.addEventListener('click', click);
  element.addEventListener('dblclick', edit);
  element.addEventListener('keydown', keydown);
  element.addEventListener('pointerdown', pointerdown);
  element.addEventListener('pointerup', pointerup);
  element.addEventListener('pointercancel', pointercancel);
  return () => {
    cancelPlay();
    element.removeEventListener('click', click);
    element.removeEventListener('dblclick', edit);
    element.removeEventListener('keydown', keydown);
    element.removeEventListener('pointerdown', pointerdown);
    element.removeEventListener('pointerup', pointerup);
    element.removeEventListener('pointercancel', pointercancel);
  };
}
