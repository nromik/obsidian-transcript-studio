import { describe, expect, it } from 'vitest';
import { activation, setActivation } from '../src/activation';

describe('Properties activation', () => {
  it.each([undefined, false, 'true', 1, null])('ignores inactive or malformed flags %s', (flag) => {
    expect(activation({ 'transcript-studio': flag })).toBe('off');
  });
  it('defaults to v1 without requiring video', () => {
    expect(activation({ 'transcript-studio': true })).toBe('on');
    expect(activation({ 'transcript-studio': true, 'transcript-format-version': 1 })).toBe('on');
    expect(activation({ 'transcript-studio': true, 'transcript-format-version': 2 })).toBe(
      'unsupported',
    );
  });
  it.each([3, '1', null])('rejects unsupported versions %s', (version) => {
    expect(activation({ 'transcript-studio': true, 'transcript-format-version': version })).toBe(
      'unsupported',
    );
  });
  it('preserves properties across repeated enable and disable', () => {
    const properties = { title: 'Original', video: 'example', 'transcript-format-version': 2 };
    for (const enabled of [true, true, false, false, true]) setActivation(properties, enabled);
    expect(properties).toEqual({
      title: 'Original',
      video: 'example',
      'transcript-format-version': 2,
      'transcript-studio': true,
    });
    const empty = {};
    setActivation(empty, true);
    expect(empty).toEqual({ 'transcript-studio': true, 'transcript-format-version': 1 });
  });
});
