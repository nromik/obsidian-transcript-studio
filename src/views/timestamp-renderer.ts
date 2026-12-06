import { setIcon } from 'obsidian';
import { formatDisplayTime } from './projection';
import type { ViewOptions } from './projection';
import { TIMESTAMP_APPEARANCE, MARKERS } from './timestamp-appearance';
export function renderTimestamp(
  parent: HTMLElement,
  startMs: number,
  endMs: number,
  options: ViewOptions,
  absolute = false,
): HTMLElement {
  const appearance = { ...TIMESTAMP_APPEARANCE, ...options };
  const mode = absolute ? 'start' : options.time;
  const format = (ms: number): string =>
    formatDisplayTime(ms, options.milliseconds, options.timestampFormat);
  const time =
    mode === 'duration'
      ? format(endMs - startMs)
      : mode === 'range'
        ? format(startMs) + '–' + format(endMs)
        : format(startMs);
  const pairs: Record<string, readonly [string, string]> = {
    none: ['', ''],
    round: ['(', ')'],
    square: ['[', ']'],
    curly: ['{', '}'],
    angle: ['<', '>'],
    custom: [appearance.timestampOpening, appearance.timestampClosing],
  };
  const [opening, closing] = pairs[appearance.timestampEnclosure] ?? ['', ''];
  const element = parent.createSpan({ cls: 'transcript-studio-timestamp' });
  element.setAttribute('data-bold', String(appearance.timestampBold));
  element.setAttribute('data-italic', String(appearance.timestampItalic));
  element.setAttribute('data-underline', String(appearance.timestampUnderline));
  if (/^#[0-9a-f]{6}$/i.test(appearance.timestampColor))
    element.style.setProperty('--ts-timestamp-color', appearance.timestampColor);
  element.appendText(opening);
  const marker = (): void => {
    const value = appearance.durationMarker;
    if (mode !== 'duration' || value === 'none') return;
    const span = element.createSpan({ cls: 'transcript-studio-duration-marker' });
    if (['timer', 'timer-reset', 'clock', 'hourglass', 'watch'].includes(value)) {
      setIcon(span, value);
      span.setAttribute('aria-label', MARKERS[value] ?? value);
      span.title = MARKERS[value] ?? value;
    } else span.textContent = value === 'custom' ? appearance.customDurationMarker : value;
  };
  if (appearance.markerPosition === 'before') marker();
  element.createSpan({ text: time });
  if (appearance.markerPosition === 'after') marker();
  element.appendText(closing);
  return element;
}

/** Keep the first Markdown paragraph as the segment's only child so joining stays inline. */
export function prependSegmentTimestamp(
  segment: HTMLElement,
  startMs: number,
  endMs: number,
  options: ViewOptions,
): void {
  const first = segment.firstElementChild;
  const target = first?.tagName === 'P' ? (first as HTMLElement) : segment;
  const timestamp = renderTimestamp(target, startMs, endMs, options);
  target.prepend(timestamp, ' ');
}
