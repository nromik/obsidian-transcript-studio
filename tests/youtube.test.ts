import { afterEach, expect, it, vi } from 'vitest';
vi.mock('obsidian', () => ({ Component: class {}, Platform: { isIosApp: false } }));
import { YoutubePlayer } from '../src/media/youtube';
import type { PlaybackState } from '../src/media/youtube';

afterEach(() => vi.useRealTimers());

function setup(loaded = true, initial?: PlaybackState) {
  vi.useFakeTimers();
  let events:
    | {
        onReady(): void;
        onStateChange(event: { data: number }): void;
        onError(event: { data: number }): void;
        onAutoplayBlocked(): void;
      }
    | undefined;
  const seek = vi.fn();
  const play = vi.fn();
  const pause = vi.fn();
  const destroy = vi.fn();
  const time = vi.fn(() => 2.5);
  let volume = 100;
  let muted = false;
  const setVolume = vi.fn((value: number) => {
    volume = value;
  });
  const mute = vi.fn(() => {
    muted = true;
  });
  const unMute = vi.fn(() => {
    muted = false;
  });
  const api = {
    Player: class {
      constructor(_element: unknown, options: { events: NonNullable<typeof events> }) {
        events = options.events;
      }
      seekTo = seek;
      playVideo = play;
      pauseVideo = pause;
      destroy = destroy;
      getCurrentTime = time;
      getVolume = () => volume;
      setVolume = setVolume;
      isMuted = () => muted;
      mute = mute;
      unMute = unMute;
    },
  };
  interface ElementStub {
    tag: string;
    textContent: string;
    href: string;
    value: string;
    attributes: Record<string, string>;
    oninput: (() => void) | null;
    onclick: (() => void) | null;
    createEl: typeof createEl;
    setAttribute(name: string, value: string): void;
  }
  const children: ElementStub[] = [];
  function createEl(
    tag: string,
    options?: { text?: string; href?: string; attr?: Record<string, string> },
  ): ElementStub {
    const element: ElementStub = {
      tag,
      textContent: options?.text ?? '',
      href: options?.href ?? '',
      value: '',
      attributes: options?.attr ?? {},
      oninput: null,
      onclick: null,
      createEl,
      setAttribute(name, value) {
        this.attributes[name] = value;
      },
    };
    children.push(element);
    return element;
  }
  const doc = {
    defaultView: { YT: loaded ? api : undefined, setInterval, clearInterval },
    location: { origin: 'app://obsidian.md' },
    querySelector: () => true,
  };
  const container = {
    ownerDocument: doc,
    createEl,
    createDiv: () => ({ createEl }),
    querySelector: () => null,
    empty: vi.fn(),
  };
  const onTime = vi.fn();
  const onPlaybackChange = vi.fn();
  const player = new YoutubePlayer(
    container as unknown as HTMLElement,
    'M7lc1UVf-VE',
    onTime,
    initial,
    onPlaybackChange,
  );
  return {
    player,
    onTime,
    onPlaybackChange,
    pause,
    seek,
    play,
    destroy,
    setVolume,
    mute,
    unMute,
    events: () => events,
    status: children.find((element) => element.attributes.role === 'status'),
    link: children.find((element) => element.tag === 'a'),
    slider: children.find((element) => element.tag === 'input'),
    muteButton: children.find((element) => element.tag === 'button'),
  };
}

it('queues latest seek, polls only while playing and ignores late events after unload', async () => {
  const host = setup();
  await host.player.start(1000);
  host.player.seek(3123);
  host.events()?.onReady();
  expect(host.seek).toHaveBeenLastCalledWith(3.123, true);
  expect(host.play).toHaveBeenCalledOnce();
  host.events()?.onStateChange({ data: 1 });
  await vi.advanceTimersByTimeAsync(250);
  expect(host.onTime).toHaveBeenLastCalledWith(2500);
  host.events()?.onStateChange({ data: 2 });
  expect(vi.getTimerCount()).toBe(0);
  host.player.onunload();
  expect(host.destroy).toHaveBeenCalledOnce();
  host.events()?.onStateChange({ data: 1 });
  host.events()?.onReady();
  expect(vi.getTimerCount()).toBe(0);
  expect(host.play).toHaveBeenCalledOnce();
});
it('shows autoplay and embed failure without duplicate player controls or external links', async () => {
  const host = setup();
  await host.player.start(12345);
  host.events()?.onAutoplayBlocked();
  expect(host.status?.textContent).toContain('Press Play');
  host.events()?.onError({ data: 153 });
  expect(host.status?.textContent).toContain('153');
  expect(host.link).toBeUndefined();
  expect(host.slider).toBeUndefined();
  expect(host.muteButton).toBeUndefined();
  host.player.onunload();
});
it('cancels pending API loading on close and reports a load timeout', async () => {
  const closed = setup(false);
  const loading = closed.player.start(0);
  expect(vi.getTimerCount()).toBe(1);
  closed.player.onunload();
  await loading;
  expect(vi.getTimerCount()).toBe(0);
  expect(closed.destroy).not.toHaveBeenCalled();
  const timeout = setup(false);
  const pending = timeout.player.start(0);
  await vi.advanceTimersByTimeAsync(10000);
  await pending;
  expect(timeout.status?.textContent).toContain('could not complete');
  expect(vi.getTimerCount()).toBe(0);
  timeout.player.onunload();
});

it('captures audio settings changed through the native player for placement transfer', async () => {
  const host = setup();
  await host.player.start(1200);
  host.events()?.onReady();
  host.setVolume(35);
  host.mute();
  expect(host.player.snapshot()).toEqual({ timeMs: 2500, volume: 35, muted: true, playing: true });
  host.player.onunload();
});
it('restores paused playback and audio settings when changing player location', async () => {
  const host = setup(true, { timeMs: 4000, volume: 42, muted: true, playing: false });
  await host.player.start(4000);
  host.events()?.onReady();
  expect(host.seek).toHaveBeenCalledWith(4, true);
  expect(host.play).not.toHaveBeenCalled();
  expect(host.setVolume).toHaveBeenCalledWith(42);
  expect(host.mute).toHaveBeenCalledOnce();
  host.player.seek(5000);
  expect(host.play).toHaveBeenCalledOnce();
  host.player.onunload();
});

it('pauses and resumes without seeking and reports native playback changes', async () => {
  const host = setup();
  await host.player.start(1000);
  host.events()?.onReady();
  host.seek.mockClear();
  host.player.setPlaying(false);
  expect(host.pause).toHaveBeenCalledOnce();
  expect(host.player.snapshot().playing).toBe(false);
  host.player.setPlaying(true);
  expect(host.player.snapshot().playing).toBe(true);
  expect(host.seek).not.toHaveBeenCalled();
  host.onPlaybackChange.mockClear();
  host.events()?.onStateChange({ data: 2 });
  expect(host.player.snapshot().playing).toBe(false);
  expect(host.onPlaybackChange).toHaveBeenCalledOnce();
  host.events()?.onAutoplayBlocked();
  expect(host.player.snapshot().playing).toBe(false);
  host.player.onunload();
});
it('retains a pause requested before the player becomes ready', async () => {
  const host = setup();
  await host.player.start(1000);
  host.player.setPlaying(false);
  host.events()?.onReady();
  expect(host.play).not.toHaveBeenCalled();
  expect(host.player.snapshot().playing).toBe(false);
  host.player.onunload();
});
