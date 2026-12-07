import { afterEach, expect, it, vi } from 'vitest';
const bridge = vi.hoisted(() => vi.fn());
afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
});
vi.mock('obsidian', () => ({
  Component: class {},
  Platform: { isIosApp: true },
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
  const actions: { tag: string; text?: string; href?: string; onclick?: () => void }[] = [];
  const mount = {
    remove: vi.fn(),
    createEl: (tag: string, properties: { text?: string; href?: string }) => {
      const action = { tag, ...properties };
      actions.push(action);
      return action;
    },
  };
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
  expect(actions.map((action) => action.text)).toEqual(['Retry', 'Open in YouTube']);
  expect(actions[1]?.href).toBe('https://www.youtube.com/watch?v=M7lc1UVf-VE');
  actions[0]?.onclick?.();
  expect(remote.destroy).toHaveBeenCalledOnce();
  expect(bridge).toHaveBeenCalledTimes(2);
  expect(mount.remove).toHaveBeenCalledOnce();
  player.onunload();
  expect(remote.destroy).toHaveBeenCalledTimes(2);
});
