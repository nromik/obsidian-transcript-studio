import { beforeEach, expect, it, vi } from 'vitest';
import type { Workspace, WorkspaceLeaf } from 'obsidian';
import type { PlaybackState } from '../src/media/youtube';

const host = vi.hoisted(() => ({
  players: [] as {
    container: unknown;
    id: string;
    onTime: (timeMs: number) => void;
    state: PlaybackState;
    start: ReturnType<typeof vi.fn>;
    seek: ReturnType<typeof vi.fn>;
    onunload: ReturnType<typeof vi.fn>;
  }[],
}));
vi.mock('obsidian', () => ({
  Component: class {
    addChild<T>(child: T): T {
      return child;
    }
    removeChild(child: { onunload(): void }): void {
      child.onunload();
    }
  },
  ItemView: class {},
}));
vi.mock('../src/media/youtube', () => ({
  YoutubePlayer: class {
    state: PlaybackState;
    start = vi.fn(async (timeMs: number) => {
      this.state = { ...this.state, timeMs };
    });
    seek = vi.fn((timeMs: number) => {
      this.state = { ...this.state, timeMs, playing: true };
    });
    onunload = vi.fn();
    setPlaying(playing: boolean): void {
      this.state = { ...this.state, playing };
    }
    snapshot(): PlaybackState {
      return this.state;
    }
    constructor(
      public container: unknown,
      public id: string,
      public onTime: (timeMs: number) => void,
      state: PlaybackState,
    ) {
      this.state = { ...state };
      host.players.push(this);
    }
  },
}));
import { VideoSession } from '../src/media/video-session';
import { VIDEO_VIEW, VideoView } from '../src/media/video-view';

beforeEach(() => {
  host.players.length = 0;
});

function setup(location: 'inline' | 'window' = 'window') {
  const inline = { hidden: true };
  const popup = { hidden: false, empty: vi.fn() };
  const view = Object.assign(new VideoView({} as WorkspaceLeaf), { contentEl: popup });
  let attached = false;
  const leaf = {
    view,
    setViewState: vi.fn(async () => {}),
    loadIfDeferred: vi.fn(async () => {}),
    detach: vi.fn(() => {
      attached = false;
      void view.onClose();
    }),
  };
  const workspace = {
    openPopoutLeaf: vi.fn(() => {
      attached = true;
      return leaf;
    }),
    getLeavesOfType: vi.fn(() => (attached ? [leaf] : [])),
  };
  const onTime = vi.fn();
  const session = new VideoSession(
    workspace as unknown as Workspace,
    inline as HTMLElement,
    'M7lc1UVf-VE',
    location,
    onTime,
  );
  return { session, inline, popup, view, leaf, workspace, onTime };
}

it('opens one native window after a click and keeps sync directed to the originating transcript', async () => {
  const test = setup();
  expect(test.workspace.openPopoutLeaf).not.toHaveBeenCalled();
  await test.session.play(5000);
  await test.session.play(8000);
  expect(test.workspace.openPopoutLeaf).toHaveBeenCalledOnce();
  expect(test.leaf.setViewState).toHaveBeenCalledWith({ type: VIDEO_VIEW, active: true });
  expect(host.players).toHaveLength(1);
  expect(host.players[0]?.container).toBe(test.popup);
  expect(host.players[0]?.seek).toHaveBeenCalledWith(8000);
  expect(test.inline.hidden).toBe(true);
  host.players[0]?.onTime(8123);
  expect(test.onTime).toHaveBeenCalledWith(8123);
  test.session.onunload();
  expect(test.leaf.detach).toHaveBeenCalledOnce();
  expect(host.players[0]?.onunload).toHaveBeenCalledOnce();
  host.players[0]?.onTime(9000);
  expect(test.onTime).toHaveBeenCalledTimes(1);
});
it('transfers paused playback and volume between hosts and rejects old callbacks', async () => {
  const test = setup('inline');
  await test.session.play(5000);
  const previous = host.players[0];
  if (!previous) throw new Error('Missing player');
  previous.state = { timeMs: 6789, volume: 25, muted: true, playing: false };
  await test.session.setLocation('window');
  expect(previous.onunload).toHaveBeenCalledOnce();
  expect(host.players[1]?.state).toEqual(previous.state);
  expect(host.players[1]?.start).toHaveBeenCalledWith(6789);
  previous.onTime(0);
  expect(test.onTime).not.toHaveBeenCalled();
  await test.session.setLocation('inline');
  expect(test.leaf.detach).toHaveBeenCalledOnce();
  expect(host.players[1]?.onunload).toHaveBeenCalledOnce();
  expect(host.players[2]?.container).toBe(test.inline);
  expect(test.inline.hidden).toBe(false);
  test.session.onunload();
});
it('coalesces repeated clicks during opening and uses the latest requested time', async () => {
  const test = setup();
  let resolve: (() => void) | undefined;
  test.leaf.setViewState.mockImplementationOnce(
    () =>
      new Promise<void>((done) => {
        resolve = done;
      }),
  );
  const first = test.session.play(1000);
  const second = test.session.play(9000);
  expect(test.workspace.openPopoutLeaf).toHaveBeenCalledOnce();
  resolve?.();
  await Promise.all([first, second]);
  expect(host.players).toHaveLength(1);
  expect(host.players[0]?.start).toHaveBeenCalledWith(9000);
  test.session.onunload();
});
it('cannot resurrect a player when switching location or closing during deferred opening', async () => {
  const test = setup();
  let resolve: (() => void) | undefined;
  test.leaf.setViewState.mockImplementationOnce(
    () =>
      new Promise<void>((done) => {
        resolve = done;
      }),
  );
  const opening = test.session.play(1000);
  await test.session.setLocation('inline');
  resolve?.();
  await opening;
  expect(host.players).toHaveLength(1);
  expect(host.players[0]?.container).toBe(test.inline);
  test.session.onunload();
  const closing = setup();
  closing.leaf.loadIfDeferred.mockImplementationOnce(
    () =>
      new Promise<void>((done) => {
        resolve = done;
      }),
  );
  const pending = closing.session.play(2000);
  await Promise.resolve();
  closing.session.onunload();
  resolve?.();
  await pending;
  expect(host.players).toHaveLength(1);
});
it('closing a popout restores embedded playback and keeps subsequent clicks inline', async () => {
  const test = setup();
  await test.session.play(1000);
  test.leaf.detach();
  expect(host.players[0]?.onunload).toHaveBeenCalledOnce();
  await test.session.play(4000);
  expect(test.workspace.openPopoutLeaf).toHaveBeenCalledOnce();
  expect(host.players[1]?.container).toBe(test.inline);
  expect(host.players[1]?.seek).toHaveBeenCalledWith(4000);
  test.session.onunload();
});
it('handles failed popout creation and allows switching back to inline playback', async () => {
  const test = setup();
  test.leaf.setViewState.mockRejectedValueOnce(new Error('Cannot open window'));
  await expect(test.session.play(1000)).rejects.toThrow('Cannot open window');
  expect(test.leaf.detach).toHaveBeenCalledOnce();
  expect(host.players).toHaveLength(1);
  expect(host.players[0]?.container).toBe(test.inline);
  await test.session.setLocation('inline');
  expect(host.players).toHaveLength(1);
  expect(host.players[0]?.start).toHaveBeenCalledWith(1000);
  test.session.onunload();
});
it('keeps two transcript playback sessions independent', async () => {
  const first = setup();
  const second = setup();
  await Promise.all([first.session.play(1000), second.session.play(3000)]);
  host.players[0]?.onTime(1200);
  expect(first.onTime).toHaveBeenCalledWith(1200);
  expect(second.onTime).not.toHaveBeenCalled();
  first.session.onunload();
  expect(second.leaf.detach).not.toHaveBeenCalled();
  host.players[1]?.onTime(3500);
  expect(second.onTime).toHaveBeenCalledWith(3500);
  second.session.onunload();
});

it('toggles playback in either host without seeking or constructing another player', async () => {
  const test = setup('inline');
  expect(test.session.playing).toBe(false);
  await test.session.play(5000);
  test.session.togglePlayback();
  expect(test.session.playing).toBe(false);
  expect(host.players).toHaveLength(1);
  expect(host.players[0]?.seek).not.toHaveBeenCalled();
  await test.session.setLocation('window');
  expect(test.session.playing).toBe(false);
  test.session.togglePlayback();
  expect(test.session.playing).toBe(true);
  expect(host.players).toHaveLength(2);
  expect(host.players[1]?.seek).not.toHaveBeenCalled();
  test.session.onunload();
});

it('replays a completed fragment despite stale end ticks, then pauses at its end', async () => {
  const { session } = setup('inline');
  await session.play(1000);
  session.beginFragment(1000, 3000);
  const player = host.players[0];
  if (!player) throw new Error('Missing player');
  player.onTime(3000);
  expect(session.playing).toBe(false);
  session.replayFragment();
  expect(player.seek).toHaveBeenLastCalledWith(1000);
  expect(session.playing).toBe(true);
  player.onTime(3000);
  expect(session.playing).toBe(true);
  player.onTime(1100);
  player.onTime(3000);
  expect(session.playing).toBe(false);
  session.endFragment();
  expect(session.playing).toBe(true);
});

it('hides by disposing playback, preserves position/audio and restores paused without autoplay', async () => {
  const test = setup('inline');
  await test.session.play(5000);
  const player = host.players[0];
  if (!player) throw new Error('Missing player');
  player.state = { timeMs: 6789, volume: 25, muted: true, playing: true };
  test.session.hide();
  expect(player.onunload).toHaveBeenCalledOnce();
  expect(test.session.playing).toBe(false);
  expect(test.inline.hidden).toBe(true);
  expect(test.onTime).toHaveBeenLastCalledWith(6789);
  await test.session.setLocation('window');
  expect(test.workspace.openPopoutLeaf).not.toHaveBeenCalled();
  await test.session.show();
  expect(host.players[1]?.state).toEqual({ timeMs: 6789, volume: 25, muted: true, playing: false });
  expect(host.players[1]?.start).toHaveBeenCalledWith(6789);
  expect(test.session.playing).toBe(false);
});

it('explicit Play reveals a hidden session and resumes at the retained position', async () => {
  const test = setup('inline');
  await test.session.play(1234);
  test.session.hide();
  test.session.togglePlayback();
  await vi.waitFor(() => expect(host.players).toHaveLength(2));
  expect(host.players[1]?.start).toHaveBeenCalledWith(1234);
  expect(test.session.playing).toBe(true);
  expect(test.inline.hidden).toBe(false);
});

it('hiding during a pending popout cancels its player and clears fragment playback intent', async () => {
  const test = setup();
  let resolve: (() => void) | undefined;
  test.leaf.setViewState.mockImplementationOnce(
    () =>
      new Promise<void>((done) => {
        resolve = done;
      }),
  );
  const opening = test.session.play(5000);
  test.session.beginFragment(5000, 8000);
  test.session.hide();
  test.session.endFragment();
  resolve?.();
  await opening;
  expect(host.players).toHaveLength(0);
  expect(test.session.playing).toBe(false);
  await test.session.show();
  expect(host.players[0]?.state.playing).toBe(false);
});

it('stops playback on plugin unload without detaching the native popout or restoring playback', async () => {
  const test = setup();
  await test.session.play(1000);
  const player = host.players[0];
  test.session.stop(true);
  test.session.onunload();
  expect(test.leaf.detach).not.toHaveBeenCalled();
  expect(player?.onunload).toHaveBeenCalledOnce();
  expect(test.view.onClosed).toBeNull();
  player?.onTime(2000);
  await test.session.play(3000);
  expect(test.onTime).not.toHaveBeenCalled();
  expect(host.players).toHaveLength(1);
});

it.each(['setViewState', 'loadIfDeferred'] as const)(
  'preserves the popout when plugin unload interrupts %s',
  async (method) => {
    const test = setup();
    let resolve: (() => void) | undefined;
    test.leaf[method].mockImplementationOnce(
      () =>
        new Promise<void>((done) => {
          resolve = done;
        }),
    );
    const pending = test.session.play(1000);
    await Promise.resolve();
    test.session.stop(true);
    resolve?.();
    await pending;
    expect(test.leaf.detach).not.toHaveBeenCalled();
    expect(host.players).toHaveLength(0);
  },
);
