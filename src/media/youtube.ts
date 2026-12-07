import type { Diagnostics } from '../diagnostics/diagnostics';
import { t } from '../i18n';
import { Component, Platform, MarkdownRenderer } from 'obsidian';
import type { App } from 'obsidian';
import { hostedPlayer, HOSTED_PLAYER_URL } from './hosted-player';

export interface Player {
  seekTo(seconds: number, allowSeekAhead: boolean): void;
  playVideo(): void;
  pauseVideo(): void;
  getCurrentTime(): number;
  getVolume(): number;
  setVolume(volume: number): void;
  isMuted(): boolean;
  mute(): void;
  unMute(): void;
  destroy(): void;
}
export interface YoutubeOptions {
  videoId: string;
  playerVars: { autoplay: number; start: number; playsinline: number; origin: string };
  events: {
    onReady(): void;
    onStateChange(event: { data: number }): void;
    onError(event: { data: number }): void;
    onAutoplayBlocked(): void;
    onFailure(): void;
  };
}
export interface IosPlayback {
  app: App;
  sourcePath: string;
  mode(): string;
}

interface YoutubeApi {
  Player: new (
    element: HTMLElement,
    options: YoutubeOptions | Pick<YoutubeOptions, 'events'>,
  ) => Player;
}
declare global {
  interface Window {
    YT?: YoutubeApi;
  }
}

/** Official API, loaded only after an explicit playback action. */
export async function loadApi(doc: Document, signal: AbortSignal): Promise<YoutubeApi> {
  const win = doc.defaultView;
  if (!win) throw new Error(t('media.youtube.playerWindowIsUnavailable'));
  if (win.YT?.Player) return win.YT;
  if (!doc.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
    const script = doc.createElement('script');
    script.src = 'https://www.youtube.com/iframe_api';
    doc.head.append(script);
  }
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(new Error(t('media.youtube.playerClosed')));
      return;
    }
    let attempts = 0;
    const cancel = (): void => {
      win.clearInterval(timer);
      reject(new Error(t('media.youtube.playerClosed')));
    };
    signal.addEventListener('abort', cancel, { once: true });
    const timer = win.setInterval(() => {
      if (win.YT?.Player) {
        signal.removeEventListener('abort', cancel);
        win.clearInterval(timer);
        resolve(win.YT);
      } else if (++attempts >= 100) {
        signal.removeEventListener('abort', cancel);
        win.clearInterval(timer);
        reject(new Error(t('media.youtube.youTubeAPIDidNotLoadCheckYour')));
      }
    }, 100);
  });
}

export interface PlaybackState {
  readonly timeMs: number;
  readonly volume: number;
  readonly muted: boolean;
  readonly playing: boolean;
}

export class YoutubePlayer extends Component {
  private readonly abort = new AbortController();
  private player: Player | null = null;
  private closed = false;
  private ready = false;
  private readyTimeout: number | null = null;
  private pendingMs = 0;
  private timer: number | null = null;
  private readonly volume: number;
  private readonly muted: boolean;
  private playing: boolean;
  private readonly status: HTMLElement;
  private readonly mount: HTMLElement;

  constructor(
    private readonly container: HTMLElement,
    private readonly id: string,
    private readonly onTime: (timeMs: number) => void,
    initial?: PlaybackState,
    private readonly onPlaybackChange: () => void = () => {},
    private readonly diagnostics?: Diagnostics,
    private readonly iosPlayback?: IosPlayback,
  ) {
    super();
    this.volume = initial?.volume ?? 100;
    this.muted = initial?.muted ?? false;
    this.playing = initial?.playing ?? true;
    this.status = container.createEl('p', { attr: { role: 'status' } });
    this.mount = container.createDiv();
  }

  seek(timeMs: number): void {
    if (this.closed) return;
    this.playing = true;
    this.pendingMs = timeMs;
    if (this.ready && this.player) {
      this.player.seekTo(timeMs / 1000, true);
      this.player.playVideo();
    }
  }

  setPlaying(playing: boolean): void {
    if (this.closed) return;
    this.playing = playing;
    if (this.ready && this.player) {
      if (playing) this.player.playVideo();
      else this.player.pauseVideo();
    }
    this.onPlaybackChange();
  }

  async start(timeMs: number): Promise<void> {
    if (this.closed) return;
    this.pendingMs = timeMs;
    this.status.textContent = t('media.youtube.loadingYouTube');
    try {
      const native = Platform.isIosApp && this.iosPlayback?.mode() === 'embed';
      const hosted = Platform.isIosApp && !native && HOSTED_PLAYER_URL !== '';
      const nativeFrame = native ? await this.renderNativeEmbed() : null;
      if (this.closed) return;
      if (hosted) this.status.textContent = t('media.youtube.loadingHostedYouTube');
      const options: YoutubeOptions = {
        videoId: this.id,
        playerVars: {
          autoplay: this.playing ? 1 : 0,
          start: Math.floor(this.pendingMs / 1000),
          playsinline: 1,
          origin: this.container.ownerDocument.location.origin,
        },
        events: {
          onReady: () => {
            if (this.closed) return;
            this.ready = true;
            this.clearReadyTimeout();
            this.status.textContent = t('media.youtube.ifPlaybackDoesNotStartPressPlay');
            this.applyVolume();
            this.player?.seekTo(this.pendingMs / 1000, true);
            if (this.playing) this.player?.playVideo();
            else this.player?.pauseVideo();
          },
          onStateChange: ({ data }) => {
            this.stopTimer();
            if (this.closed) return;
            if (data === 1) this.playing = true;
            else if (data === 0 || data === 2) this.playing = false;
            this.onPlaybackChange();
            if (data !== 1) return;
            this.status.textContent = '';
            this.timer =
              this.container.ownerDocument.defaultView?.setInterval(() => {
                if (this.player && !this.closed) {
                  this.onTime(this.player.getCurrentTime() * 1000);
                }
              }, 250) ?? null;
          },
          onError: ({ data }) => {
            this.clearReadyTimeout();
            this.stopTimer();
            if (this.closed) return;
            this.playing = false;
            this.onPlaybackChange();
            this.diagnostics?.report(
              null,
              'media',
              data === 153 ? 'TS-YOUTUBE-153' : 'TS-SERVICE-001',
            );
            this.status.textContent = t('media.youtube.youTubePlaybackUnavailableError', {
              data: data,
            });
          },
          onFailure: () => {
            if (this.closed) return;
            this.stopTimer();
            this.playing = false;
            this.onPlaybackChange();
            this.diagnostics?.report(null, 'media', 'TS-SERVICE-001');
            this.status.textContent = t(
              native ? 'media.youtube.embedUnavailable' : 'media.youtube.hostedPlayerUnavailable',
            );
          },
          onAutoplayBlocked: () => {
            if (this.closed) return;
            this.playing = false;
            this.onPlaybackChange();
            this.status.textContent = t('media.youtube.pressPlayInTheVideoToStart');
          },
        },
      };
      if (hosted) {
        this.player = hostedPlayer(this.mount, options, HOSTED_PLAYER_URL);
      } else {
        const api = await loadApi(this.container.ownerDocument, this.abort.signal);
        if (this.closed) return;
        if (nativeFrame) {
          nativeFrame.setAttribute('enablejsapi', 'true');
          this.readyTimeout =
            this.container.ownerDocument.defaultView?.setTimeout(() => {
              if (!this.closed && !this.ready) options.events.onFailure();
            }, 15000) ?? null;
        }
        this.player = new api.Player(
          nativeFrame ?? this.mount,
          nativeFrame ? { events: options.events } : options,
        );
      }
      const iframe = this.container.querySelector('iframe');
      if (iframe && !native) {
        iframe.title = t('media.youtube.youTubeTranscriptPlayer');
        iframe.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
        iframe.referrerPolicy = 'strict-origin-when-cross-origin';
      }
    } catch (error) {
      this.clearReadyTimeout();
      if (!this.closed) {
        this.playing = false;
        this.onPlaybackChange();
        this.diagnostics?.report(error, 'media', 'TS-SERVICE-001');
        this.status.textContent = t('diagnostics.operationFailed');
      }
    }
  }

  private async renderNativeEmbed(): Promise<HTMLIFrameElement> {
    const context = this.iosPlayback;
    if (!context) throw new Error(t('media.youtube.embedUnavailable'));
    await MarkdownRenderer.render(
      context.app,
      `![](https://www.youtube.com/watch?v=${this.id})`,
      this.mount,
      context.sourcePath,
      this,
    );
    const win = this.mount.ownerDocument.defaultView;
    if (!win || this.closed) throw new Error(t('media.youtube.playerClosed'));
    return new Promise((resolve, reject) => {
      let attempts = 0;
      const finish = (): void => {
        win.clearInterval(timer);
        this.abort.signal.removeEventListener('abort', cancel);
      };
      const cancel = (): void => {
        finish();
        reject(new Error(t('media.youtube.playerClosed')));
      };
      const timer = win.setInterval(() => {
        const iframe = this.mount.querySelector('iframe');
        if (iframe) {
          finish();
          resolve(iframe);
        } else if (++attempts >= 100) {
          finish();
          reject(new Error(t('media.youtube.embedUnavailable')));
        }
      }, 100);
      this.abort.signal.addEventListener('abort', cancel, { once: true });
    });
  }

  private clearReadyTimeout(): void {
    if (this.readyTimeout !== null)
      this.container.ownerDocument.defaultView?.clearTimeout(this.readyTimeout);
    this.readyTimeout = null;
  }

  snapshot(): PlaybackState {
    return {
      timeMs: this.ready && this.player ? this.player.getCurrentTime() * 1000 : this.pendingMs,
      volume: this.ready && this.player ? this.player.getVolume() : this.volume,
      muted: this.ready && this.player ? this.player.isMuted() : this.muted,
      playing: this.playing,
    };
  }

  private applyVolume(): void {
    if (this.ready && this.player && !this.closed) {
      this.player.setVolume(this.volume);
      if (this.muted) this.player.mute();
      else this.player.unMute();
    }
  }

  private stopTimer(): void {
    if (this.timer !== null) this.container.ownerDocument.defaultView?.clearInterval(this.timer);
    this.timer = null;
  }

  override onunload(): void {
    this.closed = true;
    this.abort.abort();
    this.clearReadyTimeout();
    this.stopTimer();
    this.player?.destroy();
    this.player = null;
    this.container.empty();
  }
}
