import { beforeEach, expect, it, vi } from 'vitest';
import type { ButtonComponent } from 'obsidian';
import { destructiveButton } from '../src/views/destructive-button';

const api = vi.hoisted(() => vi.fn());
vi.mock('obsidian', () => ({ requireApiVersion: api }));
beforeEach(() => api.mockReset());

it.each([true, false])('styles destructive actions with modern API available: %s', (modern) => {
  api.mockReturnValue(modern);
  const button = {
    setDestructive: vi.fn().mockReturnThis(),
    setCta: vi.fn().mockReturnThis(),
    buttonEl: { addClass: vi.fn() },
  };
  expect(destructiveButton(button as unknown as ButtonComponent)).toBe(button);
  expect(api).toHaveBeenCalledWith('1.13.0');
  if (modern) {
    expect(button.setDestructive).toHaveBeenCalledOnce();
    expect(button.setCta).toHaveBeenCalledOnce();
    expect(button.buttonEl.addClass).not.toHaveBeenCalled();
  } else {
    expect(button.buttonEl.addClass).toHaveBeenCalledWith('mod-warning');
    expect(button.setDestructive).not.toHaveBeenCalled();
    expect(button.setCta).not.toHaveBeenCalled();
  }
});
