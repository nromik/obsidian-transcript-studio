import { describe, expect, it } from 'vitest';
import { followScrollDelta, followZone } from '../src/media/follow';

describe('follow hysteresis', () => {
  it.each([
    [0, 'outside'],
    [9, 'outside'],
    [10, 'hold'],
    [19, 'hold'],
    [20, 'center'],
    [50, 'center'],
    [80, 'center'],
    [81, 'hold'],
    [90, 'hold'],
    [91, 'outside'],
    [110, 'outside'],
  ] as const)('classifies position %s percent as %s', (position, zone) => {
    expect(followZone(position, position, 0, 100)).toBe(zone);
  });
  it('uses the unobstructed reading area', () => {
    expect(followZone(210, 230, 200, 400)).toBe('hold');
    expect(followZone(250, 270, 200, 400)).toBe('center');
  });
  it('keeps a long fragment readable while it spans the center', () => {
    expect(followZone(-1000, 1000, 0, 100)).toBe('center');
    expect(followZone(-1000, 40, 0, 100)).toBe('outside');
  });
  it('preserves state when no reading area is available', () => {
    expect(followZone(0, 20, 100, 100)).toBe('hold');
  });
});

describe('automatic playback scroll', () => {
  it('moves a fragment away from the bottom into the upper third before clipping', () => {
    const delta = followScrollDelta(720, 760, 200, 800);
    expect(delta).toBe(320);
    expect(720 - delta).toBe(400);
  });
  it('preserves the current position inside the reading band', () => {
    expect(followScrollDelta(400, 450, 200, 800)).toBe(0);
  });
  it('does not repeatedly move an oversized fragment', () => {
    expect(followScrollDelta(200, 1200, 200, 800)).toBe(0);
  });
  it('brings a fragment hidden above the reading area back into view', () => {
    expect(followScrollDelta(100, 140, 200, 800)).toBe(-300);
  });
  it('does nothing when overlays leave no reading space', () => {
    expect(followScrollDelta(100, 140, 800, 800)).toBe(0);
  });
});
