import { speakerColor } from './speaker-appearance';
import type { SpeakerAppearance } from './speaker-appearance';

/** Resolve theme variables in the source window before passing a hex color to the picker. */
export function speakerPickerColor(
  parent: HTMLElement,
  name: string,
  settings: SpeakerAppearance,
): string {
  const color = speakerColor(name, settings);
  if (/^#[0-9a-f]{6}$/i.test(color)) return color;
  const probe = parent.ownerDocument.createElement('span');
  probe.style.color = color;
  probe.hidden = true;
  parent.appendChild(probe);
  try {
    const resolved = parent.ownerDocument.defaultView?.getComputedStyle(probe).color;
    const canvas = parent.ownerDocument.createElement('canvas');
    canvas.width = canvas.height = 1;
    const context = canvas.getContext('2d');
    if (!resolved || !context) return settings.speakerColor;
    context.fillStyle = resolved;
    context.fillRect(0, 0, 1, 1);
    return (
      '#' +
      Array.from(context.getImageData(0, 0, 1, 1).data.slice(0, 3), (channel) =>
        channel.toString(16).padStart(2, '0'),
      ).join('')
    );
  } finally {
    probe.remove();
  }
}
