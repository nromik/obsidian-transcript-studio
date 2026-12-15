import { afterEach, expect, it, vi } from 'vitest';
import { hostedPlayer } from '../src/media/hosted-player';
import { installHostedPage } from '../src/media/hosted-page';
import type { YoutubeOptions } from '../src/media/youtube';
import { bridgeCommand, bridgeEvent } from '../src/media/bridge-protocol';

function options() {
  return {
    videoId: 'M7lc1UVf-VE',
    playerVars: { autoplay: 1, start: 5, playsinline: 1, origin: 'capacitor://localhost' },
    events: {
      onReady: vi.fn(),
      onStateChange: vi.fn(),
      onError: vi.fn(),
      onAutoplayBlocked: vi.fn(),
      onFailure: vi.fn(),
    },
  };
}
function port() {
  return {
    postMessage: vi.fn(),
    close: vi.fn(),
    onmessage: null as null | ((event: { data: unknown }) => void),
  };
}
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it('accepts only bounded playback commands and snapshots', () => {
  for (const value of [
    null,
    {},
    { type: 'seek', value: NaN },
    { type: 'seek', value: -1 },
    { type: 'volume', value: 101 },
    { type: 'eval', value: 'code' },
  ])
    expect(bridgeCommand(value)).toBe(false);
  expect(bridgeCommand({ type: 'seek', value: 5.123 })).toBe(true);
  expect(bridgeEvent({ type: 'snapshot', seconds: Infinity, volume: 50, muted: false })).toBe(
    false,
  );
  expect(bridgeEvent({ type: 'snapshot', seconds: 5.123, volume: 50, muted: false })).toBe(true);
});

function adapter() {
  vi.useFakeTimers();
  const port1 = port();
  const port2 = port();
  vi.stubGlobal(
    'MessageChannel',
    class {
      port1 = port1;
      port2 = port2;
    },
  );
  const frame = {
    title: '',
    allow: '',
    referrerPolicy: '',
    src: '',
    setAttribute: vi.fn(),
    onload: null as null | (() => void),
    remove: vi.fn(),
    contentWindow: { postMessage: vi.fn() },
  };
  const mount = {
    ownerDocument: {
      defaultView: { setTimeout, clearTimeout },
      hidden: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    },
    createEl: () => frame,
  };
  const config = options();
  const player = hostedPlayer(
    mount as unknown as HTMLElement,
    config,
    'https://example.com/player/',
  );
  return { port1, port2, frame, config, player, mount };
}

it('pins the HTTPS destination, transfers a private port and restores controls and state', () => {
  const host = adapter();
  expect(host.frame.src).toMatch(/^https:\/\/example.com\/player\/#/);
  host.frame.onload?.();
  expect(host.frame.contentWindow.postMessage).toHaveBeenCalledWith(
    expect.objectContaining({ type: 'transcript-studio-player-v1', videoId: 'M7lc1UVf-VE' }),
    'https://example.com',
    [host.port2],
  );
  host.port1.onmessage?.({ data: { type: 'ready' } });
  expect(host.config.events.onReady).toHaveBeenCalledOnce();
  host.port1.onmessage?.({ data: { type: 'snapshot', seconds: 8.25, volume: 42, muted: true } });
  expect([host.player.getCurrentTime(), host.player.getVolume(), host.player.isMuted()]).toEqual([
    8.25,
    42,
    true,
  ]);
  host.player.seekTo(12.123, true);
  host.player.playVideo();
  host.player.pauseVideo();
  expect(host.port1.postMessage.mock.calls.map(([value]: unknown[]) => value)).toEqual([
    { type: 'seek', value: 12.123 },
    { type: 'play' },
    { type: 'pause' },
  ]);
  host.port1.onmessage?.({ data: { type: 'error', value: 153 } });
  expect(host.config.events.onError).toHaveBeenCalledWith({ data: 153 });
  host.player.destroy();
  expect(host.port1.close).toHaveBeenCalledOnce();
  expect(host.frame.remove).toHaveBeenCalledOnce();
  expect(vi.getTimerCount()).toBe(0);
});

it('reports unavailable hosting, rejects insecure configuration and cleans up before readiness', () => {
  const host = adapter();
  vi.advanceTimersByTime(15000);
  expect(host.config.events.onFailure).toHaveBeenCalledOnce();
  for (const address of [
    'http://example.com',
    'https://user:pass@example.com',
    'https://example.com/?x=1',
  ]) {
    expect(() =>
      hostedPlayer(host.mount as unknown as HTMLElement, host.config, address),
    ).toThrow();
  }
  host.player.destroy();
  const closed = adapter();
  const late = closed.port1.onmessage;
  closed.player.destroy();
  late?.({ data: { type: 'ready' } });
  vi.advanceTimersByTime(15000);
  expect(closed.config.events.onReady).not.toHaveBeenCalled();
  expect(closed.config.events.onFailure).not.toHaveBeenCalled();
});

it('hosted page verifies the parent and token before loading YouTube and accepts commands only after ready', () => {
  vi.useFakeTimers();
  const token = '12345678-1234-1234-1234-123456789abc';
  const listeners = new Map<string, (event: unknown) => void>();
  const parent = {};
  let config: YoutubeOptions | undefined;
  const seek = vi.fn();
  const destroy = vi.fn();
  const win = {
    parent,
    location: { hash: `#${token}`, protocol: 'https:', origin: 'https://example.com' },
    addEventListener: (type: string, callback: (event: unknown) => void) =>
      listeners.set(type, callback),
    removeEventListener: vi.fn(),
    setInterval,
    clearInterval,
    YT: {
      Player: class {
        constructor(_mount: unknown, value: YoutubeOptions) {
          config = value;
        }
        seekTo = seek;
        playVideo = vi.fn();
        pauseVideo = vi.fn();
        setVolume = vi.fn();
        mute = vi.fn();
        unMute = vi.fn();
        getCurrentTime = () => 2.5;
        getVolume = () => 30;
        isMuted = () => true;
        destroy = destroy;
      },
    },
  };
  const script = { src: '' };
  const frame = { title: '' };
  const doc = {
    getElementById: () => ({}),
    querySelector: (selector: string) => (selector === '#youtube-api' ? script : frame),
  };
  installHostedPage(win as unknown as Window, doc as unknown as Document);
  const channel = port();
  const data = {
    type: 'transcript-studio-player-v1',
    token,
    videoId: 'M7lc1UVf-VE',
    start: 5,
    autoplay: 1,
    title: 'Localized title',
  };
  listeners.get('message')?.({ source: {}, data, ports: [channel] });
  listeners.get('message')?.({
    source: parent,
    data: { ...data, token: 'wrong' },
    ports: [channel],
  });
  expect(script.src).toBe('');
  listeners.get('message')?.({ source: parent, data, ports: [channel] });
  expect(script.src).toBe('https://www.youtube.com/iframe_api');
  vi.advanceTimersByTime(100);
  expect(config?.playerVars.origin).toBe('https://example.com');
  channel.onmessage?.({ data: { type: 'seek', value: 8 } });
  expect(seek).not.toHaveBeenCalled();
  config?.events.onReady();
  expect(frame.title).toBe('Localized title');
  channel.onmessage?.({ data: { type: 'seek', value: 8.123 } });
  expect(seek).toHaveBeenCalledWith(8.123, true);
  vi.advanceTimersByTime(250);
  expect(channel.postMessage).toHaveBeenCalledWith({
    type: 'snapshot',
    seconds: 2.5,
    volume: 30,
    muted: true,
  });
  channel.onmessage?.({ data: { type: 'destroy' } });
  expect(destroy).toHaveBeenCalledOnce();
  expect(vi.getTimerCount()).toBe(0);
});

it('rejects an incompatible ready and ignores late events after failure', () => {
  const host = adapter();
  host.port1.onmessage?.({ data: { type: 'ready', protocolVersion: 2 } });
  host.port1.onmessage?.({ data: { type: 'ready', protocolVersion: 1 } });
  expect(host.config.events.onFailure).toHaveBeenCalledOnce();
  expect(host.config.events.onReady).not.toHaveBeenCalled();
  host.player.destroy();
});

it.each(['missing', 'error'])('reports a %s hosted script loader and cleans up', (failure) => {
  vi.useFakeTimers();
  const listeners = new Map<string, (event: unknown) => void>();
  const parent = {};
  const token = '12345678-1234-1234-1234-123456789abc';
  const win = {
    parent,
    location: { hash: `#${token}`, protocol: 'https:', origin: 'https://example.com' },
    addEventListener: (type: string, callback: (event: unknown) => void) =>
      listeners.set(type, callback),
    removeEventListener: vi.fn(),
    setInterval,
    clearInterval,
  };
  const script = { src: '', onerror: null as (() => void) | null };
  const doc = { querySelector: () => (failure === 'missing' ? null : script) };
  installHostedPage(win as unknown as Window, doc as unknown as Document);
  const channel = port();
  listeners.get('message')?.({
    source: parent,
    data: {
      type: 'transcript-studio-player-v1',
      token,
      videoId: 'M7lc1UVf-VE',
      start: 0,
      autoplay: 0,
      title: 'Video',
    },
    ports: [channel],
  });
  if (failure === 'error') script.onerror?.();
  vi.advanceTimersByTime(11000);
  expect(channel.postMessage).toHaveBeenCalledExactlyOnceWith({ type: 'failed' });
  channel.onmessage?.({ data: { type: 'destroy' } });
  expect(channel.close).toHaveBeenCalledOnce();
  expect(vi.getTimerCount()).toBe(0);
});

it('detects a silent bridge, grants resume grace and removes listeners on disposal', () => {
  const host = adapter();
  host.port1.onmessage?.({ data: { type: 'ready', protocolVersion: 1 } });
  vi.advanceTimersByTime(14000);
  host.port1.onmessage?.({ data: { type: 'snapshot', seconds: 6, volume: 100, muted: false } });
  vi.advanceTimersByTime(14000);
  expect(host.config.events.onFailure).not.toHaveBeenCalled();
  host.mount.ownerDocument.hidden = true;
  vi.advanceTimersByTime(30000);
  expect(host.config.events.onFailure).not.toHaveBeenCalled();
  host.mount.ownerDocument.hidden = false;
  const resume = host.mount.ownerDocument.addEventListener.mock.calls[0]?.[1] as () => void;
  resume();
  vi.advanceTimersByTime(14999);
  expect(host.config.events.onFailure).not.toHaveBeenCalled();
  vi.advanceTimersByTime(1);
  expect(host.config.events.onFailure).toHaveBeenCalledOnce();
  host.player.destroy();
  expect(host.mount.ownerDocument.removeEventListener).toHaveBeenCalledWith(
    'visibilitychange',
    resume,
  );
  expect(vi.getTimerCount()).toBe(0);
});
