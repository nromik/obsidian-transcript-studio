import { afterEach, expect, it, vi } from 'vitest';
import { speakerPickerColor } from '../src/views/speaker-picker-color';
import { SPEAKER_APPEARANCE, speakerColor } from '../src/views/speaker-appearance';

afterEach(() => vi.unstubAllGlobals());

it('uses individual and single colors directly, including local overrides', () => {
  const parent = {} as HTMLElement;
  expect(
    speakerPickerColor(parent, 'Alice', {
      ...SPEAKER_APPEARANCE,
      speakerColors: { Alice: '#123456' },
    }),
  ).toBe('#123456');
  expect(
    speakerPickerColor(parent, 'Alice', {
      ...SPEAKER_APPEARANCE,
      speakerColorMode: 'single',
      speakerColor: '#abcdef',
    }),
  ).toBe('#abcdef');
});

it('resolves automatic theme colors in the owning window and removes the probe', () => {
  const probe = { style: { color: '' }, hidden: false, remove: vi.fn() };
  const context = {
    fillStyle: '',
    fillRect: vi.fn(),
    getImageData: () => ({ data: new Uint8ClampedArray([12, 180, 255, 255]) }),
  };
  const getComputedStyle = vi.fn(() => ({ color: 'rgb(12, 180, 255)' }));
  const parent = {
    appendChild: vi.fn(),
    ownerDocument: {
      defaultView: { getComputedStyle },
      createElement: (tag: string) => (tag === 'span' ? probe : { getContext: () => context }),
    },
  };
  vi.stubGlobal('createSpan', () => probe);
  vi.stubGlobal('createEl', parent.ownerDocument.createElement);
  expect(speakerPickerColor(parent as unknown as HTMLElement, 'Alice', SPEAKER_APPEARANCE)).toBe(
    '#0cb4ff',
  );
  expect(probe.style.color).toBe(speakerColor('Alice', SPEAKER_APPEARANCE));
  expect(getComputedStyle).toHaveBeenCalledWith(probe);
  expect(context.fillStyle).toBe('rgb(12, 180, 255)');
  expect(probe.remove).toHaveBeenCalledOnce();
});
