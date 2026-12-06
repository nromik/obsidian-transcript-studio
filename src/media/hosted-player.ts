import { t } from '../i18n';
import { bridgeEvent } from './bridge-protocol';
import type { BridgeCommand } from './bridge-protocol';
import type { Player, YoutubeOptions } from './youtube';

declare const __YOUTUBE_PLAYER_URL__: string;
export const HOSTED_PLAYER_URL =
  typeof __YOUTUBE_PLAYER_URL__ === 'string' ? __YOUTUBE_PLAYER_URL__ : '';

export function hostedPlayer(mount: HTMLElement, options: YoutubeOptions, address: string): Player {
  const url = new URL(address);
  if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash) {
    throw new Error(t('media.youtube.invalidHostedAddress'));
  }
  const win = mount.ownerDocument.defaultView;
  if (!win) throw new Error(t('media.youtube.playerWindowIsUnavailable'));
  const token = crypto.randomUUID();
  url.hash = token;
  const frame = mount.createEl('iframe');
  frame.title = t('media.youtube.youTubeTranscriptPlayer');
  frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
  frame.referrerPolicy = 'strict-origin-when-cross-origin';
  frame.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-presentation');
  const channel = new MessageChannel();
  let closed = false;
  let connected = false;
  let seconds = options.playerVars.start;
  let volume = 100;
  let muted = false;
  const send = (command: BridgeCommand): void => {
    if (!closed) channel.port1.postMessage(command);
  };
  const timeout = win.setTimeout(() => {
    if (!closed) options.events.onFailure();
  }, 15000);
  channel.port1.onmessage = ({ data }: MessageEvent<unknown>) => {
    if (closed || !bridgeEvent(data)) return;
    switch (data.type) {
      case 'ready':
        win.clearTimeout(timeout);
        options.events.onReady();
        break;
      case 'snapshot':
        seconds = data.seconds;
        volume = data.volume;
        muted = data.muted;
        break;
      case 'state':
        options.events.onStateChange({ data: data.value });
        break;
      case 'error':
        win.clearTimeout(timeout);
        options.events.onError({ data: data.value });
        break;
      case 'blocked':
        options.events.onAutoplayBlocked();
        break;
      case 'failed':
        win.clearTimeout(timeout);
        options.events.onFailure();
        break;
    }
  };
  frame.onload = () => {
    if (closed || connected) return;
    connected = true;
    frame.contentWindow?.postMessage(
      {
        type: 'transcript-studio-player-v1',
        token,
        videoId: options.videoId,
        start: options.playerVars.start,
        autoplay: options.playerVars.autoplay,
        title: frame.title,
      },
      url.origin,
      [channel.port2],
    );
  };
  frame.src = url.href;
  return {
    seekTo: (value) => {
      seconds = value;
      send({ type: 'seek', value });
    },
    playVideo: () => send({ type: 'play' }),
    pauseVideo: () => send({ type: 'pause' }),
    getCurrentTime: () => seconds,
    getVolume: () => volume,
    setVolume: (value) => {
      volume = value;
      send({ type: 'volume', value });
    },
    isMuted: () => muted,
    mute: () => {
      muted = true;
      send({ type: 'mute' });
    },
    unMute: () => {
      muted = false;
      send({ type: 'unmute' });
    },
    destroy: () => {
      if (closed) return;
      send({ type: 'destroy' });
      closed = true;
      win.clearTimeout(timeout);
      channel.port1.onmessage = null;
      channel.port1.close();
      channel.port2.close();
      frame.onload = null;
      frame.remove();
    },
  };
}
