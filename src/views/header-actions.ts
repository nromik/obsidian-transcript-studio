import { t } from '../i18n';
import { Menu, setTooltip } from 'obsidian';
import { commandTooltip } from './command-tooltip';
import type { ItemView } from 'obsidian';

export interface HeaderAction {
  icon: string;
  title: string;
  group: 'navigation' | 'views' | 'document' | 'display';
  run: () => void;
  secondary?: boolean;
  command?: string;
}

/** Own only plugin buttons; never reorder or restyle native header controls. */
export function addHeaderActions(
  view: ItemView,
  definitions: readonly HeaderAction[],
  register: (cleanup: () => void) => void,
): { buttons: HTMLElement[]; setVisible: (visible: boolean) => void } {
  let visible = true;
  let compact = false;
  const hiddenActions = (): readonly HeaderAction[] =>
    compact ? definitions.filter((action) => action.secondary) : [];
  const buttons: HTMLElement[] = [];
  const overflow: HeaderAction = {
    icon: 'ellipsis',
    title: t('headerActions.moreTranscriptActions'),
    group: 'document',
    run: () => {
      const menu = new Menu();
      for (const action of hiddenActions())
        menu.addItem((item) =>
          item.setTitle(action.title).setIcon(action.icon).onClick(action.run),
        );
      const rect = buttons[overflowIndex]?.getBoundingClientRect();
      if (rect) menu.showAtPosition({ x: rect.left, y: rect.bottom });
    },
  };
  const displayIndex = definitions.findIndex((action) => action.group === 'display');
  const overflowIndex = displayIndex < 0 ? definitions.length : displayIndex;
  const actions = [...definitions];
  actions.splice(overflowIndex, 0, overflow);
  // Public addAction prepends. Reverse creation to retain DOM and keyboard order.
  for (let index = actions.length - 1; index >= 0; index--) {
    const action = actions[index];
    if (!action) continue;
    const button = view.addAction(action.icon, action.title, action.run);
    button.classList.add('transcript-studio-header-action');
    button.setAttribute('role', 'button');
    button.setAttribute('aria-label', action.title);
    button.tabIndex = 0;
    setTooltip(button, action.title);
    if (action.command) register(commandTooltip(button, action.title, view.app, action.command));
    button.onkeydown = (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      event.stopPropagation();
      action.run();
    };
    buttons[index] = button;
    register(() => {
      button.onkeydown = null;
      button.remove();
    });
  }
  const update = (): void => {
    let previous: HeaderAction['group'] | null = null;
    buttons.forEach((button, index) => {
      const action = actions[index];
      if (!action) return;
      button.hidden =
        !visible ||
        (index === overflowIndex
          ? hiddenActions().length === 0
          : compact && action.secondary === true);
      const boundary = !button.hidden && previous !== null && previous !== action.group;
      button.classList.toggle('is-group-start', boundary);
      if (!button.hidden) previous = action.group;
    });
  };
  const observer = new ResizeObserver(([entry]) => {
    compact = (entry?.contentRect.width ?? view.contentEl.clientWidth) < 360;
    update();
  });
  observer.observe(view.contentEl);
  register(() => observer.disconnect());
  update();
  return {
    buttons: buttons.filter((_, index) => index !== overflowIndex),
    setVisible: (value) => {
      visible = value;
      update();
    },
  };
}
