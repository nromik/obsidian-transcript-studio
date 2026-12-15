import type { Diagnostics } from '../diagnostics/diagnostics';
import { t } from '../i18n';
import { Component } from 'obsidian';
import type { Workspace, WorkspaceLeaf } from 'obsidian';
import { VIDEO_VIEW, VideoView } from './video-view';
import type { PlaybackState } from './youtube';
import { YoutubePlayer } from './youtube';

export type VideoLocation = 'inline' | 'window';

/** One player per transcript, regardless of which window displays it. */
export class VideoSession extends Component {
  private replayPending = false;
  private fragment: {
    startMs: number;
    endMs: number;
    original: PlaybackState;
    loop: boolean;
    completed: boolean;
  } | null = null;
  private player: YoutubePlayer | null = null;
  private leaf: WorkspaceLeaf | null = null;
  private generation = 0;
  private closed = false;
  private preserveLayout = false;
  private started = false;
  private visible = true;
  private opening: Promise<void> | null = null;
  private state: PlaybackState = { timeMs: 0, volume: 100, muted: false, playing: true };

  constructor(
    private readonly workspace: Workspace,
    private readonly inlineHost: HTMLElement,
    private readonly id: string,
    private location: VideoLocation,
    private readonly onTime: (timeMs: number) => void,
    private readonly onLocation: (location: VideoLocation) => void = () => {},
    private readonly onPlaybackChange: () => void = () => {},
    private readonly diagnostics?: Diagnostics,
  ) {
    super();
  }

  beginFragment(startMs: number, endMs: number): void {
    if (endMs > startMs)
      this.fragment = {
        startMs,
        endMs,
        original: this.player?.snapshot() ?? this.state,
        loop: false,
        completed: false,
      };
  }

  replayFragment(): void {
    if (this.closed || !this.fragment) return;
    this.replayPending = true;
    void this.play(this.fragment.startMs).catch((error: unknown) =>
      this.diagnostics?.report(error, 'media', 'TS-SERVICE-001'),
    );
  }

  toggleFragment(): void {
    const fragment = this.fragment;
    if (!fragment || this.playing) {
      this.togglePlayback();
      return;
    }
    const time = this.player?.snapshot().timeMs ?? this.state.timeMs;
    if (time < fragment.startMs || time >= fragment.endMs) this.replayFragment();
    else this.togglePlayback();
  }

  loopFragment(): boolean {
    if (!this.fragment) return false;
    this.fragment.loop = !this.fragment.loop;
    return this.fragment.loop;
  }

  endFragment(): void {
    const fragment = this.fragment;
    this.fragment = null;
    this.replayPending = false;
    if (!fragment) return;
    const timeMs = fragment.original.playing
      ? fragment.completed
        ? fragment.endMs
        : (this.player?.snapshot().timeMs ?? this.state.timeMs)
      : fragment.original.timeMs;
    this.state = { ...this.state, timeMs, playing: fragment.original.playing };
    this.player?.seek(timeMs);
    this.player?.setPlaying(fragment.original.playing);
  }

  async play(timeMs: number): Promise<void> {
    if (this.closed) return;
    this.started = true;
    this.visible = true;
    this.state = { ...this.state, timeMs, playing: true };
    if (this.player) this.player.seek(timeMs);
    else await this.ensurePlayer();
    this.onPlaybackChange();
  }

  get playing(): boolean {
    return this.player?.snapshot().playing ?? (this.started && this.state.playing);
  }

  togglePlayback(): void {
    if (this.closed || !this.started) return;
    this.visible = true;
    this.state = { ...this.state, playing: !this.playing };
    if (this.player) this.player.setPlaying(this.state.playing);
    else
      void this.ensurePlayer().catch((error: unknown) => {
        this.state = { ...this.state, playing: false };
        this.player?.setPlaying(false);
        this.onPlaybackChange();
        this.diagnostics?.report(error, 'media', 'TS-SERVICE-001');
      });
    this.onPlaybackChange();
  }

  /** Hidden YouTube never plays; disposal also cancels pending API/player creation. */
  hide(): void {
    if (this.closed) return;
    this.visible = false;
    this.fragment = null;
    this.replayPending = false;
    this.release();
    this.state = { ...this.state, playing: false };
    this.onTime(this.state.timeMs);
    this.onPlaybackChange();
  }

  async show(): Promise<void> {
    if (this.closed) return;
    this.visible = true;
    if (this.started) await this.ensurePlayer();
  }

  async setLocation(location: VideoLocation): Promise<void> {
    if (this.closed || location === this.location) return;
    this.location = location;
    this.release();
    if (this.started && this.visible) await this.ensurePlayer();
  }

  private async ensurePlayer(): Promise<void> {
    if (!this.visible || this.closed || this.player) return;
    if (this.opening) return this.opening;
    const opening = this.mount();
    this.opening = opening;
    try {
      await opening;
    } finally {
      if (this.opening === opening) this.opening = null;
    }
  }

  private async mount(): Promise<void> {
    const generation = this.generation;
    let host = this.inlineHost;
    try {
      if (this.location === 'window') {
        const leaf = this.workspace.openPopoutLeaf({ size: { width: 680, height: 500 } });
        this.leaf = leaf;
        await leaf.setViewState({ type: VIDEO_VIEW, active: true });
        if (generation !== this.generation) {
          if (!this.preserveLayout) leaf.detach();
          return;
        }
        await leaf.loadIfDeferred();
        if (generation !== this.generation) {
          if (!this.preserveLayout) leaf.detach();
          return;
        }
        if (!this.workspace.getLeavesOfType(VIDEO_VIEW).includes(leaf)) {
          this.release();
          return;
        }
        if (!(leaf.view instanceof VideoView))
          throw new Error(t('media.videoSession.couldNotOpenTheVideoWindow'));
        const view = leaf.view;
        view.onClosed = () => {
          if (this.leaf !== leaf) return;
          this.leaf = null;
          this.release();
          this.location = 'inline';
          this.onLocation('inline');
          void this.ensurePlayer();
        };
        host = view.contentEl;
        host.empty();
      }
      if (generation !== this.generation) return;
      host.hidden = false;
      this.player = this.addChild(
        new YoutubePlayer(
          host,
          this.id,
          (timeMs) => {
            if (generation !== this.generation) return;
            const fragment = this.fragment;
            // A seek is asynchronous: ignore old end-position ticks until it lands.
            if (fragment && this.replayPending) {
              if (timeMs < fragment.startMs || timeMs >= fragment.endMs) return;
              this.replayPending = false;
            }
            if (fragment && this.playing && timeMs >= fragment.endMs) {
              fragment.completed = true;
              if (fragment.loop) this.replayFragment();
              else {
                this.player?.setPlaying(false);
                this.player?.seek(fragment.endMs);
                this.player?.setPlaying(false);
              }
            }
            this.onTime(timeMs);
          },
          this.state,
          () => {
            if (generation === this.generation) this.onPlaybackChange();
          },
          this.diagnostics,
        ),
      );
      void this.player.start(this.state.timeMs);
    } catch (error) {
      if (generation === this.generation) {
        this.release();
        if (this.location === 'window') {
          this.location = 'inline';
          this.onLocation('inline');
          await this.ensurePlayer();
        }
        throw error;
      }
    }
  }

  private release(): void {
    // Invalidate pending opens and callbacks before disposing either window.
    this.generation++;
    this.opening = null;
    if (this.player) {
      this.state = this.player.snapshot();
      this.removeChild(this.player);
      this.player = null;
    }
    const leaf = this.leaf;
    this.leaf = null;
    if (leaf?.view instanceof VideoView) leaf.view.onClosed = null;
    if (!this.preserveLayout) leaf?.detach();
    this.inlineHost.hidden = true;
  }

  stop(preserveLayout = false): void {
    if (this.closed) return;
    this.closed = true;
    this.preserveLayout = preserveLayout;
    this.release();
  }

  override onunload(): void {
    this.stop();
  }
}
