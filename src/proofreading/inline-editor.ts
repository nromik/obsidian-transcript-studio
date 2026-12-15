import { t } from '../i18n';
import { Component, setIcon, setTooltip } from 'obsidian';

export class InlineSegmentEditor extends Component {
  private readonly host: HTMLElement;
  private readonly input: HTMLTextAreaElement;
  private readonly saveButton: HTMLButtonElement;
  private readonly cancelButton: HTMLButtonElement;
  private readonly status: HTMLElement;
  private readonly original: string;
  private playButton: HTMLButtonElement | null = null;
  private readonly saveAllButton: HTMLButtonElement | null;
  private recoveryButtons: HTMLButtonElement[] = [];
  private saving = false;
  private closed = false;

  constructor(
    container: HTMLElement,
    text: string,
    private readonly onSave: (text: string) => Promise<void>,
    private readonly onCancel: (canceledText?: string) => void,
    playback?: { replay: () => void; toggle: () => void; loop: () => boolean },
    private readonly onSaveAll?: (text: string) => Promise<void>,
    recovery?: { text: string },
  ) {
    super();
    this.original = text;
    this.host = container.createDiv({ cls: 'transcript-studio-inline-editor' });
    this.input = this.host.createEl('textarea', {
      attr: { 'aria-label': t('proofreading.inlineEditor.editSegmentText'), rows: '1' },
    });
    this.input.value = text;
    if (recovery) {
      const offer = this.host.createDiv({ cls: 'transcript-studio-draft-recovery' });
      this.input.before(offer);
      offer.createEl('p', { text: t('proofreading.inlineEditor.canceledTextAvailable') });
      const actions = offer.createDiv({ cls: 'transcript-studio-draft-actions' });
      const restore = actions.createEl('button', {
        text: t('proofreading.inlineEditor.restoreCanceledText'),
      });
      restore.onclick = () => {
        if (this.saving || this.closed) return;
        this.input.value = recovery.text;
        offer.remove();
        resize();
        this.focus();
      };
      const dismiss = actions.createEl('button', {
        cls: 'clickable-icon transcript-studio-draft-dismiss',
        attr: { type: 'button', 'aria-label': t('proofreading.inlineEditor.dismissRecovery') },
      });
      setIcon(dismiss, 'x');
      setTooltip(dismiss, t('proofreading.inlineEditor.dismissRecovery'));
      dismiss.onclick = () => {
        if (this.saving || this.closed) return;
        offer.remove();
        this.focus();
      };
      this.recoveryButtons = [restore, dismiss];
    }
    const actions = this.host.createDiv({ cls: 'transcript-studio-edit-actions' });
    if (playback) {
      for (const [icon, label, action] of [
        ['rotate-ccw', t('proofreading.inlineEditor.replayFragment'), playback.replay],
        ['play', t('proofreading.inlineEditor.playPauseFragment'), playback.toggle],
        ['repeat', t('proofreading.inlineEditor.loopFragment'), () => playback.loop()],
      ] as const) {
        const button = actions.createEl('button', { attr: { 'aria-label': label } });
        if (icon === 'play') this.playButton = button;
        setIcon(button, icon);
        setTooltip(button, label);
        button.onclick = () => {
          const active = action();
          if (icon === 'repeat') button.setAttribute('aria-pressed', String(active));
        };
      }
    }
    const editActions = actions.createDiv({ cls: 'transcript-studio-edit-buttons' });
    this.cancelButton = editActions.createEl('button', { text: t('chapters.importModal.cancel') });
    this.saveButton = editActions.createEl('button', { text: t('ui.save'), cls: 'mod-cta' });
    this.saveAllButton = onSaveAll
      ? editActions.createEl('button', { text: t('proofreading.inlineEditor.saveForAll') })
      : null;
    if (this.saveAllButton)
      this.saveAllButton.onclick = () => {
        void this.save(true);
      };
    this.status = this.host.createEl('p', { attr: { role: 'status' } });
    this.saveButton.onclick = () => {
      void this.save();
    };
    const cancel = (): void => {
      if (!this.saving && !this.closed) this.onCancel();
    };
    this.cancelButton.onclick = () => {
      if (!this.saving && !this.closed) this.onCancel(this.input.value);
    };
    setTooltip(this.cancelButton, t('proofreading.inlineEditor.cancelRecoveryHint'));
    this.input.onkeydown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        if (
          !this.dirty ||
          this.input.ownerDocument?.defaultView?.confirm(
            t('proofreading.inlineEditor.discardUnsavedChanges'),
          )
        )
          cancel();
      }
      if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        void this.save();
      }
    };
    const resize = (): void => {
      this.input.setCssProps({ '--ts-editor-height': 'auto' });
      this.input.setCssProps({ '--ts-editor-height': `${this.input.scrollHeight + 2}px` });
    };
    this.input.oninput = resize;
    const Observer = this.input.ownerDocument?.defaultView?.ResizeObserver;
    if (Observer) {
      const observer = new Observer(resize);
      observer.observe(container);
      this.register(() => observer.disconnect());
    }
    resize();
    this.focus();
  }

  updatePlayback(playing: boolean): void {
    if (!this.playButton || this.closed) return;
    const label = playing
      ? t('proofreading.inlineEditor.pauseFragment')
      : t('proofreading.inlineEditor.playFragment');
    setIcon(this.playButton, playing ? 'pause' : 'play');
    this.playButton.setAttribute('aria-label', label);
    setTooltip(this.playButton, label);
  }

  get dirty(): boolean {
    return this.input.value !== this.original;
  }

  focus(): void {
    this.input.focus();
  }

  private async save(all = false): Promise<void> {
    if (this.saving || this.closed) return;
    this.saving = true;
    for (const button of this.recoveryButtons) button.disabled = true;
    this.saveButton.disabled = true;
    if (this.saveAllButton) this.saveAllButton.disabled = true;
    this.cancelButton.disabled = true;
    this.input.readOnly = true;
    this.status.textContent = t('proofreading.inlineEditor.saving');
    try {
      await (all && this.onSaveAll ? this.onSaveAll : this.onSave)(this.input.value);
    } catch {
      if (!this.closed) this.status.textContent = t('diagnostics.draftRetained');
    } finally {
      this.saving = false;
      if (!this.closed) {
        for (const button of this.recoveryButtons) button.disabled = false;
        this.saveButton.disabled = false;
        if (this.saveAllButton) this.saveAllButton.disabled = false;
        this.cancelButton.disabled = false;
        this.input.readOnly = false;
      }
    }
  }

  override onunload(): void {
    this.closed = true;
    this.host.remove();
  }
}
