import type { Component } from 'obsidian';
import type { ViewOptions } from './projection';
import { renderSpeaker } from './speaker-renderer';

export interface SpeakerRun {
  readonly name: string;
  readonly first: HTMLElement;
  last: HTMLElement;
}

/** Source order is also layout order; only logarithmically many bounds are read per frame. */
export function stickyRunIndex(
  count: number,
  bounds: (index: number) => { top: number; bottom: number },
  top: number,
): number {
  let low = 0;
  let high = count;
  while (low < high) {
    const middle = (low + high) >>> 1;
    if (bounds(middle).top <= top) low = middle + 1;
    else high = middle;
  }
  const index = low - 1;
  return index >= 0 && bounds(index).bottom > top ? index : -1;
}

/** Only an incoming speaker can push the frozen label; paragraph ends never move it. */
export function stickySpeakerOffset(nextTop: number, top: number, height: number): number {
  return Math.min(0, nextTop - top - height);
}

export function mountStickySpeaker(
  component: Component,
  body: HTMLElement,
  viewport: HTMLElement,
  runs: readonly SpeakerRun[],
  options: ViewOptions,
  mediaOffset: () => number,
  onLayoutChanged?: () => void,
): void {
  if (!options.speakers || options.stickySpeakerHeader === false) return;
  const win = body.ownerDocument.defaultView;
  if (!win) return;
  const host = body.createDiv({ cls: 'ts-sticky-speaker-host' });
  body.prepend(host);
  const clip = host.createDiv({ cls: 'ts-sticky-speaker-clip' });
  const header = clip.createDiv({ cls: 'ts-sticky-speaker-header' });
  header.hidden = true;
  let visible: readonly SpeakerRun[] = [];
  let name: string | null = null;
  let frame: number | null = null;
  const update = (): void => {
    frame = null;
    const offset = mediaOffset();
    host.style.top = `${offset}px`;
    const top = viewport.getBoundingClientRect().top + viewport.clientTop + offset;
    const bounds = (index: number): { top: number; bottom: number } => {
      const run = visible[index];
      return run
        ? {
            top: (
              run.first.querySelector<HTMLElement>(':scope > .ts-speaker') ?? run.first
            ).getBoundingClientRect().top,
            bottom: run.last.getBoundingClientRect().bottom,
          }
        : { top: Infinity, bottom: Infinity };
    };
    const index = stickyRunIndex(visible.length, bounds, top);
    const run = visible[index];
    header.hidden = !run;
    if (!run) {
      viewport.style.removeProperty('--ts-sticky-speaker-height');
      onLayoutChanged?.();
      return;
    }
    if (name !== run.name) {
      name = run.name;
      header.empty();
      renderSpeaker(header, name, { ...options, speakers: true });
    }
    const nextTop = index + 1 < visible.length ? bounds(index + 1).top : Infinity;
    header.style.transform = `translateY(${stickySpeakerOffset(nextTop, top, header.offsetHeight)}px)`;
    viewport.style.setProperty('--ts-sticky-speaker-height', `${header.offsetHeight}px`);
    onLayoutChanged?.();
  };
  const schedule = (): void => {
    if (frame === null) frame = win.requestAnimationFrame(update);
  };
  const refresh = (): void => {
    const expanded: SpeakerRun[] = [];
    for (const run of runs) {
      if (!run.first.getClientRects().length) continue;
      const previous = expanded[expanded.length - 1];
      if (previous?.name === run.name) previous.last = run.last;
      else expanded.push({ ...run });
    }
    visible = expanded;
    schedule();
  };
  component.registerDomEvent(viewport, 'scroll', schedule, { passive: true });
  component.registerDomEvent(body, 'toggle', refresh, true);
  const observer = new ResizeObserver(refresh);
  observer.observe(viewport);
  observer.observe(body);
  component.register(() => {
    observer.disconnect();
    if (frame !== null) win.cancelAnimationFrame(frame);
    host.remove();
    viewport.style.removeProperty('--ts-sticky-speaker-height');
  });
  refresh();
}
