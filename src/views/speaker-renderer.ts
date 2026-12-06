import { setIcon } from 'obsidian';
import { SPEAKER_APPEARANCE, speakerColor, speakerInitials } from './speaker-appearance';
import type { SpeakerAppearance } from './speaker-appearance';

export function renderSpeaker(
  parent: HTMLElement,
  name: string,
  options: Partial<SpeakerAppearance> & { readonly speakers?: boolean },
): HTMLElement {
  const settings = { ...SPEAKER_APPEARANCE, ...options };
  const element = parent.createDiv({ cls: `ts-speaker ts-speaker-${settings.speakerStyle}` });
  element.style.setProperty('--ts-speaker-color', speakerColor(name, settings));
  element.classList.toggle('ts-speaker-bold', settings.boldSpeakerName);
  element.setAttribute('aria-label', name);
  element.title = name;
  element.setAttribute('data-speaker-name', name);
  if (settings.speakerStyle === 'icon') {
    const icon = element.createSpan({ cls: 'ts-speaker-icon' });
    setIcon(icon, 'user-round');
    icon.setAttribute('aria-hidden', 'true');
  }
  if (settings.speakerStyle === 'avatar')
    element.createSpan({
      text: speakerInitials(name),
      cls: 'ts-speaker-avatar',
      attr: { 'aria-hidden': 'true' },
    });
  if (settings.speakerStyle === 'divider')
    element.createSpan({ cls: 'ts-speaker-dot', attr: { 'aria-hidden': 'true' } });
  if (settings.speakers !== false) element.createSpan({ text: name, cls: 'ts-speaker-name' });
  return element;
}
