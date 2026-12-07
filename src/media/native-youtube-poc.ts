import { Component, MarkdownRenderer, apiVersion } from 'obsidian';
import { MovableModal } from '../views/modal-layout';
import { t } from '../i18n';
import { loadApi } from './youtube';
import type { Player } from './youtube';

type ProbePlayer = Player & {
  getDuration(): number;
  getPlaybackRate(): number;
  setPlaybackRate(rate: number): void;
};

/** Disposable experiment; never participates in Transcript Studio playback. */
export class NativeYoutubePoc extends MovableModal {
  private readonly owner = new Component();
  private readonly abort = new AbortController();
  private player: ProbePlayer | null = null;
  private attached = false;

  override onOpen(): void {
    this.setTitle(t('poc.title'));
    super.onOpen();
    this.owner.load();
    const host = this.contentEl.createDiv();
    const output = this.contentEl.createEl('textarea');
    output.readOnly = true;
    output.rows = 12;
    output.setAttribute('aria-label', t('poc.report'));
    output.style.width = '100%';
    const log = (value: unknown): void => {
      output.value += `${JSON.stringify(value)}\n`;
      output.scrollTop = output.scrollHeight;
    };
    const inspect = (): void => {
      log({ version: apiVersion, userAgent: navigator.userAgent, dom: host.innerHTML });
    };
    const button = (label: string, run: () => void): void => {
      const el = this.contentEl.createEl('button', { text: label });
      el.onclick = () => {
        try {
          run();
        } catch (error) {
          log(String(error));
        }
      };
    };
    button(t('poc.inspect'), inspect);
    button(t('poc.attach'), () => {
      if (this.attached) return;
      const iframe = host.querySelector('iframe');
      if (!iframe) {
        inspect();
        return;
      }
      inspect();
      this.attached = true;
      void loadApi(host.ownerDocument, this.abort.signal)
        .then((api) => {
          if (this.abort.signal.aborted) return;
          // Attribute-only trial: do not rewrite src, origin, referrer policy or host markup.
          iframe.setAttribute('enablejsapi', 'true');
          this.player = new api.Player(iframe, {
            videoId: 'u4ZoJKF_VuA',
            playerVars: {
              autoplay: 0,
              start: 0,
              playsinline: 1,
              origin: host.ownerDocument.location.origin,
            },
            events: {
              onReady: () => {
                log({ event: 'ready' });
                inspect();
              },
              onStateChange: ({ data }) => log({ event: 'state', data }),
              onError: ({ data }) => log({ event: 'error', data }),
              onAutoplayBlocked: () => log({ event: 'autoplayBlocked' }),
              onFailure: () => log({ event: 'failure' }),
            },
          }) as ProbePlayer;
          inspect();
        })
        .catch((error: unknown) => {
          if (!this.abort.signal.aborted) log(String(error));
        });
    });
    button(t('poc.play'), () => this.player?.playVideo());
    button(t('poc.pause'), () => this.player?.pauseVideo());
    button(t('poc.seek'), () => this.player?.seekTo(30, true));
    button(t('poc.rate'), () => this.player?.setPlaybackRate(1.5));
    button(t('poc.sample'), () =>
      log({
        currentTime: this.player?.getCurrentTime(),
        duration: this.player?.getDuration(),
        playbackRate: this.player?.getPlaybackRate(),
      }),
    );
    void MarkdownRenderer.render(
      this.app,
      '![](https://www.youtube.com/watch?v=u4ZoJKF_VuA)',
      host,
      '',
      this.owner,
    )
      .then(() => {
        if (!this.abort.signal.aborted) inspect();
      })
      .catch((error: unknown) => log(String(error)));
  }

  override onClose(): void {
    this.abort.abort();
    this.player?.destroy();
    this.player = null;
    this.owner.unload();
    this.contentEl.empty();
    super.onClose();
  }
}
