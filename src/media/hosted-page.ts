import { BRIDGE_PROTOCOL_VERSION, bridgeCommand } from './bridge-protocol';
import type { BridgeEvent } from './bridge-protocol';
import type { Player } from './youtube';

/** This entry is bundled separately; no Obsidian runtime or transcript data is included. */
export function installHostedPage(win: Window, doc: Document): void {
  const token = win.location.hash.slice(1);
  if (win.parent === win || !/^[a-f0-9-]{36}$/.test(token) || win.location.protocol !== 'https:')
    return;
  const onHandshake = (event: MessageEvent<unknown>): void => {
    const data = event.data;
    if (
      event.source !== win.parent ||
      !data ||
      typeof data !== 'object' ||
      !('type' in data) ||
      data.type !== 'transcript-studio-player-v1' ||
      !('token' in data) ||
      data.token !== token ||
      !event.ports[0] ||
      !('videoId' in data) ||
      typeof data.videoId !== 'string' ||
      !/^[\w-]{11}$/.test(data.videoId) ||
      !('start' in data) ||
      typeof data.start !== 'number' ||
      !Number.isFinite(data.start) ||
      data.start < 0 ||
      !('autoplay' in data) ||
      (data.autoplay !== 0 && data.autoplay !== 1) ||
      !('title' in data) ||
      typeof data.title !== 'string' ||
      data.title.length > 200
    )
      return;
    const { videoId, start, autoplay, title } = data;
    win.removeEventListener('message', onHandshake);
    const port = event.ports[0];
    if ('protocolVersion' in data && data.protocolVersion !== BRIDGE_PROTOCOL_VERSION) {
      port.postMessage({ type: 'failed' });
      port.close();
      return;
    }
    let player: Player | undefined;
    let ready = false;
    let closed = false;
    const send = (message: BridgeEvent): void => {
      if (!closed) port.postMessage(message);
    };
    const timer = win.setInterval(() => {
      if (ready && player)
        send({
          type: 'snapshot',
          seconds: player.getCurrentTime(),
          volume: player.getVolume(),
          muted: player.isMuted(),
        });
    }, 250);
    const dispose = (): void => {
      if (closed) return;
      closed = true;
      win.clearInterval(loading);
      win.clearInterval(timer);
      win.removeEventListener('pagehide', dispose);
      player?.destroy();
      port.onmessage = null;
      port.close();
    };
    win.addEventListener('pagehide', dispose, { once: true });
    port.onmessage = ({ data: command }: MessageEvent<unknown>) => {
      if (closed || !bridgeCommand(command)) return;
      if (command.type === 'destroy') {
        dispose();
        return;
      }
      if (!ready || !player) return;
      switch (command.type) {
        case 'seek':
          player.seekTo(command.value, true);
          break;
        case 'volume':
          player.setVolume(command.value);
          break;
        case 'play':
          player.playVideo();
          break;
        case 'pause':
          player.pauseVideo();
          break;
        case 'mute':
          player.mute();
          break;
        case 'unmute':
          player.unMute();
          break;
      }
    };
    let attempts = 0;
    const loading = win.setInterval(() => {
      if (closed) return;
      if (!win.YT?.Player) {
        if (++attempts >= 100) {
          win.clearInterval(loading);
          send({ type: 'failed' });
        }
        return;
      }
      win.clearInterval(loading);
      const mount = doc.getElementById('player');
      if (!mount) {
        send({ type: 'failed' });
        return;
      }
      try {
        player = new win.YT.Player(mount, {
          videoId,
          playerVars: { autoplay, start, playsinline: 1, origin: win.location.origin },
          events: {
            onReady: () => {
              if (closed) return;
              ready = true;
              const frame = doc.querySelector('iframe');
              if (frame) frame.title = title;
              send({ type: 'ready', protocolVersion: BRIDGE_PROTOCOL_VERSION });
            },
            onStateChange: ({ data: value }) => send({ type: 'state', value }),
            onError: ({ data: value }) => send({ type: 'error', value }),
            onAutoplayBlocked: () => send({ type: 'blocked' }),
            onFailure: () => send({ type: 'failed' }),
          },
        });
      } catch {
        send({ type: 'failed' });
      }
    }, 100);
    // The standalone HTML declares this loader; only a validated handshake starts it.
    const script = doc.querySelector<HTMLScriptElement>('#youtube-api');
    if (!script) {
      win.clearInterval(loading);
      send({ type: 'failed' });
      return;
    }
    script.onerror = () => {
      win.clearInterval(loading);
      send({ type: 'failed' });
    };
    script.src = 'https://www.youtube.com/iframe_api';
  };
  win.addEventListener('message', onHandshake);
}

if (typeof window !== 'undefined') installHostedPage(window, window.document);
