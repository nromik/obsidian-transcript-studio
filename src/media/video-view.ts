import { t } from '../i18n';
import { ItemView } from 'obsidian';

export const VIDEO_VIEW = 'transcript-studio-video';

/** Native workspace leaf: moving/resizing the window remains Obsidian's responsibility. */
export class VideoView extends ItemView {
  onClosed: (() => void) | null = null;

  override getViewType(): string {
    return VIDEO_VIEW;
  }

  override getDisplayText(): string {
    return t('media.videoView.transcriptVideo');
  }

  override async onOpen(): Promise<void> {
    this.contentEl.addClass('transcript-studio', 'transcript-studio-video-window');
    this.contentEl.createEl('p', {
      text: t('media.videoView.clickTranscriptTextToPlayItsVideo'),
    });
  }

  override async onClose(): Promise<void> {
    this.onClosed?.();
    this.onClosed = null;
    this.contentEl.empty();
  }
}
