import { afterEach, expect, it, vi } from 'vitest';
import { bindSegmentActions } from '../src/views/segment-actions';
afterEach(() => vi.useRealTimers());
function setup(video = true, immediate = false) {
  vi.useFakeTimers();
  let editing = false;
  let selection = '';
  let control = false;
  const element = Object.assign(new EventTarget(), {
    ownerDocument: {
      defaultView: { setTimeout, clearTimeout },
      getSelection: () => ({ toString: () => selection }),
    },
    closest: () => (control ? {} : null),
  });
  const play = vi.fn();
  const edit = vi.fn(() => {
    editing = true;
  });
  const dispose = bindSegmentActions(element as unknown as HTMLElement, {
    ...(video ? { play } : {}),
    immediateClick: (event) => immediate && event.target === element,
    canEdit: (event) => !immediate || event.type === 'keydown' || event.target !== element,
    edit,
    editing: () => editing,
  });
  const send = (type: string, properties: Record<string, unknown> = {}): void => {
    const event = new Event(type, { cancelable: true });
    Object.assign(event, properties);
    element.dispatchEvent(event);
  };
  return {
    play,
    edit,
    dispose,
    send,
    select: (value: string) => {
      selection = value;
    },
    control: () => {
      control = true;
    },
  };
}
it('plays a single click but cancels playback for a double click that opens editing', async () => {
  const host = setup();
  host.send('click', { detail: 1 });
  expect(host.play).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(350);
  expect(host.play).toHaveBeenCalledOnce();
  host.send('click', { detail: 1 });
  host.send('click', { detail: 2 });
  host.send('dblclick');
  await vi.advanceTimersByTimeAsync(500);
  expect(host.edit).toHaveBeenCalledOnce();
  expect(host.play).toHaveBeenCalledOnce();
  host.dispose();
});
it('supports touch double-tap without duplicate native click/doubleclick actions', async () => {
  const host = setup();
  const tap = (): void => {
    host.send('pointerdown', { pointerType: 'touch', clientX: 10, clientY: 20 });
    host.send('pointerup', { clientX: 10, clientY: 20 });
  };
  tap();
  host.send('click', { detail: 1 });
  await vi.advanceTimersByTimeAsync(100);
  tap();
  host.send('click', { detail: 1 });
  host.send('dblclick');
  await vi.advanceTimersByTimeAsync(500);
  expect(host.edit).toHaveBeenCalledOnce();
  expect(host.play).not.toHaveBeenCalled();
  host.dispose();
});
it('does not interpret touch scrolling as double-tap editing', () => {
  const host = setup();
  host.send('pointerdown', { pointerType: 'touch', clientX: 10, clientY: 20 });
  host.send('pointerup', { clientX: 10, clientY: 100 });
  host.send('pointerdown', { pointerType: 'touch', clientX: 10, clientY: 20 });
  host.send('pointerup', { clientX: 10, clientY: 20 });
  expect(host.edit).not.toHaveBeenCalled();
  host.dispose();
});
it('preserves text selection and embedded controls', async () => {
  const host = setup();
  host.select('selected words');
  host.send('click', { detail: 1 });
  await vi.advanceTimersByTimeAsync(500);
  expect(host.play).not.toHaveBeenCalled();
  host.control();
  host.send('dblclick');
  expect(host.edit).not.toHaveBeenCalled();
  host.dispose();
});
it('provides immediate keyboard playback and F2 editing without a video', () => {
  const video = setup();
  video.send('keydown', { key: 'Enter' });
  expect(video.play).toHaveBeenCalledOnce();
  video.dispose();
  const text = setup(false);
  text.send('keydown', { key: 'F2' });
  expect(text.edit).toHaveBeenCalledOnce();
  expect(text.play).not.toHaveBeenCalled();
  text.dispose();
});
it('removes listeners and pending playback when the view rerenders or closes', async () => {
  const host = setup();
  host.send('click', { detail: 1 });
  host.dispose();
  host.send('dblclick');
  await vi.advanceTimersByTimeAsync(500);
  expect(host.play).not.toHaveBeenCalled();
  expect(host.edit).not.toHaveBeenCalled();
  expect(vi.getTimerCount()).toBe(0);
});

it('toggles chapter disclosure immediately while ignoring embedded playback controls', async () => {
  const host = setup(true, true);
  host.send('click', { detail: 1 });
  expect(host.play).toHaveBeenCalledOnce();
  await vi.advanceTimersByTimeAsync(500);
  expect(host.play).toHaveBeenCalledOnce();
  host.send('dblclick');
  expect(host.edit).not.toHaveBeenCalled();
  host.control();
  host.send('click', { detail: 1 });
  host.send('dblclick');
  await vi.advanceTimersByTimeAsync(500);
  expect(host.play).toHaveBeenCalledOnce();
  expect(host.edit).not.toHaveBeenCalled();
  host.dispose();
});

it('retains summary keyboard folding and F2 rename with immediate disclosure', () => {
  const host = setup(true, true);
  host.send('keydown', { key: 'Enter' });
  host.send('keydown', { key: ' ' });
  expect(host.play).toHaveBeenCalledTimes(2);
  host.send('keydown', { key: 'F2' });
  expect(host.edit).toHaveBeenCalledOnce();
  host.dispose();
});
