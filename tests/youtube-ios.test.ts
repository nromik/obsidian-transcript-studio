import type { App } from 'obsidian';
import { afterEach, expect, it, vi } from 'vitest';
const bridge = vi.hoisted(() => vi.fn());
const render = vi.hoisted(() => vi.fn());
afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
});
vi.mock('obsidian', () => ({
  Component: class {},
  Platform: { isIosApp: true },
  MarkdownRenderer: { render },
}));
vi.mock('../src/media/hosted-player', () => ({
  HOSTED_PLAYER_URL: 'https://example.com/player/',
  hostedPlayer: bridge,
}));
import { YoutubePlayer } from '../src/media/youtube';
import type { YoutubeOptions } from '../src/media/youtube';
import { Diagnostics } from '../src/diagnostics/diagnostics';
import { reportEvents } from '../src/support/report';

it('routes explicit iOS playback through HTTPS and retains seek, pause and error-153 diagnostics', async () => {
  const nativeApi = vi.fn();
  const mount = {};
  const status = { textContent: '' };
  const container = {
    ownerDocument: {
      defaultView: { YT: { Player: nativeApi } },
      location: { origin: 'capacitor://localhost' },
    },
    createEl: () => status,
    createDiv: () => mount,
    querySelector: () => null,
    empty: vi.fn(),
  };
  const seekTo = vi.fn();
  const pauseVideo = vi.fn();
  const remote = {
    seekTo,
    pauseVideo,
    playVideo: vi.fn(),
    destroy: vi.fn(),
    setVolume: vi.fn(),
    unMute: vi.fn(),
    getCurrentTime: () => 4,
    getVolume: () => 80,
    isMuted: () => false,
  };
  let config: YoutubeOptions | undefined;
  bridge.mockImplementation((_mount: unknown, options: YoutubeOptions) => {
    config = options;
    return remote;
  });
  const diagnostics = new Diagnostics();
  const player = new YoutubePlayer(
    container as unknown as HTMLElement,
    'M7lc1UVf-VE',
    vi.fn(),
    { timeMs: 1234, volume: 80, muted: false, playing: false },
    vi.fn(),
    diagnostics,
  );
  expect(bridge).not.toHaveBeenCalled();
  await player.start(1234);
  expect(nativeApi).not.toHaveBeenCalled();
  expect(bridge).toHaveBeenCalledWith(mount, expect.any(Object), 'https://example.com/player/');
  config?.events.onReady();
  expect(seekTo).toHaveBeenCalledWith(1.234, true);
  expect(pauseVideo).toHaveBeenCalledOnce();
  player.seek(5432);
  expect(seekTo).toHaveBeenLastCalledWith(5.432, true);
  config?.events.onError({ data: 153 });
  expect(reportEvents(diagnostics.snapshot(), false)).toEqual([
    expect.objectContaining({ code: 'TS-YOUTUBE-153', component: 'media' }),
  ]);
  player.onunload();
  expect(remote.destroy).toHaveBeenCalledOnce();
});

function nativeSetup() {
  vi.useFakeTimers();
  const frame = { setAttribute: vi.fn(), src: 'https://www.youtube.com/embed/M7lc1UVf-VE' };
  const mount = {
    ownerDocument: { defaultView: { setInterval, clearInterval } },
    querySelector: () => frame,
  };
  const status = { textContent: '' };
  const remote = {
    seekTo: vi.fn(),
    playVideo: vi.fn(),
    pauseVideo: vi.fn(),
    destroy: vi.fn(),
    setVolume: vi.fn(),
    unMute: vi.fn(),
    getCurrentTime: () => 2,
    getVolume: () => 100,
    isMuted: () => false,
  };
  let config: Pick<YoutubeOptions, 'events'> | undefined;
  const api = vi.fn(function (_frame: unknown, options: Pick<YoutubeOptions, 'events'>) {
    config = options;
    return remote;
  });
  const container = {
    ownerDocument: {
      defaultView: { YT: { Player: api }, setTimeout, clearTimeout },
      location: { origin: 'capacitor://localhost' },
    },
    createEl: () => status,
    createDiv: () => mount,
    querySelector: () => frame,
    empty: vi.fn(),
  };
  const app = {} as App;
  render.mockResolvedValue(undefined);
  const player = new YoutubePlayer(
    container as unknown as HTMLElement,
    'M7lc1UVf-VE',
    vi.fn(),
    { timeMs: 0, volume: 100, muted: false, playing: false },
    vi.fn(),
    undefined,
    { app, sourcePath: 'test.md', mode: () => 'embed' },
  );
  return { player, frame, api, remote, mount, app, status, config: () => config };
}

it('uses native Markdown iframe for Embed without Pages or rewriting its source', async () => {
  const probe = nativeSetup();
  const opening = probe.player.start(2500);
  await vi.advanceTimersByTimeAsync(100);
  await opening;
  expect(render).toHaveBeenCalledWith(
    probe.app,
    '![](https://www.youtube.com/watch?v=M7lc1UVf-VE)',
    probe.mount,
    'test.md',
    probe.player,
  );
  expect(bridge).not.toHaveBeenCalled();
  expect(probe.api).toHaveBeenCalledWith(probe.frame, { events: expect.any(Object) });
  expect(probe.frame.src).toBe('https://www.youtube.com/embed/M7lc1UVf-VE');
  probe.config()?.events.onReady();
  expect(probe.remote.seekTo).toHaveBeenCalledWith(2.5, true);
  expect(probe.remote.pauseVideo).toHaveBeenCalledOnce();
  probe.player.seek(8000);
  expect(probe.remote.seekTo).toHaveBeenLastCalledWith(8, true);
  probe.player.onunload();
  expect(probe.remote.destroy).toHaveBeenCalledOnce();
  expect(vi.getTimerCount()).toBe(0);
});

it('reports Embed connection timeout without falling back to Pages', async () => {
  const probe = nativeSetup();
  const opening = probe.player.start(0);
  await vi.advanceTimersByTimeAsync(100);
  await opening;
  await vi.advanceTimersByTimeAsync(15000);
  expect(probe.status.textContent).toContain('Native embed control did not connect');
  expect(bridge).not.toHaveBeenCalled();
  probe.player.onunload();
});

it('cancels pending native iframe discovery when closed', async () => {
  const probe = nativeSetup();
  const opening = probe.player.start(0);
  await Promise.resolve();
  probe.player.onunload();
  await opening;
  expect(probe.api).not.toHaveBeenCalled();
  expect(vi.getTimerCount()).toBe(0);
});

it('clears the connection timeout if native API construction fails', async () => {
  const probe = nativeSetup();
  probe.api.mockImplementation(() => {
    throw new Error('SDK construction failed');
  });
  const opening = probe.player.start(0);
  await vi.advanceTimersByTimeAsync(100);
  await opening;
  expect(vi.getTimerCount()).toBe(0);
  expect(bridge).not.toHaveBeenCalled();
  probe.player.onunload();
});
