import type { Component } from 'obsidian';
import { expect, it, vi } from 'vitest';
vi.mock('obsidian', () => ({ setIcon: vi.fn() }));
import {
  stickyRunIndex,
  stickySpeakerOffset,
  mountStickySpeaker,
} from '../src/views/sticky-speaker';

it('tracks scrolling in either direction and hides outside speaker text', () => {
  const runs = [
    { top: 100, bottom: 400 },
    { top: 400, bottom: 700 },
    { top: 800, bottom: 900 },
  ];
  const bounds = (index: number) => runs[index] ?? { top: Infinity, bottom: Infinity };
  for (const [top, expected] of [
    [0, -1],
    [100, 0],
    [399, 0],
    [400, 1],
    [650, 1],
    [750, -1],
    [850, 2],
    [900, -1],
    [450, 1],
    [150, 0],
  ])
    expect(stickyRunIndex(runs.length, bounds, top ?? 0)).toBe(expected);
  expect(stickyRunIndex(0, bounds, 100)).toBe(-1);
});

it('reads logarithmically many bounds for long transcripts', () => {
  const bounds = vi.fn((index: number) => ({ top: index * 100, bottom: (index + 1) * 100 }));
  expect(stickyRunIndex(10000, bounds, 500050)).toBe(5000);
  expect(bounds.mock.calls.length).toBeLessThan(20);
});

it('defaults to sticky headers and accepts a persisted local opt-out', async () => {
  const { DEFAULT_DISPLAY_SETTINGS, readDisplayOverrides } =
    await import('../src/views/display-settings');
  expect(DEFAULT_DISPLAY_SETTINGS.stickySpeakerHeader).toBe(true);
  expect(readDisplayOverrides({ stickySpeakerHeader: false })).toEqual({
    stickySpeakerHeader: false,
  });
  expect(readDisplayOverrides({ stickySpeakerHeader: 'false' })).toEqual({});
});

it('freezes the header while paragraphs pass underneath and only yields to the next speaker', () => {
  expect(stickySpeakerOffset(Infinity, 0, 24)).toBe(0);
  expect(stickySpeakerOffset(200, 0, 24)).toBe(0);
  expect(stickySpeakerOffset(24, 0, 24)).toBe(0);
  expect(stickySpeakerOffset(12, 0, 24)).toBe(-12);
  // Reversing scroll restores the label to exactly the same frozen position.
  expect(stickySpeakerOffset(30, 0, 24)).toBe(0);
  // A pinned player shifts the boundary without changing the handover.
  expect(stickySpeakerOffset(212, 200, 24)).toBe(-12);
});

it('does not mount a frozen header when speaker names or sticky headers are disabled', async () => {
  const { DEFAULT_DISPLAY_SETTINGS } = await import('../src/views/display-settings');
  const body = { createDiv: vi.fn() };
  for (const options of [
    { ...DEFAULT_DISPLAY_SETTINGS, speakers: false },
    { ...DEFAULT_DISPLAY_SETTINGS, stickySpeakerHeader: false },
  ]) {
    mountStickySpeaker(
      {} as Component,
      body as unknown as HTMLElement,
      {} as HTMLElement,
      [],
      options,
      () => 0,
    );
  }
  expect(body.createDiv).not.toHaveBeenCalled();
});
