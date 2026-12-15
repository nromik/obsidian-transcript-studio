import { requireApiVersion } from 'obsidian';
import { destructiveButton } from './views/destructive-button';
import { annotationEditorAnchor } from './annotations/editor-anchor';
import { editableAnnotationText } from './annotations/content';
import { formatCommentCreationDate } from './annotations/native-format';
import type { CommentMetadata } from './annotations/native-format';
import { anchorQuote } from './annotations/anchor';
import { cursorSourceOffset, selectedSourceSpan } from './annotations/selection';
import type { TextSelection } from './annotations/selection';
import { writeCallout } from './annotations/callout';
import { AnnotationBrowser } from './annotations/browser';
import type { AnnotationPreviewLayout } from './annotations/editor';
import { AnnotationEditor } from './annotations/editor';
import {
  createAnnotation,
  createCalloutAnnotation,
  editAnnotation,
  deleteAnnotation,
} from './annotations/edit';
import { readAnnotations, type Annotation, type AnnotationKind } from './annotations/reader';
import {
  annotationPlacements,
  placementAllowed,
  placementExcerpt,
  type AnnotationPosition,
} from './annotations/placement';
import { renderAnnotations } from './annotations/render';
import { placeAnnotationMarker } from './annotations/marker';
import { followScrollDelta, followZone, type FollowZone } from './media/follow';
import { ReportModal, diagnosticLogs } from './support/report-modal';
import { FEEDBACK_REPOSITORY } from './support/config';
import { Diagnostics } from './diagnostics/diagnostics';
import { t, setLocale } from './i18n';
import { appLocale } from './i18n/obsidian';
import { mountStickySpeaker } from './views/sticky-speaker';
import type { SpeakerRun } from './views/sticky-speaker';
import { speakerPickerColor } from './views/speaker-picker-color';
import { renameSpeaker } from './speakers/rename';
import { renderSpeaker } from './views/speaker-renderer';
import { SPEAKER_APPEARANCE, SPEAKER_STYLES, speakerColor } from './views/speaker-appearance';
import { renameChapter } from './chapters/rename';
import {
  ENCLOSURES,
  MARKERS,
  validTimestampFormat,
  parsePreviewTime,
} from './views/timestamp-appearance';
import { renderTimestamp, prependSegmentTimestamp } from './views/timestamp-renderer';
import {
  apiVersion,
  Component,
  ToggleComponent,
  setIcon,
  setTooltip,
  ItemView,
  MarkdownRenderer,
  MarkdownView,
  Menu,
  Notice,
  Platform,
  parseYaml,
  Plugin,
  PluginSettingTab,
  Setting,
  TFile,
} from 'obsidian';
import type {
  App,
  ViewState,
  ViewStateResult,
  WorkspaceLeaf,
  SettingDefinitionRender,
} from 'obsidian';
import { activation, setActivation } from './activation';
import { chapterEditorsMatch, ChapterImportModal } from './chapters/import-modal';

import {
  displayTime,
  formatDisplayTime,
  timestampsVisible,
  PROFILES,
  projectTranscript,
  readProfiles,
} from './views/projection';
import type { SavedProfile, ViewOptions } from './views/projection';
import { parseTranscript } from './transcript/parser';
import { transcriptDiagnostics } from './transcript/diagnostics';
import { restoreChapterImport } from './chapters/chapters';
import { readChapterSettings } from './chapters/dialog-settings';

import { ExportModal } from './export/export-modal';

import { activeSegment, youtubeId } from './media/timing';
import { VideoSession } from './media/video-session';
import type { VideoLocation } from './media/video-session';
import { VIDEO_VIEW, VideoView } from './media/video-view';

import { writeSource } from './source-write';
import { segmentDraft, editSegment } from './proofreading/segment-edit';
import type { TextChange } from './proofreading/segment-edit';
import { InlineSegmentEditor } from './proofreading/inline-editor';
import { MovableModal } from './views/modal-layout';
import { addHeaderActions } from './views/header-actions';
import { bindSegmentActions } from './views/segment-actions';

import { DEFAULT_DISPLAY_SETTINGS, readDisplayOverrides } from './views/display-settings';
import type { DisplaySettings } from './views/display-settings';

type SettingsRow = Omit<SettingDefinitionRender, 'render'> & { render: (setting: Setting) => void };

const VIEW = 'transcript-studio';

class TranscriptView extends ItemView {
  file: TFile | null = null;
  private annotationCursor: { source: string; sourceStart: number; offset: number } | null = null;
  private annotationBrowser: AnnotationBrowser | null = null;
  private annotationEditor: AnnotationEditor | null = null;
  private revision = 0;
  private reads = 0;
  private source = '';
  private path = '';
  private overrideEnabled = false;
  private overrides: Partial<DisplaySettings> = {};
  private displayButton: HTMLElement | null = null;
  private initializedFolds = false;
  private options: DisplaySettings = DEFAULT_DISPLAY_SETTINGS;
  private rendered: Component | null = null;
  private body: HTMLElement | null = null;
  private viewport: HTMLElement | null = null;
  private expectedScrollTop: number | null = null;
  private annotationScrollAnchor: { source: string; start: number; top: number } | null = null;
  private lastTimeMs: number | null = null;
  private mediaHost: HTMLElement | null = null;
  private media: VideoSession | null = null;
  private videoLocation: VideoLocation = 'inline';
  private videoHeight = 360;
  private videoHidden = false;
  private toolbar: HTMLElement | null = null;
  private highlight = true;
  private pinned = true;
  private selected: HTMLElement | null = null;
  private readonly segmentSources = new Map<HTMLElement, number>();
  private mediaId: string | null = null;
  private mediaPath = '';
  private follow = true;
  private followPausedByScroll = false;
  private manualScrolling = false;
  private pointerScrolling = false;
  private followResumeTimer: { window: Window; id: number } | null = null;
  private followNotice: HTMLButtonElement | null = null;

  private active: HTMLElement | null = null;
  private timedElements: { startMs: number; endMs: number; element: HTMLElement }[] = [];
  private editing: { file: TFile; element: HTMLElement; editor: InlineSegmentEditor } | null = null;
  private folded = new Set<string>();
  private canceledEdit: { file: TFile; source: string; key: string; text: string } | null = null;

  constructor(
    leaf: WorkspaceLeaf,
    private readonly plugin: TranscriptStudioPlugin,
  ) {
    super(leaf);
    this.options = plugin.displaySettings;
    this.follow = plugin.displaySettings.followByDefault;
  }
  hasMedia(): boolean {
    return this.mediaId !== null;
  }
  canSwitch(): boolean {
    if (this.annotationEditor) return false;
    if (!this.editing) return true;
    this.editing.editor.focus();
    new Notice(t('edit.finishBeforeSwitchingViews'));
    return false;
  }
  override async onOpen(): Promise<void> {
    const header = addHeaderActions(
      this,
      [
        {
          icon: 'list-tree',
          title: t('export.exportModal.chapters'),
          command: 'transcript-studio:transcript-chapters',
          group: 'navigation',
          secondary: true,
          run: () => {
            if (this.file) this.plugin.openChapterDialog(this.file);
          },
        },
        {
          icon: 'columns-2',
          title: t('ui.openMarkdownAndTranscriptStudio'),
          command: 'transcript-studio:open-markdown-to-side',
          group: 'views',
          secondary: true,
          run: () => {
            if (this.file) void this.plugin.openMarkdown(this.file, this.leaf, true);
          },
        },
        {
          icon: 'file-text',
          title: t('ui.openInMarkdown'),
          command: 'transcript-studio:open-markdown-source',
          group: 'views',
          run: () => {
            if (this.file) void this.plugin.openMarkdown(this.file, this.leaf);
          },
        },
        {
          icon: 'download',
          title: t('command.export'),
          command: 'transcript-studio:export-transcript',
          group: 'document',
          secondary: true,
          run: () => {
            if (this.file) this.plugin.openExportDialog(this.file);
          },
        },
        {
          icon: 'sliders-horizontal',
          title: t('ui.displaySettings'),
          group: 'display',
          run: () => this.openDisplaySettings(),
        },
      ],
      (cleanup) => this.register(cleanup),
    );
    this.displayButton = header.buttons[4] ?? null;
    this.syncDisplayButton();
    this.contentEl.addClass('transcript-studio');
    this.toolbar = this.contentEl.createDiv({
      cls: 'transcript-studio-toolbar',
      attr: { role: 'toolbar', 'aria-label': t('ui.transcriptPlayback') },
    });
    this.syncToolbar();
    this.followNotice = this.contentEl.createEl('button', {
      cls: 'transcript-studio-resume-follow',
      text: t('ui.resumeFollowing'),
      attr: { type: 'button' },
    });
    this.followNotice.hidden = true;
    setTooltip(this.followNotice, t('ui.followPausedByScrolling'));
    this.registerDomEvent(this.followNotice, 'click', () => {
      this.setFollow(true);
      this.syncToolbar();
      this.app.workspace.requestSaveLayout();
      this.viewport?.focus({ preventScroll: true });
    });
    this.viewport = this.contentEl.createDiv({ cls: 'transcript-studio-viewport' });
    this.viewport.tabIndex = -1;
    const followOverlay = this.viewport.createDiv({ cls: 'transcript-studio-follow-overlay' });
    followOverlay.append(this.followNotice);
    this.mediaHost = this.viewport.createDiv({ cls: 'transcript-studio-media' });
    this.mediaHost.hidden = true;
    this.applyVideoHeight();
    const followResize = new ResizeObserver(() => {
      this.positionFollowNotice();
      this.updateScrollPastEnd();
    });
    followResize.observe(this.mediaHost);
    followResize.observe(this.viewport);
    followResize.observe(this.followNotice);
    this.register(() => followResize.disconnect());
    this.register(() => {
      if (this.followResumeTimer !== null)
        this.followResumeTimer.window.clearTimeout(this.followResumeTimer.id);
    });
    this.registerDomEvent(this.viewport, 'pointerdown', () => {
      this.pointerScrolling = true;
      this.beginManualScroll();
    });
    this.registerDomEvent(this.contentEl.ownerDocument, 'pointerup', () => {
      this.pointerScrolling = false;
      if (this.manualScrolling) this.beginManualScroll();
    });
    this.registerDomEvent(this.contentEl.ownerDocument, 'pointercancel', () => {
      this.pointerScrolling = false;
      if (this.manualScrolling) this.beginManualScroll();
    });
    this.body = this.viewport.createDiv({ cls: 'transcript-studio-body' });
    this.applyTranscriptWidth(this.effectiveDisplaySettings());
    this.registerDomEvent(this.viewport, 'wheel', () => this.beginManualScroll(), {
      passive: true,
    });
    this.registerDomEvent(this.viewport, 'touchmove', () => this.beginManualScroll(), {
      passive: true,
    });
    this.registerDomEvent(this.viewport, 'scroll', () => this.onTranscriptScroll(), {
      passive: true,
    });
    this.registerDomEvent(this.viewport, 'keydown', (event) => {
      if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(event.key))
        this.beginManualScroll();
    });
  }
  override async onClose(): Promise<void> {
    this.annotationBrowser?.close();
    this.finishEditing(false);
    this.canceledEdit = null;
    this.resetMedia();
    this.revision++;
    this.reads++;
    if (this.rendered) this.removeChild(this.rendered);
    this.rendered = null;
    this.file = null;
    this.body = null;
    this.toolbar = null;
    this.followNotice = null;
    this.followPausedByScroll = false;
    this.viewport = null;
    this.segmentSources.clear();
    this.selected = null;
    this.contentEl.empty();
  }
  override getViewType(): string {
    return VIEW;
  }
  override getDisplayText(): string {
    return this.file?.basename ?? t('ui.transcriptStudio');
  }
  override getState(): Record<string, unknown> {
    return {
      file: this.file?.path ?? this.path,
      videoLocation: this.videoLocation,
      videoHeight: this.videoHeight,
      videoHidden: this.videoHidden,
      pinned: this.pinned,
      highlight: this.highlight,
      follow: this.follow,
      playbackTimeMs: this.lastTimeMs,
      folded: [...this.folded],
      overrideEnabled: this.overrideEnabled,
      displayOverrides: this.overrides,
    };
  }
  override async setState(state: unknown, result: ViewStateResult): Promise<void> {
    await super.setState(state, result);
    this.followPausedByScroll = false;
    if (state && typeof state === 'object') {
      if (
        'videoHeight' in state &&
        typeof state.videoHeight === 'number' &&
        Number.isFinite(state.videoHeight)
      )
        this.videoHeight = Math.max(200, Math.min(900, Math.round(state.videoHeight)));
      if ('videoHidden' in state && typeof state.videoHidden === 'boolean')
        this.videoHidden = state.videoHidden;
      this.overrides = readDisplayOverrides(
        'displayOverrides' in state ? state.displayOverrides : {},
      );
      this.overrideEnabled = 'overrideEnabled' in state && state.overrideEnabled === true;
      this.options = this.effectiveDisplaySettings();
      this.applyTranscriptWidth(this.options);
      this.syncDisplayButton();
      if ('folded' in state && Array.isArray(state.folded)) {
        this.folded = new Set(
          state.folded.filter((value): value is string => typeof value === 'string'),
        );
        this.initializedFolds = true;
      }
      if ('pinned' in state && typeof state.pinned === 'boolean') this.pinned = state.pinned;
      if ('highlight' in state && typeof state.highlight === 'boolean')
        this.highlight = state.highlight;
      if ('follow' in state && typeof state.follow === 'boolean') this.follow = state.follow;
    }
    if (state && typeof state === 'object' && 'videoLocation' in state) {
      this.videoLocation =
        state.videoLocation === 'window' && Platform.isDesktopApp ? 'window' : 'inline';
      this.syncToolbar();
      await this.media?.setLocation(this.videoLocation);
    }
    if (state && typeof state === 'object' && 'file' in state && typeof state.file === 'string') {
      const file = this.app.vault.getAbstractFileByPath(state.file);
      if (
        file instanceof TFile &&
        activation(this.app.metadataCache.getFileCache(file)?.frontmatter) !== 'off'
      )
        await this.show(file);
    }
    if (
      state &&
      typeof state === 'object' &&
      'playbackTimeMs' in state &&
      typeof state.playbackTimeMs === 'number' &&
      Number.isFinite(state.playbackTimeMs) &&
      state.playbackTimeMs >= 0
    )
      this.lastTimeMs = state.playbackTimeMs;
    this.applyVideoHeight();
    if (this.videoHidden) this.media?.hide();
    this.syncToolbar();
  }
  async show(file: TFile): Promise<void> {
    if (this.annotationEditor && this.file !== file) {
      new Notice(t('edit.finishBeforeSwitchingNotes'));
      return;
    }
    if (this.editing && this.editing.file !== file) {
      new Notice(t('edit.finishBeforeSwitchingNotes'));
      return;
    }
    if (this.file !== file) this.followPausedByScroll = false;
    this.file = file;
    const revision = ++this.reads;
    const text = await this.app.vault.cachedRead(file);
    if (this.file !== file || revision !== this.reads) return;
    if (this.source === text && this.path === file.path && this.rendered) return;
    this.source = text;
    this.annotationBrowser?.updateSource(text);
    this.path = file.path;
    await this.render();
  }
  private effectiveDisplaySettings(): DisplaySettings {
    return { ...this.plugin.displaySettings, ...(this.overrideEnabled ? this.overrides : {}) };
  }
  private syncDisplayButton(): void {
    const button = this.displayButton;
    if (!button) return;
    setTooltip(
      button,
      this.overrideEnabled ? t('ui.displaySettingsLocalOverrideActive') : t('ui.displaySettings'),
    );
    button.setAttribute(
      'aria-label',
      this.overrideEnabled ? t('ui.displaySettingsLocalOverrideActive') : t('ui.displaySettings'),
    );
    // Display settings opens a dialog; it is an action, not a toggle.
  }
  private applyTranscriptWidth(settings: DisplaySettings): void {
    if (!this.body?.style) return;
    const bounds = this.readingBounds();
    const anchor = bounds
      ? [...this.segmentSources.keys()].find(
          (element) => element.getBoundingClientRect().bottom > bounds.top,
        )
      : undefined;
    const top = anchor?.getBoundingClientRect().top;
    this.body.style.setProperty(
      '--ts-transcript-width',
      settings.transcriptWidth === 'full'
        ? '100%'
        : settings.transcriptWidth === 'custom'
          ? `${settings.transcriptMaxWidth}px`
          : 'var(--file-line-width, 700px)',
    );
    if (anchor && top !== undefined && this.viewport)
      this.viewport.scrollTop += anchor.getBoundingClientRect().top - top;
  }

  applyDisplaySettings(): void {
    const settings = this.effectiveDisplaySettings();
    this.applyTranscriptWidth(settings);
    const densityOnly =
      (settings.annotationCompactLayout !== this.options.annotationCompactLayout ||
        settings.transcriptWidth !== this.options.transcriptWidth ||
        settings.transcriptMaxWidth !== this.options.transcriptMaxWidth) &&
      Object.keys(settings).every(
        (key) =>
          ['annotationCompactLayout', 'transcriptWidth', 'transcriptMaxWidth'].includes(key) ||
          Reflect.get(settings, key) === Reflect.get(this.options, key),
      );
    this.body?.toggleClass('ts-annotations-compact', settings.annotationCompactLayout ?? false);
    const annotationChanged =
      (settings.annotationMode ?? 'markers') !== (this.options.annotationMode ?? 'markers') ||
      (
        [
          'annotationObsidian',
          'annotationHtml',
          'annotationFootnotes',
          'annotationCallouts',
        ] as const
      ).some((key) => (settings[key] ?? true) !== (this.options[key] ?? true));
    if (annotationChanged) {
      const bounds = this.readingBounds();
      const target = bounds
        ? [...this.segmentSources].find(([element]) => {
            const rect = element.getBoundingClientRect();
            return rect.bottom > bounds.top && rect.top < bounds.bottom;
          })
        : undefined;
      this.annotationScrollAnchor = target
        ? { source: this.source, start: target[1], top: target[0].getBoundingClientRect().top }
        : null;
      this.pauseFollow();
    }
    if (settings.collapsed !== this.options.collapsed) {
      this.folded.clear();
      this.initializedFolds = false;
    }
    this.options = settings;
    this.syncDisplayButton();
    this.syncToolbar();
    if (!densityOnly) this.refresh();
  }
  private openDisplaySettings(): void {
    const modal = new MovableModal(this.app);
    let previewStart = '02:51';
    let previewEnd = '03:25';
    let previewOpen = false;
    let speakerPreviewOpen = false;
    modal.setTitle(t('ui.displaySettings'));
    const titleIcon = modal.titleEl.createSpan({ cls: 'ts-display-title-icon' });
    setIcon(titleIcon, 'settings');
    modal.titleEl.prepend(titleIcon);
    let focusMarker = false;
    modal.contentEl.addClass('transcript-studio-display-settings');
    const scopeSetting = new Setting(modal.contentEl).setName(t('ui.scopeThisTab'));
    scopeSetting.settingEl.addClass('ts-display-scope-toggle');
    scopeSetting.settingEl.append(scopeSetting.descEl);
    const scopeToggle = new ToggleComponent(scopeSetting.controlEl)
      .setValue(this.overrideEnabled)
      .onChange((value) => {
        this.overrideEnabled = value;
        update();
      });
    scopeToggle.toggleEl.setAttribute('aria-label', t('ui.scopeThisTab'));
    const settingsBody = modal.contentEl.createDiv();
    const saveSetting = <K extends keyof DisplaySettings>(
      key: K,
      value: DisplaySettings[K],
    ): void => {
      if (this.overrideEnabled) this.overrides = { ...this.overrides, [key]: value };
      else this.plugin.updateDisplaySettings({ ...this.plugin.displaySettings, [key]: value });
    };
    const update = (): void => {
      this.applyDisplaySettings();
      this.app.workspace.requestSaveLayout();
      render();
    };
    const confirm = (message: string, action: () => void): void => {
      const confirmation = new MovableModal(this.app);
      confirmation.setTitle(message);
      new Setting(confirmation.contentEl).addButton((button) =>
        destructiveButton(button)
          .setButtonText(t('ui.confirm'))
          .onClick(() => {
            action();
            confirmation.close();
            update();
          }),
      );
      confirmation.open();
    };
    const render = (): void => {
      const scrollTop = modal.contentEl.scrollTop;
      settingsBody.empty();
      scopeToggle.setValue(this.overrideEnabled);
      scopeSetting.setDesc(
        this.overrideEnabled ? t('ui.scopeThisTabDescription') : t('ui.scopeGlobalDescription'),
      );
      let section: HTMLElement = settingsBody;
      const heading = (parent: HTMLElement, title: string, icon: string): HTMLElement => {
        const el = parent.createEl('h3', { cls: 'ts-display-heading' });
        const glyph = el.createSpan();
        setIcon(glyph, icon);
        glyph.setAttribute('aria-hidden', 'true');
        el.createSpan({ text: title });
        return el;
      };
      const card = (title: string, icon: string): void => {
        section = settingsBody.createEl('section', {
          cls: 'ts-display-card',
          attr: { 'aria-label': title },
        });
        heading(section, title, icon);
      };
      const settings = this.effectiveDisplaySettings();
      const row = <K extends keyof DisplaySettings>(
        key: K,
        label: string,
        choices?: Record<string, string>,
        description?: string,
      ): void => {
        const setting = new Setting(section).setName(label);
        if (description) setting.setDesc(description);
        if (key === 'showTimestamps' || key === 'speakers') {
          setting.settingEl.addClass('ts-display-master');
          const glyph = setting.nameEl.createSpan();
          setIcon(glyph, key === 'speakers' ? 'users' : 'clock');
          glyph.setAttribute('aria-hidden', 'true');
          setting.nameEl.prepend(glyph);
        }
        const disabled =
          !settings.showTimestamps &&
          [
            'chapterTimestamps',
            'paragraphTimestamps',
            'segmentTimestamps',
            'time',
            'timestampBold',
            'timestampItalic',
            'timestampUnderline',
          ].includes(key);
        const change = (value: DisplaySettings[K]): void => {
          saveSetting(key, value);
          update();
        };
        if (key === 'durationMarker') {
          setting.settingEl.addClass('ts-display-complex');
          const picker = setting.controlEl.createDiv({
            cls: 'ts-marker-picker',
            attr: { role: 'group', 'aria-label': label },
          });
          const buttons: HTMLButtonElement[] = [];
          for (const [value, title] of Object.entries(MARKERS)) {
            const button = picker.createEl('button', {
              text: ['Δ', 'D', 'none', 'custom'].includes(value) ? title : '',
              attr: {
                type: 'button',
                'aria-label': title,
                'aria-pressed': String(settings.durationMarker === value),
              },
            });
            if (!button.textContent) setIcon(button, value);
            setTooltip(button, title);
            button.tabIndex = settings.durationMarker === value ? 0 : -1;
            button.onclick = () => {
              focusMarker = true;
              change(value as DisplaySettings[K]);
            };
            button.onkeydown = (event) => {
              const index = buttons.indexOf(button);
              const destinations: Record<string, number> = {
                Home: 0,
                End: buttons.length - 1,
                ArrowRight: (index + 1) % buttons.length,
                ArrowDown: (index + 1) % buttons.length,
                ArrowLeft: (index + buttons.length - 1) % buttons.length,
                ArrowUp: (index + buttons.length - 1) % buttons.length,
              };
              const next = destinations[event.key] ?? -1;
              if (next < 0) return;
              event.preventDefault();
              buttons[next]?.click();
            };
            buttons.push(button);
          }
          if (focusMarker) {
            focusMarker = false;
            buttons.find((button) => button.getAttribute('aria-pressed') === 'true')?.focus();
          }
        } else if (choices)
          setting.addDropdown((dropdown) =>
            dropdown
              .addOptions(choices)
              .setValue(typeof settings[key] === 'string' ? settings[key] : '')
              .setDisabled(disabled)
              .onChange((value) => change(value as DisplaySettings[K])),
          );
        else
          setting.addToggle((toggle) =>
            toggle
              .setValue(Boolean(settings[key]))
              .setDisabled(disabled)
              .onChange((value) => change(value as DisplaySettings[K])),
          );
        if (this.overrideEnabled && Object.hasOwn(this.overrides, key)) {
          setting.setDesc([description, t('ui.overriddenForThisView')].filter(Boolean).join(' '));
          setting.addExtraButton((button) =>
            button
              .setIcon('rotate-ccw')
              .setTooltip(t('ui.resetToGlobal'))
              .onClick(() => {
                delete this.overrides[key];
                update();
              }),
          );
        }
      };
      card(t('ui.videoPlayer'), 'video');
      new Setting(section)
        .setName(t('ui.showVideo'))
        .setDesc(t('ui.thisViewOnlyHideToPausePlay'))
        .addToggle((toggle) =>
          toggle
            .setValue(!this.videoHidden)
            .setDisabled(!this.mediaId)
            .onChange(async (visible) => {
              try {
                await this.setVideoHidden(!visible);
              } catch (error) {
                this.plugin.diagnostics.report(error, 'view');
              } finally {
                render();
              }
            }),
        );
      const heightSetting = new Setting(section)
        .setName(t('ui.videoHeight'))
        .setDesc(t('ui.thisViewOnlyPx', { height: this.videoHeight }))
        .addSlider((slider) =>
          slider
            .setLimits(200, 900, 10)
            .setValue(this.videoHeight)
            .setDisabled(!this.mediaId || this.videoLocation === 'window')
            .onChange((height) => {
              heightSetting.setDesc(t('ui.thisViewOnlyPx', { height }));
              this.videoHeight = height;
              this.applyVideoHeight();
              this.app.workspace.requestSaveLayout();
            }),
        );
      card(t('ui.appearance'), 'palette');
      row(
        'transcriptWidth',
        t('ui.transcriptWidth'),
        {
          obsidian: t('ui.widthObsidian'),
          custom: t('ui.widthCustom'),
          full: t('ui.widthFull'),
        },
        t('ui.transcriptWidthDescription'),
      );
      if (settings.transcriptWidth === 'custom') {
        const widthSetting = new Setting(section).setName(t('ui.maximumWidth'));
        const value = widthSetting.controlEl.createSpan({
          text: t('ui.widthPixels', { width: settings.transcriptMaxWidth }),
        });
        widthSetting.addSlider((slider) =>
          slider
            .setLimits(400, 1400, 50)
            .setValue(settings.transcriptMaxWidth)
            .onChange((width) => {
              value.setText(t('ui.widthPixels', { width }));
              saveSetting('transcriptMaxWidth', width);
              this.applyDisplaySettings();
              this.app.workspace.requestSaveLayout();
            }),
        );
      }
      card(t('ui.layout'), 'layers');
      row('mode', t('ui.grouping'), {
        paragraph: t('ui.paragraph'),
        segment: t('ui.segment'),
      });
      row('joinSentences', t('ui.joinSentences'));
      row('collapsed', t('ui.collapseAllSections'));
      section = settingsBody.createEl('section', {
        cls: 'ts-display-card',
        attr: { 'aria-label': t('ui.timestamps') },
      });
      row('showTimestamps', t('ui.timestamps'));
      section.createEl('h4', { text: t('ui.visibility'), cls: 'ts-display-subheading' });
      row('chapterTimestamps', t('ui.atChapterHeadings'));
      row('paragraphTimestamps', t('ui.atParagraphBeginnings'));
      row('segmentTimestamps', t('ui.atEachSegment'));
      section.createEl('h4', {
        text: t('ui.appearance'),
        cls: 'ts-display-subheading ts-display-divider',
      });
      row('time', t('ui.timestampDisplay'), {
        start: t('ui.start'),
        range: t('ui.range'),
        duration: t('ui.duration'),
      });
      const formatSetting = new Setting(section).setName(t('ui.timeFormat')).addText((text) =>
        text
          .setValue(settings.timestampFormat)
          .setDisabled(!settings.showTimestamps)
          .onChange((value) => {
            if (!validTimestampFormat(value)) {
              formatSetting.setDesc(t('ui.useMSsMmSsHhMm'));
              return;
            }
            formatSetting.setDesc('');
            saveSetting('timestampFormat', value);
            this.applyDisplaySettings();
            this.app.workspace.requestSaveLayout();
            refreshPreview();
          }),
      );
      formatSetting.settingEl.addClass('ts-display-complex', 'ts-time-format');
      formatSetting.addExtraButton((button) =>
        button
          .setIcon('chevron-down')
          .setTooltip(t('ui.timeFormatPresets'))
          .onClick(() => {
            const menu = new Menu();
            for (const value of ['m:ss', 'mm:ss', 'hh:mm:ss', 'mm:ss.SSS', 'hh:mm:ss.SSS'])
              menu.addItem((item) =>
                item
                  .setTitle(value)
                  .setChecked(settings.timestampFormat === value)
                  .onClick(() => {
                    saveSetting('timestampFormat', value);
                    update();
                  }),
              );
            const bounds = button.extraSettingsEl.getBoundingClientRect();
            menu.showAtPosition({ x: bounds.left, y: bounds.bottom });
          }),
      );
      formatSetting.addExtraButton((button) =>
        button
          .setIcon('info')
          .setTooltip(t('ui.timestampFormatHelpTokensExamplesAndFractional'))
          .onClick(() => {
            const help = new MovableModal(this.app);
            help.setTitle(t('ui.timestampFormat'));
            help.contentEl.createEl('p', {
              text: t('ui.examplesBelowUseMinuteSecondsOnlyH'),
            });
            const table = help.contentEl.createEl('table');
            const header = table.createEl('thead').createEl('tr');
            for (const title of [t('ui.formatYouEnter'), t('ui.whatYouSee')])
              header.createEl('th', { text: title });
            const body = table.createEl('tbody');
            for (const format of [
              this.effectiveDisplaySettings().timestampFormat,
              'm:ss',
              'mm:ss',
              'h:mm:ss',
              'hh:mm:ss',
              t('ui.literalFormatExample'),
              'm:ss.f',
              'm:ss.ff',
              'm:ss.fff',
              'm:ss,ff',
            ]) {
              const row = body.createEl('tr');
              row.createEl('td').createEl('code', { text: format });
              row.createEl('td', { text: formatDisplayTime(90123, /f/.test(format), format) });
            }
            help.contentEl.createEl('p', {
              text: t('ui.hHhHoursMMmMinutesS'),
            });
            help.contentEl.createEl('p', {
              text: t('ui.fractionalSecondsAreControlledByTheFormat'),
            });
            this.plugin.register(() => help.close());
            help.open();
          }),
      );
      if (this.overrideEnabled && Object.hasOwn(this.overrides, 'timestampFormat'))
        formatSetting.addExtraButton((button) =>
          button
            .setIcon('rotate-ccw')
            .setTooltip(t('ui.resetToGlobal'))
            .onClick(() => {
              delete this.overrides.timestampFormat;
              update();
            }),
        );

      const saveText = (
        key: 'timestampOpening' | 'timestampClosing' | 'customDurationMarker',
        label: string,
      ): void => {
        new Setting(section).setName(label).addText((text) =>
          text.setValue(settings[key]).onChange((value) => {
            saveSetting(key, value);
            this.applyDisplaySettings();
            this.app.workspace.requestSaveLayout();
            refreshPreview();
          }),
        );
      };
      const timestampColorSetting = new Setting(section)
        .setName(t('ui.timestampColor'))
        .setDesc(settings.timestampColor ? t('ui.customColor') : t('ui.usingThemeColor'))
        .addColorPicker((picker) =>
          picker.setValue(settings.timestampColor || '#888888').onChange((color) => {
            saveSetting('timestampColor', color);
            update();
          }),
        )
        .addButton((button) =>
          button.setButtonText(t('ui.useThemeColor')).onClick(() => {
            saveSetting('timestampColor', '');
            update();
          }),
        );
      if (this.overrideEnabled && Object.hasOwn(this.overrides, 'timestampColor'))
        timestampColorSetting.addExtraButton((button) =>
          button
            .setIcon('rotate-ccw')
            .setTooltip(t('ui.resetToGlobal'))
            .onClick(() => {
              delete this.overrides.timestampColor;
              update();
            }),
        );
      row('timestampBold', t('ui.boldTimestamps'));
      row('timestampItalic', t('ui.italicTimestamps'));
      row('timestampUnderline', t('ui.underlineTimestamps'));
      row('timestampEnclosure', t('ui.timestampEnclosure'), ENCLOSURES);
      if (settings.timestampEnclosure === 'custom') {
        saveText('timestampOpening', t('ui.openingSymbol'));
        saveText('timestampClosing', t('ui.closingSymbol'));
      }
      if (settings.time === 'duration') {
        row('durationMarker', t('ui.durationMarker'), MARKERS);
        if (settings.durationMarker === 'custom')
          saveText('customDurationMarker', t('ui.customMarker'));
        if (settings.durationMarker !== 'none')
          row('markerPosition', t('ui.markerPosition'), {
            before: t('ui.before'),
            after: t('ui.after'),
          });
      }
      const timestamps = section;
      const previewDetails = timestamps.createEl('details', { cls: 'ts-display-preview' });
      previewDetails.open = previewOpen;
      previewDetails.ontoggle = () => {
        previewOpen = previewDetails.open;
      };
      const previewSummary = previewDetails.createEl('summary');
      const previewIcon = previewSummary.createSpan();
      setIcon(previewIcon, 'eye');
      previewIcon.setAttribute('aria-hidden', 'true');
      previewSummary.appendText(t('ui.livePreview'));
      const previewGrid = previewDetails.createDiv({ cls: 'ts-preview-grid' });
      section = previewGrid;
      new Setting(section).setName(t('export.exportModal.startTime')).addText((text) =>
        text.setValue(previewStart).onChange((value) => {
          previewStart = value;
          refreshPreview();
        }),
      );
      new Setting(section).setName(t('export.exportModal.endTime')).addText((text) =>
        text.setValue(previewEnd).onChange((value) => {
          previewEnd = value;
          refreshPreview();
        }),
      );
      const preview = section.createDiv({
        cls: 'ts-preview-result',
        attr: { 'aria-live': 'polite', role: 'status' },
      });
      const refreshPreview = (): void => {
        preview.empty();
        const start = parsePreviewTime(previewStart);
        const end = parsePreviewTime(previewEnd);
        if (start === null || end === null || end < start) {
          preview.setText(t('ui.enterValidStartAndEndTimesEnd'));
          return;
        }
        const current = this.effectiveDisplaySettings();
        if (current.showTimestamps) renderTimestamp(preview, start, end, current);
        else preview.setText(t('ui.timestampsAreHidden'));
      };
      refreshPreview();
      new Setting(section).addButton((button) =>
        button
          .setIcon('rotate-ccw')
          .setButtonText(t('ui.reset'))
          .onClick(() => {
            previewStart = '02:51';
            previewEnd = '03:25';
            render();
          }),
      );
      card(t('export.exportModal.speakers'), 'user-round');
      row('speakers', t('ui.showSpeakerName'));
      row('stickySpeakerHeader', t('ui.stickySpeakerHeader'));
      row('speakerDisplayMode', t('ui.speakerDisplayMode'), {
        markdown: t('ui.asInMarkdown'),
        grouped: t('ui.grouped'),
        paragraph: t('ui.everyParagraph'),
      });
      row('repeatSpeakerAtChapterStart', t('ui.repeatSpeakerAtChapterStart'));
      row('speakerStyle', t('ui.displayStyle'), SPEAKER_STYLES);
      row('boldSpeakerName', t('ui.boldSpeakerName'));
      row('speakerColorMode', t('ui.speakerColorMode'), {
        automatic: t('ui.automatic'),
        single: t('ui.singleColor'),
      });
      new Setting(section).setName(t('ui.speakerColor')).addColorPicker((picker) =>
        picker.setValue(settings.speakerColor).onChange((value) => {
          saveSetting('speakerColor', value);
          update();
        }),
      );
      new Setting(section).addButton((button) =>
        button.setButtonText(t('ui.resetSpeakerAppearance')).onClick(() => {
          for (const key of Object.keys(
            SPEAKER_APPEARANCE,
          ) as (keyof typeof SPEAKER_APPEARANCE)[]) {
            if (this.overrideEnabled) delete this.overrides[key];
          }
          if (!this.overrideEnabled)
            this.plugin.updateDisplaySettings({
              ...this.plugin.displaySettings,
              ...SPEAKER_APPEARANCE,
              speakers: true,
            });
          else {
            const overrides = { ...this.overrides };
            Reflect.deleteProperty(overrides, 'speakers');
            this.overrides = overrides;
          }
          update();
        }),
      );
      const speakerPreview = section.createEl('details', { cls: 'ts-speaker-preview' });
      speakerPreview.open = speakerPreviewOpen;
      speakerPreview.addEventListener('toggle', () => {
        speakerPreviewOpen = speakerPreview.open;
      });
      speakerPreview.createEl('summary', { text: t('ui.livePreview2') });
      for (const [name, text] of [
        [t('ui.speaker'), t('ui.whatIsConsciousness')],
        [t('ui.speaker2'), t('ui.letUsExploreTheQuestion')],
      ]) {
        if (name && text) {
          if (settings.speakers) renderSpeaker(speakerPreview, name, settings);
          speakerPreview.createEl('p', { text });
        }
      }
      card(t('ui.playback'), 'play');
      row('followByDefault', t('ui.followPlaybackByDefault'));
      const reset = (): void => {
        this.overrides = {};
        this.overrideEnabled = false;
      };
      card(t('annotations.title'), 'messages-square');
      row('annotationMode', t('annotations.mode'), {
        hidden: t('annotations.hidden'),
        markers: t('annotations.markers'),
        compact: t('annotations.compact'),
        expanded: t('annotations.expanded'),
      });
      row('annotationCompactLayout', t('annotations.compactLayout'));
      row('annotationObsidian', t('annotations.obsidian'));
      row('annotationHtml', t('annotations.html'));
      row('annotationFootnotes', t('annotations.footnotes'));
      row('annotationCallouts', t('annotations.callouts'));
      const footer = new Setting(settingsBody);
      footer.settingEl.addClass('ts-display-footer');
      if (this.overrideEnabled) {
        footer.addButton((button) =>
          button.setButtonText(t('ui.resetToGlobal')).onClick(() => {
            reset();
            update();
          }),
        );
        footer.addButton((button) =>
          button.setButtonText(t('ui.makeGlobal')).onClick(() =>
            confirm(t('ui.applyLocalOverridesToGlobalSettingsThis'), () => {
              this.plugin.updateDisplaySettings({
                ...this.plugin.displaySettings,
                ...this.overrides,
              });
              reset();
            }),
          ),
        );
      } else
        footer.addButton((button) =>
          button
            .setButtonText(t('ui.restoreDefaults'))
            .onClick(() =>
              confirm(t('ui.restoreFactoryGlobalSettingsThisAffectsOther'), () =>
                this.plugin.updateDisplaySettings({ ...DEFAULT_DISPLAY_SETTINGS }),
              ),
            ),
        );
      for (const control of modal.contentEl.querySelectorAll('.setting-item')) {
        if (control.querySelector('input[type=text], select, input[type=range]'))
          control.addClass('ts-display-complex');
      }
      modal.contentEl.scrollTop = scrollTop;
    };
    render();
    this.plugin.register(() => modal.close());
    modal.open();
  }
  private bindSpeakerAction(
    component: Component,
    element: HTMLElement,
    label: string,
    action: () => void,
  ): void {
    element.tabIndex = 0;
    element.setAttribute('role', 'button');
    element.setAttribute('aria-label', label);
    element.removeAttribute('aria-hidden');
    setTooltip(element, t('ui.doubleClickOrF', { label: label }));
    component.register(
      bindSegmentActions(element, { edit: action, editing: () => this.editing !== null }),
    );
    component.registerDomEvent(element, 'keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        action();
      }
    });
  }

  private canceledEditRecovery(
    file: TFile,
    source: string,
    key: string,
  ): { text: string } | undefined {
    const canceled = this.canceledEdit;
    if (!canceled || canceled.file !== file || canceled.source !== source || canceled.key !== key)
      return undefined;
    return { text: canceled.text };
  }

  private cancelEditing(
    file: TFile,
    source: string,
    key: string,
    original: string,
    text?: string,
  ): void {
    if (text === undefined) {
      if (this.canceledEditRecovery(file, source, key)) this.canceledEdit = null;
    } else if (text !== original) this.canceledEdit = { file, source, key, text };
    this.finishEditing();
  }

  private beginSpeakerEditing(element: HTMLElement, sourceStart: number, name: string): void {
    if (this.editing) {
      this.editing.editor.focus();
      return;
    }
    const file = this.file;
    if (!file) return;
    const source = this.source;
    const path = file.path;
    const key = `speaker:${sourceStart}`;
    element.addClass('is-editing');
    const save = async (value: string, all: boolean): Promise<void> => {
      await this.plugin.saveTextEdit(
        file,
        renameSpeaker(source, sourceStart, value, all),
        () => this.editing?.editor === editor && this.file === file && file.path === path,
      );
      this.canceledEdit = null;
      this.finishEditing();
    };
    const editor = this.addChild(
      new InlineSegmentEditor(
        element,
        name,
        (value) => save(value, false),
        (text) => this.cancelEditing(file, source, key, name, text),
        undefined,
        (value) => save(value, true),
        this.canceledEditRecovery(file, source, key),
      ),
    );
    element.querySelector('textarea')?.setAttribute('aria-label', t('ui.speakerName'));
    element.createEl('p', {
      cls: 'ts-speaker-edit-help',
      text: t('ui.saveChangesThisSpeakerMarkerAndIts'),
    });
    this.editing = { file, element, editor };
    this.syncToolbar();
  }

  refreshSpeakerColors(): void {
    const settings = this.effectiveDisplaySettings();
    this.options = { ...this.options, speakerColors: settings.speakerColors };
    this.body?.querySelectorAll<HTMLElement>('[data-speaker-name]').forEach((element) => {
      element.style.setProperty(
        '--ts-speaker-color',
        speakerColor(element.getAttribute('data-speaker-name') ?? '', settings),
      );
    });
  }

  private openSpeakerColor(name: string): void {
    const modal = new MovableModal(this.app);
    modal.setTitle(t('ui.speakerColor2', { name: name }));
    modal.modalEl.addClass('ts-speaker-color-modal');
    modal.contentEl.createEl('p', {
      text: t('ui.appliesToThisSpeakerNameInAll'),
    });
    const settings = this.effectiveDisplaySettings();
    let color = speakerPickerColor(this.contentEl, name, settings);
    new Setting(modal.contentEl).setName(t('ui.color')).addColorPicker((picker) =>
      picker.setValue(color).onChange((value) => {
        color = value;
      }),
    );
    const status = modal.contentEl.createEl('p', { attr: { role: 'status' } });
    let saving = false;
    const save = async (value: string | null): Promise<void> => {
      if (saving) return;
      saving = true;
      actions.settingEl.querySelectorAll('button').forEach((button) => {
        button.disabled = true;
      });
      try {
        await this.plugin.setSpeakerColor(name, value);
        modal.close();
      } catch (error) {
        this.plugin.diagnostics.report(error, 'settings');
        status.setText(t('diagnostics.operationFailed'));
      } finally {
        saving = false;
        actions.settingEl.querySelectorAll('button').forEach((button) => {
          button.disabled = false;
        });
      }
    };
    const actions = new Setting(modal.contentEl)
      .addButton((button) =>
        button.setButtonText(t('chapters.importModal.cancel')).onClick(() => modal.close()),
      )
      .addButton((button) => button.setButtonText(t('ui.resetColor')).onClick(() => save(null)))
      .addButton((button) =>
        button
          .setButtonText(t('ui.save'))
          .setCta()
          .onClick(() => save(color)),
      );
    this.plugin.register(() => modal.close());
    modal.open();
  }

  private beginChapterEditing(details: HTMLDetailsElement, startMs: number, title: string): void {
    if (this.annotationEditor) return;
    if (this.editing) {
      this.editing.editor.focus();
      return;
    }
    const file = this.file;
    if (!file) return;
    const source = this.source;
    const path = file.path;
    const chapters = parseTranscript(source).chapters.filter(
      (chapter) => chapter.startMs === startMs,
    );
    if (chapters.length === 0) {
      this.plugin.openChapterDialog(file);
      return;
    }
    const key = `chapter:${startMs}`;
    details.open = true;
    const host = details.createDiv({ cls: 'transcript-studio-chapter-editor' });
    details.querySelector('summary')?.after(host);
    const editor = this.addChild(
      new InlineSegmentEditor(
        host,
        title,
        async (value) => {
          const output = await writeSource(
            this.app,
            file,
            (current) => {
              if (
                this.editing?.editor !== editor ||
                this.file !== file ||
                file.path !== path ||
                current !== source
              )
                throw new Error(t('ui.sourceChangedReopenTheChapterEditor'));
              return renameChapter(current, startMs, value);
            },
            { nativeUndo: true },
          );
          this.source = output;
          this.canceledEdit = null;
          this.finishEditing();
        },
        (text) => this.cancelEditing(file, source, key, title, text),
        undefined,
        undefined,
        chapters.length === 1 ? this.canceledEditRecovery(file, source, key) : undefined,
      ),
    );
    host.querySelector('textarea')?.setAttribute('aria-label', t('ui.chapterTitle'));
    this.editing = { file, element: host, editor };
    this.syncToolbar();
  }

  private refresh(): void {
    void this.render().catch((error: unknown) =>
      this.plugin.diagnostics.report(error, 'view', 'TS-APP-001', () => this.refresh()),
    );
  }
  private async render(): Promise<void> {
    const body = this.body;
    const file = this.file;
    if (!body || !file || this.editing) return;
    const scrollTop = this.viewport?.scrollTop ?? 0;
    const annotationScrollAnchor = this.annotationScrollAnchor;
    const revision = ++this.revision;
    if (this.rendered) this.removeChild(this.rendered);
    const component = this.addChild(new Component());
    this.rendered = component;
    const timedElements: typeof this.timedElements = [];
    const speakerRuns: SpeakerRun[] = [];
    this.timedElements = [];
    this.active = null;
    body.empty();
    this.selected = null;
    this.segmentSources.clear();

    body.createEl('h2', { text: file.basename });
    let properties: Record<string, unknown> = {};
    let invalidYaml = false;
    const problems: string[] = [];
    let chapters: unknown;
    let chapterLabels: unknown;
    const document = parseTranscript(this.source);
    if (document.frontmatter) {
      try {
        const metadata: unknown = parseYaml(
          this.source.slice(document.frontmatter.start, document.frontmatter.end),
        );
        if (metadata && typeof metadata === 'object' && !Array.isArray(metadata))
          properties = Object.fromEntries(Object.entries(metadata));
        if (metadata && typeof metadata === 'object' && 'chapters' in metadata)
          chapters = metadata.chapters;
        if (metadata && typeof metadata === 'object' && 'chapter-labels' in metadata)
          chapterLabels = metadata['chapter-labels'];
      } catch (error) {
        invalidYaml = true;
        this.plugin.diagnostics.report(error, 'view', 'TS-MD-001');
        problems.push(t('diagnostics.invalidMarkdown'));
      }
    }
    if (document.diagnostics.length) this.plugin.diagnostics.report(null, 'view', 'TS-MD-001');
    problems.push(...transcriptDiagnostics(this.source, properties));
    const unsupported = activation({ ...properties, 'transcript-studio': true }) === 'unsupported';
    const fallback = unsupported || invalidYaml;
    const projection = projectTranscript(this.source, chapters, this.options, chapterLabels);
    // Parser diagnostics above carry source locations; keep additional chapter validation messages.
    const parserWarnings = new Set(
      document.diagnostics.map((item) =>
        t('view.warningAt', { code: item.code, offset: item.source.start }),
      ),
    );
    problems.push(...projection.warnings.filter((warning) => !parserWarnings.has(warning)));
    if (problems.length) {
      const diagnostics = body.createEl('details');
      diagnostics.open = true;
      diagnostics.createEl('summary', {
        text: t('ui.diagnostics', { count: problems.length, path: file.path }),
      });
      diagnostics.createEl('p', {
        text: t('ui.savedSourceWasNotChangedOpenMarkdown'),
      });
      const report = diagnostics.createEl('textarea', {
        attr: { readonly: '', rows: '10', 'aria-label': t('ui.transcriptDiagnosticReport') },
      });
      report.value = `${file.path}\n\n${problems.join('\n\n')}`;
    }
    const id = fallback ? null : youtubeId(properties.video);
    if (id !== this.mediaId || this.mediaPath !== file.path) {
      this.resetMedia();
      this.mediaId = id;
      this.mediaPath = file.path;
    }
    if (properties.video && !id && !fallback)
      body.createEl('p', {
        text: t('ui.playbackRequiresAValidHTTPSYouTubeURL'),
      });
    if (fallback) {
      body.createEl('p', {
        text: t('ui.readOnlyMarkdownFallbackTranscriptControlsAnd'),
      });
      await MarkdownRenderer.render(this.app, this.source, body, file.path, component);
      return;
    }
    const contents = body.createEl('details', { cls: 'transcript-studio-contents' });
    contents.hidden = !projection.sections.some((section) => section.startMs !== undefined);
    contents.createEl('summary', { text: t('ui.contents') });
    const outline = contents.createEl('nav', {
      attr: { 'aria-label': t('chapters.importModal.transcriptChapters') },
    });
    const list = outline.createEl('ol');
    list.style.setProperty(
      '--ts-contents-number-width',
      `${String(projection.sections.length).length + 2}ch`,
    );
    body.toggleClass('ts-annotations-compact', this.options.annotationCompactLayout ?? false);
    for (const section of projection.sections) {
      if (revision !== this.revision) return;
      const details = body.createEl('details');
      if (!this.initializedFolds && this.options.collapsed) this.folded.add(section.key);
      details.open = !this.folded.has(section.key);
      const summary = details.createEl('summary');
      const timestamp =
        section.startMs !== undefined &&
        timestampsVisible(this.options) &&
        (this.options.chapterTimestamps ?? true)
          ? formatDisplayTime(
              section.startMs,
              this.options.milliseconds,
              this.options.timestampFormat,
            )
          : '';
      if (timestamp && section.startMs !== undefined) {
        const startMs = section.startMs;
        const time = id
          ? summary.createEl('button', {
              cls: 'transcript-studio-chapter-play',
              attr: {
                type: 'button',
                'aria-label': t('ui.playChapter', { title: section.title, time: timestamp }),
              },
            })
          : summary;
        renderTimestamp(time, startMs, startMs, this.options, true);
        if (id) {
          setTooltip(time, t('ui.playChapter', { title: section.title, time: timestamp }));
          component.registerDomEvent(time, 'click', (event) => {
            event.preventDefault();
            event.stopPropagation();
            if (revision === this.revision && !this.editing) this.play(startMs);
          });
        }
        summary.appendText(' ');
      }
      summary.createSpan({ text: section.title, cls: 'transcript-studio-chapter-title' });
      summary.tabIndex = 0;
      summary.title = t('ui.clickToCollapseOrExpandDoubleClick');
      // Delay title clicks for rename; the native disclosure marker toggles immediately.
      component.registerDomEvent(summary, 'click', (event) => event.preventDefault());
      component.register(
        bindSegmentActions(summary, {
          immediateClick: (event) => event.target === summary,
          canEdit: (event) => event.type === 'keydown' || event.target !== summary,
          play: () => {
            if (revision === this.revision) details.open = !details.open;
          },
          edit: () => {
            if (revision !== this.revision || section.startMs === undefined) return;
            this.beginChapterEditing(details, section.startMs, section.title);
          },
          editing: () => this.editing !== null,
        }),
      );

      details.ontoggle = () => {
        if (revision !== this.revision) return;
        if (details.open) this.folded.delete(section.key);
        else this.folded.add(section.key);
      };
      const item = list.createEl('li');
      const navigate = (event: MouseEvent): void => {
        event.preventDefault();
        details.open = true;
        summary.scrollIntoView({ block: 'start' });
        summary.focus();
      };
      if (timestamp && section.startMs !== undefined) {
        const timeLink = item.createEl('a', { href: '#' });
        renderTimestamp(timeLink, section.startMs, section.startMs, this.options, true);
        timeLink.onclick = navigate;
        item.appendText(' ');
      }
      const jump = item.createEl('a', { href: '#' });
      jump.createSpan({ text: section.title, cls: 'transcript-studio-chapter-title' });
      jump.onclick = navigate;
      let speakerRunIndex = -1;
      for (const chunk of section.chunks) {
        if (revision !== this.revision) return;
        const previousChunk = details.lastElementChild;
        const inlineCallouts =
          (this.options.annotationMode ?? 'markers') === 'markers' &&
          !chunk.parts &&
          !chunk.markdown.trim() &&
          !!chunk.annotations?.length &&
          chunk.annotations.every((note) => note.kind === 'callout') &&
          previousChunk?.hasClass('transcript-studio-chunk')
            ? Array.from(
                previousChunk.querySelectorAll<HTMLElement>('.transcript-studio-segment'),
              ).at(-1)
            : undefined;
        const container = inlineCallouts ?? details.createDiv({ cls: 'transcript-studio-chunk' });
        if (chunk.parts && chunk.speaker) {
          const speakerRun = speakerRuns[speakerRunIndex];
          if (speakerRun?.name === chunk.speaker) speakerRun.last = container;
          else {
            speakerRunIndex = speakerRuns.length;
            speakerRuns.push({ name: chunk.speaker, first: container, last: container });
          }
        } else if (!inlineCallouts) speakerRunIndex = -1;
        if (chunk.speaker && chunk.showSpeaker !== false && this.options.speakers) {
          const label = renderSpeaker(container, chunk.speaker, this.options);
          const sourceStart = chunk.parts?.[0]?.sourceStart;
          const name = label.querySelector<HTMLElement>('.ts-speaker-name');
          const glyph = label.querySelector<HTMLElement>(
            '.ts-speaker-icon, .ts-speaker-avatar, .ts-speaker-dot',
          );
          if (name && sourceStart !== undefined) {
            this.bindSpeakerAction(component, name, t('ui.renameSpeaker'), () =>
              this.beginSpeakerEditing(label, sourceStart, chunk.speaker ?? ''),
            );
          }
          if (glyph)
            this.bindSpeakerAction(component, glyph, t('ui.changeSpeakerColor'), () =>
              this.openSpeakerColor(chunk.speaker ?? ''),
            );
          component.registerDomEvent(label, 'contextmenu', (event) => {
            event.preventDefault();
            const menu = new Menu();
            if (sourceStart !== undefined)
              menu.addItem((item) =>
                item
                  .setTitle(t('ui.renameSpeaker'))
                  .setIcon('pencil')
                  .onClick(() => this.beginSpeakerEditing(label, sourceStart, chunk.speaker ?? '')),
              );
            menu.addItem((item) =>
              item
                .setTitle(t('ui.changeSpeakerColor'))
                .setIcon('palette')
                .onClick(() => this.openSpeakerColor(chunk.speaker ?? '')),
            );
            menu.showAtMouseEvent(event);
          });
        }
        try {
          if (!chunk.parts) {
            if (chunk.markdown)
              await MarkdownRenderer.render(
                this.app,
                chunk.markdown,
                container,
                file.path,
                component,
              );
            await renderAnnotations(
              this.app,
              container,
              chunk.annotations ?? [],
              this.options,
              file.path,
              component,
              (note) => this.openAnnotationEditor(note),
              this.source,
              () => this.pauseFollow(),
              (note) => this.confirmAnnotationDeletion(note),
            );
          } else {
            if (this.options.mode === 'paragraph' && this.options.joinSentences)
              container.addClass('transcript-studio-joined');
            for (const part of chunk.parts) {
              if (revision !== this.revision) return;
              const text = container.createDiv({ cls: 'transcript-studio-segment' });
              this.segmentSources.set(text, part.sourceStart);
              component.registerDomEvent(text, 'focus', () => {
                this.selected = text;
                this.syncToolbar();
              });
              component.registerDomEvent(text, 'pointerdown', (event) => {
                const document = parseTranscript(this.source);
                const segment = document.segments.find(
                  (item) => item.source.start === part.sourceStart,
                );
                const offset = segment
                  ? cursorSourceOffset(text, document, segment, {
                      x: event.clientX,
                      y: event.clientY,
                    })
                  : null;
                this.annotationCursor =
                  offset === null
                    ? null
                    : { source: this.source, sourceStart: part.sourceStart, offset };
                this.selected = text;
                this.syncToolbar();
              });
              component.registerDomEvent(text, 'contextmenu', (event) => {
                if (this.editing || this.annotationEditor) return;
                event.preventDefault();
                const document = parseTranscript(this.source);
                const segment = document.segments.find(
                  (item) => item.source.start === part.sourceStart,
                );
                const selected = segment ? selectedSourceSpan(text, document, segment) : null;
                const menu = new Menu();
                const cursor = segment
                  ? cursorSourceOffset(
                      text,
                      document,
                      segment,
                      event.clientX || event.clientY
                        ? { x: event.clientX, y: event.clientY }
                        : undefined,
                    )
                  : null;
                this.annotationPlacementItems(menu, part.sourceStart, selected, cursor);
                menu.showAtMouseEvent(event);
              });
              text.tabIndex = 0;
              text.setAttribute(
                'aria-label',
                id
                  ? t('ui.segmentPlayEdit', { time: displayTime(part.startMs, true) })
                  : t('ui.segmentEdit', { time: displayTime(part.startMs, true) }),
              );
              text.title = id ? t('ui.clickToPlayDoubleClickToEdit') : t('ui.doubleClickToEditF');
              component.register(
                bindSegmentActions(text, {
                  ...(id
                    ? {
                        play: () => {
                          if (revision === this.revision) this.play(part.startMs);
                        },
                      }
                    : {}),
                  edit: () => {
                    if (revision === this.revision) this.beginEditing(text, part.sourceStart);
                  },
                  editing: () => this.editing !== null,
                }),
              );
              timedElements.push({ startMs: part.startMs, endMs: part.endMs, element: text });
              await MarkdownRenderer.render(
                this.app,
                part.bodyMarkdown ?? part.markdown,
                text,
                file.path,
                component,
              );
              await renderAnnotations(
                this.app,
                text,
                part.annotations ?? [],
                this.options,
                file.path,
                component,
                (note) => this.openAnnotationEditor(note),
                this.source,
                () => this.pauseFollow(),
                (note) => this.confirmAnnotationDeletion(note),
              );
              if (revision !== this.revision) return;
              if (part.timestampEndMs !== undefined)
                prependSegmentTimestamp(text, part.startMs, part.timestampEndMs, this.options);
            }
          }
        } finally {
          if (revision !== this.revision) component.unload();
        }
      }
    }
    if ((this.options.stickySpeakerHeader ?? true) && this.viewport)
      mountStickySpeaker(
        component,
        body,
        this.viewport,
        speakerRuns,
        this.options,
        () =>
          this.pinned && this.mediaHost && !this.mediaHost.hidden ? this.mediaHost.offsetHeight : 0,
        () => this.updateScrollPastEnd(),
      );
    this.initializedFolds = true;
    if (this.viewport) {
      this.viewport.scrollTop = scrollTop;
      if (annotationScrollAnchor?.source === this.source) {
        const target = [...this.segmentSources].find(
          ([, start]) => start === annotationScrollAnchor.start,
        )?.[0];
        if (target)
          this.viewport.scrollTop +=
            target.getBoundingClientRect().top - annotationScrollAnchor.top;
      }
      this.expectedScrollTop = this.viewport.scrollTop;
    }
    if (this.annotationScrollAnchor === annotationScrollAnchor) this.annotationScrollAnchor = null;
    this.timedElements = timedElements.sort((a, b) => a.startMs - b.startMs);
    if (this.lastTimeMs !== null) this.updateActive(this.lastTimeMs);
    this.syncToolbar();
  }

  acceptSource(file: TFile, source: string): void {
    if (this.file !== file) return;
    this.source = source;
    this.annotationBrowser?.updateSource(source);
    this.refresh();
  }

  private beginEditing(element: HTMLElement, sourceStart: number): void {
    if (this.annotationEditor) return;
    if (this.editing) {
      if (!this.editing.editor.dirty) this.finishEditing();
      else this.editing.editor.focus();
      return;
    }
    const file = this.file;
    if (!file) return;
    try {
      const draft = segmentDraft(this.source, sourceStart);
      const key = `segment:${sourceStart}`;
      const timing = this.timedElements.find((item) => item.element === element);
      if (timing) this.media?.beginFragment(timing.startMs, timing.endMs);
      const path = file.path;
      this.revealActive(element);
      element.addClass('is-editing');
      const editor = this.addChild(
        new InlineSegmentEditor(
          element,
          draft.text,
          async (text) => {
            await this.plugin.saveTextEdit(
              file,
              editSegment(draft, text),
              () => this.editing?.editor === editor && this.file === file && file.path === path,
            );
            this.canceledEdit = null;
            this.finishEditing();
          },
          (text) => this.cancelEditing(file, draft.source, key, draft.text, text),
          this.media && timing
            ? {
                replay: () => this.media?.replayFragment(),
                toggle: () => this.media?.toggleFragment(),
                loop: () => this.media?.loopFragment() ?? false,
              }
            : undefined,
          undefined,
          this.canceledEditRecovery(file, draft.source, key),
        ),
      );
      this.editing = { file, element, editor };
      this.syncToolbar();
    } catch (error) {
      element.removeClass('is-editing');
      this.plugin.diagnostics.report(error, 'view');
    }
  }

  private finishEditing(refresh = true): void {
    const editing = this.editing;
    if (!editing) return;
    this.media?.endFragment();
    this.editing = null;
    this.removeChild(editing.editor);
    editing.element.removeClass('is-editing');
    if (refresh) this.refresh();
  }

  stopPlaybackForUnload(): void {
    this.media?.stop(true);
  }

  private resetMedia(): void {
    this.followPausedByScroll = false;
    if (this.media) this.removeChild(this.media);
    this.media = null;
    this.mediaId = null;
    this.mediaPath = '';
    this.lastTimeMs = null;
    this.active?.removeClass('is-active');
    this.active = null;
    this.syncToolbar();
    if (this.mediaHost) this.mediaHost.hidden = true;
  }

  private applyVideoHeight(): void {
    this.mediaHost?.style.setProperty('--ts-video-height', `${this.videoHeight}px`);
    this.positionFollowNotice();
    this.updateScrollPastEnd();
  }

  private async setVideoHidden(hidden: boolean): Promise<void> {
    const previous = this.videoHidden;
    this.videoHidden = hidden;
    try {
      if (hidden) {
        this.media?.hide();
        if (this.mediaHost) this.mediaHost.hidden = true;
      } else await this.media?.show();
    } catch (error) {
      this.videoHidden = previous;
      this.media?.hide();
      throw error;
    } finally {
      this.syncToolbar();
      this.app.workspace.requestSaveLayout();
    }
  }

  private play(timeMs: number): void {
    if (!this.mediaHost || !this.mediaId) return;
    this.videoHidden = false;
    this.media ??= this.addChild(
      new VideoSession(
        this.app.workspace,
        this.mediaHost,
        this.mediaId,
        this.videoLocation,
        (time) => this.updateActive(time),
        (location) => {
          this.videoLocation = location;
          this.syncToolbar();
          this.app.workspace.requestSaveLayout();
        },
        () => {
          if (this.media?.playing) this.videoHidden = false;
          this.syncToolbar();
        },
        this.plugin.diagnostics,
      ),
    );
    void this.media
      .play(timeMs)
      .catch((error: unknown) => this.plugin.diagnostics.report(error, 'view'));
    this.updateActive(timeMs);
  }

  private updateActive(timeMs: number): void {
    this.lastTimeMs = timeMs;
    const element = activeSegment(this.timedElements, timeMs)?.element ?? null;
    if (element === this.active) {
      if (element && this.follow && !this.editing) this.revealActive(element);
      return;
    }
    this.active?.removeClass('is-active');
    this.active?.removeAttribute('aria-current');
    this.active = element;
    this.resumedActive = null;
    // A prior playback click must not keep the edit target on an old segment.
    this.selected = null;
    this.syncToolbar();
    if (!element) return;
    element.toggleClass('is-active', this.highlight);
    element.setAttribute('aria-current', 'true');
    if (this.follow && !this.editing) this.revealActive(element);
  }

  private syncToolbar(): void {
    this.editing?.editor.updatePlayback(this.media?.playing ?? false);
    const playing = this.media?.playing ?? false;
    if (this.followNotice)
      this.followNotice.hidden = !(
        this.followPausedByScroll &&
        this.follow &&
        playing &&
        this.mediaId &&
        this.active &&
        !this.editing
      );
    const toolbar = this.toolbar;
    if (!toolbar) return;
    const specs = [
      {
        group: 'playback',
        icon: playing ? 'pause' : 'play',
        label: playing
          ? t('ui.pauseVideo')
          : this.videoHidden
            ? t('ui.showAndPlayVideo')
            : t('ui.playVideo'),
        disabled: !this.mediaId,
        run: () => {
          if (this.media) this.media.togglePlayback();
          else this.play(this.lastTimeMs ?? this.timedElements[0]?.startMs ?? 0);
        },
      },
      {
        group: 'playback',
        icon: 'locate-fixed',
        label:
          this.follow && !this.followPausedByScroll
            ? t('ui.stopFollowingVideo')
            : this.followPausedByScroll
              ? t('ui.resumeFollowing')
              : t('ui.followVideo'),
        pressed: this.follow,
        run: () => {
          this.setFollow(this.followPausedByScroll || !this.follow);
        },
      },
      {
        group: 'playback',
        icon: 'highlighter',
        label: this.highlight ? t('ui.stopHighlightingActiveBlock') : t('ui.highlightActiveBlock'),
        pressed: this.highlight,
        run: () => {
          this.highlight = !this.highlight;
          this.active?.toggleClass('is-active', this.highlight);
        },
      },
      {
        group: 'layout',
        icon: this.pinned ? 'pin-off' : 'pin',
        label: this.pinned ? t('ui.unpinVideo') : t('ui.pinVideo'),
        pressed: this.pinned,
        disabled: this.videoLocation === 'window',
        run: () => {
          this.pinned = !this.pinned;
          this.expectedScrollTop = null;
        },
      },
      {
        group: 'layout',
        icon: 'external-link',
        label:
          this.videoLocation === 'window'
            ? t('ui.restoreEmbeddedVideo')
            : t('ui.openVideoInSeparateWindow'),
        disabled: !Platform.isDesktopApp || !this.mediaId,
        run: () => {
          this.videoLocation = this.videoLocation === 'window' ? 'inline' : 'window';
          void this.media
            ?.setLocation(this.videoLocation)
            .catch((error: unknown) => this.plugin.diagnostics.report(error, 'view'));
        },
      },
      {
        group: 'display',
        icon: 'users',
        label: this.options.speakers ? t('ui.hideSpeakers') : t('ui.showSpeakers'),
        pressed: this.options.speakers,
        run: () => this.setQuickDisplay({ speakers: !this.options.speakers }),
      },
      {
        group: 'display',
        icon: 'timer',
        label: timestampsVisible(this.options) ? t('ui.hideTimestamps') : t('ui.showTimestamps'),
        pressed: timestampsVisible(this.options),
        run: () => this.setQuickDisplay({ showTimestamps: !timestampsVisible(this.options) }),
      },
      {
        group: 'display',
        icon: this.options.collapsed ? 'chevrons-up-down' : 'chevrons-down-up',
        label: this.options.collapsed ? t('ui.expandAllSections') : t('ui.collapseAllSections'),
        pressed: this.options.collapsed,
        run: () => this.setQuickDisplay({ collapsed: !this.options.collapsed }),
      },
      {
        group: 'display',
        icon: 'messages-square',
        label: t('annotations.title'),
        pressed: this.options.annotationMode !== 'hidden',
        run: () => {
          const menu = new Menu();
          for (const mode of ['hidden', 'markers', 'compact', 'expanded'] as const)
            menu.addItem((item) =>
              item
                .setTitle(t(`annotations.${mode}`))
                .setChecked((this.options.annotationMode ?? 'markers') === mode)
                .onClick(() => this.setQuickDisplay({ annotationMode: mode })),
            );
          menu.addSeparator();
          menu.addItem((item) =>
            item
              .setTitle(t('annotations.compactLayout'))
              .setChecked(this.options.annotationCompactLayout ?? false)
              .onClick(() =>
                this.setQuickDisplay({
                  annotationCompactLayout: !this.options.annotationCompactLayout,
                }),
              ),
          );
          menu.addSeparator();
          for (const [key, label] of [
            ['annotationObsidian', 'obsidian'],
            ['annotationHtml', 'html'],
            ['annotationFootnotes', 'footnotes'],
            ['annotationCallouts', 'callouts'],
          ] as const)
            menu.addItem((item) =>
              item
                .setTitle(t(`annotations.${label}`))
                .setChecked(this.options[key] ?? true)
                .onClick(() => this.setQuickDisplay({ [key]: !(this.options[key] ?? true) })),
            );
          menu.addSeparator();
          const target = this.annotationCreationTarget();
          if (target)
            this.annotationPlacementItems(menu, target.sourceStart, target.span, target.offset);
          menu.addItem((item) =>
            item
              .setTitle(t('annotations.browse'))
              .setIcon('list')
              .onClick(() => this.openAnnotationBrowser()),
          );
          const anchor = toolbar.querySelector<HTMLElement>('[data-icon="messages-square"]');
          const bounds = anchor?.getBoundingClientRect();
          if (bounds) menu.showAtPosition({ x: bounds.left, y: bounds.bottom });
        },
      },
      {
        group: 'editing',
        icon: 'pencil',
        label: t('ui.editCurrentBlock'),
        hint: t('ui.fOnAFocusedBlock'),
        disabled: !(this.selected || this.active),
        run: () => {
          const element = this.selected ?? this.active;
          const start = element ? this.segmentSources.get(element) : undefined;
          if (element && start !== undefined) this.beginEditing(element, start);
        },
      },
    ];
    specs.forEach((action, index) => {
      const existing = toolbar.children.item(index);
      const button =
        existing instanceof
        (toolbar.ownerDocument.defaultView?.HTMLButtonElement ?? HTMLButtonElement)
          ? existing
          : toolbar.createEl('button');
      if (button.getAttribute('data-icon') !== action.icon) {
        setIcon(button, action.icon);
        button.setAttribute('data-icon', action.icon);
      }
      const label = action.hint
        ? t('ui.actionWithHint', { label: action.label, hint: action.hint })
        : action.label;
      if (button.getAttribute('aria-label') !== label) setTooltip(button, label);
      button.setAttribute('aria-label', label);
      if (action.pressed !== undefined) button.setAttribute('aria-pressed', String(action.pressed));
      else button.removeAttribute('aria-pressed');
      button.setAttribute(
        'data-group-start',
        String(index > 0 && specs[index - 1]?.group !== action.group),
      );
      button.setAttribute('type', 'button');
      button.disabled = action.disabled ?? false;
      button.onclick = () => {
        action.run();
        this.syncToolbar();
        this.app.workspace.requestSaveLayout();
      };
    });
    this.mediaHost?.toggleClass('is-pinned', this.pinned);
    this.positionFollowNotice();
    this.updateScrollPastEnd();
  }

  private annotationCreationTarget(): {
    sourceStart: number;
    span: TextSelection | null;
    offset: number | null;
  } | null {
    const element = this.selected ?? this.active;
    const sourceStart = element ? this.segmentSources.get(element) : undefined;
    if (!element || sourceStart === undefined) return null;
    const document = parseTranscript(this.source);
    const segment = document.segments.find((item) => item.source.start === sourceStart);
    return segment
      ? {
          sourceStart,
          span: selectedSourceSpan(element, document, segment),
          offset:
            cursorSourceOffset(element, document, segment) ??
            (this.annotationCursor?.source === this.source &&
            this.annotationCursor.sourceStart === sourceStart
              ? this.annotationCursor.offset
              : null),
        }
      : null;
  }
  private annotationPlacementItems(
    menu: Menu,
    sourceStart: number,
    selected: TextSelection | null,
    cursor: number | null,
  ): void {
    const snapshot = this.source;
    const segment = parseTranscript(snapshot).segments.find(
      (item) => item.source.start === sourceStart,
    );
    if (!segment) return;
    const placements = annotationPlacements(snapshot, segment, cursor, selected);
    const placement = (position: AnnotationPosition) =>
      placements.find((item) => item.position === position);
    const entries = [
      ['atCursor', 'cursor'],
      ['startOfSegment', 'start'],
      ['endOfSegment', 'end'],
      ['selectedText', 'selection'],
    ] as const;
    for (const [label, position] of entries) {
      const target = placement(position);
      menu.addItem((item) =>
        item
          .setTitle(t(`annotations.${label}`))
          .setIcon('message-square-plus')
          .setDisabled(!target)
          .onClick(() => {
            if (target && snapshot === this.source)
              this.openAnnotationEditor(
                undefined,
                sourceStart,
                target.target,
                target.offset,
                position,
              );
          }),
      );
    }
  }

  addAnnotation(): void {
    const target = this.annotationCreationTarget();
    if (!target) {
      new Notice(t('annotations.chooseSegment'));
      return;
    }
    this.openAnnotationEditor(
      undefined,
      target.sourceStart,
      target.span ?? undefined,
      target.offset ?? undefined,
      target.span ? 'selection' : target.offset === null ? 'end' : 'cursor',
    );
  }

  openAnnotationBrowser(): void {
    if (this.annotationBrowser || this.annotationEditor || this.editing) return;
    const browser = new AnnotationBrowser(this.app, this.source, {
      time: (timeMs) => displayTime(timeMs, true),
      play: (timeMs) => this.play(timeMs),
      playable: this.hasMedia(),
      edit: (note) => this.openAnnotationEditor(note),
      closed: () => {
        this.annotationBrowser = null;
      },
      jump: (note) => {
        this.followPausedByScroll = this.follow;
        const element =
          this.body?.querySelector<HTMLElement>(
            `[data-annotation-marker-start~="${note.source.start}"]`,
          ) ??
          this.body?.querySelector<HTMLElement>(`[data-annotation-start="${note.source.start}"]`) ??
          [...this.segmentSources].find(([, start]) => start === note.segmentStart)?.[0];
        if (element) {
          let parent: HTMLElement | null = element;
          while (parent && parent !== this.body) {
            if (parent.matches('details')) parent.setAttribute('open', '');
            parent = parent.parentElement;
          }
          element.scrollIntoView({ block: 'center' });
          element.tabIndex = -1;
          element.focus({ preventScroll: true });
        }
        this.syncToolbar();
      },
    });
    this.annotationBrowser = browser;
    this.register(() => browser.close());
    browser.open();
  }

  private confirmAnnotationDeletion(note: Annotation): void {
    this.openAnnotationEditor(note, undefined, undefined, undefined, undefined, true);
  }

  private openAnnotationEditor(
    note?: Annotation,
    segmentStart?: number,
    selected?: TextSelection,
    insertionOffset?: number,
    initialPosition?: AnnotationPosition,
    confirmDelete = false,
  ): void {
    if (this.editing || this.annotationEditor || !this.file) return;
    const file = this.file;
    const source = this.source;
    const document = parseTranscript(source);
    const matches = note?.anchor
      ? document.segments.filter((item) => item.startMs === note.anchor?.startMs)
      : [];
    const segment =
      document.segments.find(
        (item) => item.source.start === (segmentStart ?? note?.segmentStart),
      ) ??
      (matches.length === 1 ? matches[0] : undefined) ??
      (note?.kind === 'callout' && !note.anchor
        ? (document.segments.filter((item) => item.source.end <= note.source.start).at(-1) ??
          document.segments.find((item) => item.source.start >= note.source.end))
        : undefined);
    if (!note && !segment) return;
    const path = file.path;
    const valid = (): boolean => this.file === file && file.path === path && this.source === source;
    const previewQuote =
      selected?.text ??
      note?.targetText ??
      (note?.anchor && note.anchor.scope !== 'segment' ? anchorQuote(note.anchor) : undefined);
    const annotations = readAnnotations(document);
    const excluded = annotations.flatMap((annotation) =>
      annotation.definition ? [annotation.source, annotation.definition] : [annotation.source],
    );
    const placements = segment
      ? annotationPlacements(source, segment, insertionOffset ?? null, selected ?? null)
      : [];
    const initialPlacement =
      placements.find(
        (placement) =>
          placement.position ===
          (initialPosition ??
            (selected ? 'selection' : insertionOffset === undefined ? 'end' : 'cursor')),
      ) ?? placements.find((placement) => placement.position === 'end');
    const editorPlacements = segment
      ? placements.map((placement) => ({
          placement,
          excerpt: placementExcerpt(source, segment, placement, excluded),
        }))
      : [];
    const contextExcerpt = editorPlacements.find(
      (item) => item.placement.position === initialPlacement?.position,
    )?.excerpt;
    const previousFollowPause = this.followPausedByScroll;
    this.followPausedByScroll = this.follow;
    let transientMarker: HTMLElement | null = null;
    let transientHighlights: HTMLElement[] = [];
    const clearTransientPlacement = (): void => {
      transientMarker?.remove();
      transientMarker = null;
      for (const highlight of transientHighlights) highlight.replaceWith(...highlight.childNodes);
      transientHighlights = [];
    };
    const showTransientPlacement = (
      kind: AnnotationKind,
      placement: (typeof placements)[number],
    ): void => {
      clearTransientPlacement();
      if (!segment) return;
      let host: HTMLElement | undefined;
      for (const [element, start] of this.segmentSources)
        if (start === segment.source.start) {
          host = element;
          break;
        }
      if (!host) return;
      const previousTargets = new Set(host.querySelectorAll('.ts-annotation-target'));
      const marker = createSpan();
      marker.className = 'ts-annotation-marker ts-annotation-placement-transient';
      marker.dataset.kind = kind;
      marker.setAttribute('aria-hidden', 'true');
      if (kind === 'footnote') marker.createEl('sup', { text: String(1) });
      else setIcon(marker, kind === 'callout' ? 'sticky-note' : 'message-square-plus');
      const target = placement.target ?? {
        start: placement.offset,
        end: placement.offset,
      };
      const placed = placeAnnotationMarker(host, marker, source, {
        comment: { bodyOffset: 0 },
        targetText: placement.target?.text ?? '',
        anchorTarget: target,
        kind: 'obsidian',
        source: target,
        body: target,
        text: '',
        segmentStart: segment.source.start,
      });
      if (!placed && placement.position === 'start') host.prepend(marker);
      else if (!placed && placement.position === 'end') host.append(marker);
      else if (!placed) return;
      transientMarker = marker;
      for (const highlight of host.querySelectorAll<HTMLElement>('.ts-annotation-target'))
        if (!previousTargets.has(highlight)) {
          highlight.addClass('ts-annotation-placement-transient-target');
          transientHighlights.push(highlight);
        }
    };
    const editor = new AnnotationEditor(this.app, {
      confirmDelete,
      workspace: this.contentEl,
      anchor: () =>
        transientMarker ??
        (note ? annotationEditorAnchor(this.body, note.source.start) : null) ??
        [...this.segmentSources].find(([, start]) => start === segment?.source.start)?.[0] ??
        null,
      text: note ? editableAnnotationText(note) : '',
      kind: note?.kind ?? this.plugin.annotationFormat,
      editing: !!note,
      path,
      context: {
        time: segment ? displayTime(segment.startMs, false) : '',
        ...(segment?.speaker ? { speaker: segment.speaker } : {}),
        text:
          previewQuote ??
          (contextExcerpt
            ? `${contextExcerpt.before}${contextExcerpt.target}${contextExcerpt.after}`
            : ''),
      },
      ...(!note
        ? {
            placements: editorPlacements,
            ...(initialPlacement ? { initialPlacement } : {}),
            placementChanged: showTransientPlacement,
          }
        : {}),
      save: async (text, kind, callout, placement) => {
        if (
          !note &&
          kind === 'callout' &&
          (!placement || !placementAllowed(kind, placement.position))
        )
          throw new Error(t('annotations.invalidTarget'));
        const change = note
          ? editAnnotation(
              source,
              note,
              kind === 'callout' ? writeCallout(text, callout) : text,
              new Date().toISOString(),
            )
          : kind === 'callout' && placement
            ? createCalloutAnnotation(
                source,
                segment?.source.start ?? -1,
                placement.position === 'start' ? 'start' : 'end',
                text,
                callout,
              )
            : createAnnotation(
                source,
                segment?.source.start ?? -1,
                placement?.offset ?? initialPlacement?.offset ?? -1,
                kind,
                text,
                placement?.target,
                this.plugin.newCommentMetadata(),
              );
        await this.plugin.saveTextEdit(file, change, valid);
        this.plugin.annotationFormat = kind;
        void this.plugin
          .persistPreferences()
          .catch((error: unknown) => this.plugin.diagnostics.report(error, 'settings'));
      },
      ...(note
        ? {
            remove: async () => {
              await this.plugin.saveTextEdit(file, deleteAnnotation(source, note), valid);
            },
          }
        : {}),
      closed: () => {
        clearTransientPlacement();
        this.followPausedByScroll = previousFollowPause;
        this.annotationEditor = null;
        this.syncToolbar();
      },
    });
    this.annotationEditor = editor;
    this.register(() => editor.close());
    editor.open();
    this.syncToolbar();
  }

  private setQuickDisplay(patch: Partial<DisplaySettings>): void {
    this.overrides = { ...(this.overrideEnabled ? this.overrides : {}), ...patch };
    this.overrideEnabled = true;
    this.applyDisplaySettings();
  }

  private updateScrollPastEnd(): void {
    const viewport = this.viewport;
    if (!viewport || !this.body) return;
    const videoHeight =
      this.pinned && this.videoLocation === 'inline' && this.mediaHost && !this.mediaHost.hidden
        ? this.mediaHost.offsetHeight
        : 0;
    const speakerHeight =
      Number.parseFloat(viewport.style.getPropertyValue('--ts-sticky-speaker-height')) || 0;
    const space = `${Math.max(0, viewport.clientHeight - videoHeight - speakerHeight) / 2}px`;
    if (viewport.style.getPropertyValue('--ts-scroll-past-end') !== space)
      viewport.style.setProperty('--ts-scroll-past-end', space);
  }

  private positionFollowNotice(): void {
    const viewport = this.viewport;
    const notice = this.followNotice;
    if (!viewport || !notice || notice.hidden) return;
    const video = this.mediaHost;
    let videoEdge = 0;
    if (this.videoLocation === 'inline' && video && !video.hidden)
      videoEdge = this.pinned
        ? video.offsetHeight
        : video.getBoundingClientRect().bottom -
          viewport.getBoundingClientRect().top -
          viewport.clientTop;
    const limit = Math.max(0, viewport.clientHeight - notice.offsetHeight - 16);
    viewport.style.setProperty(
      '--ts-follow-offset',
      `${Math.max(0, Math.min(videoEdge, limit))}px`,
    );
  }

  private setFollow(enabled: boolean): void {
    this.manualScrolling = false;
    if (this.followResumeTimer !== null)
      this.followResumeTimer.window.clearTimeout(this.followResumeTimer.id);
    this.followResumeTimer = null;
    this.resumedActive = null;
    this.follow = enabled;
    this.followPausedByScroll = false;
    this.expectedScrollTop = null;
    if (this.followNotice) this.followNotice.hidden = true;
    if (enabled && this.active && !this.editing) this.revealActive(this.active);
    if (enabled && this.viewport) this.expectedScrollTop = this.viewport.scrollTop;
  }

  private pauseFollow(): void {
    if (this.editing || !this.follow) return;
    this.followPausedByScroll = true;
    this.expectedScrollTop = null;
    this.syncToolbar();
  }

  private followBlocked(): boolean {
    const document = this.contentEl?.ownerDocument;
    const selection = document?.getSelection();
    return (
      !!this.editing ||
      !!this.annotationEditor ||
      !!(
        selection &&
        !selection.isCollapsed &&
        selection.anchorNode &&
        this.contentEl.contains(selection.anchorNode)
      ) ||
      !!this.viewport?.querySelector('textarea, input, [contenteditable="true"]')
    );
  }

  private readingBounds(): { top: number; bottom: number } | null {
    const viewport = this.viewport;
    if (!viewport) return null;
    const bounds = viewport.getBoundingClientRect();
    const video = this.mediaHost;
    const videoBottom =
      this.videoLocation === 'inline' && video && !video.hidden
        ? video.getBoundingClientRect().bottom
        : bounds.top;
    const stripBottom =
      this.followNotice && !this.followNotice.hidden
        ? this.followNotice.getBoundingClientRect().bottom
        : bounds.top;
    const speakerHeight =
      Number.parseFloat(viewport.style.getPropertyValue('--ts-sticky-speaker-height')) || 0;
    return {
      top: Math.max(bounds.top, videoBottom, stripBottom) + speakerHeight,
      bottom: bounds.bottom,
    };
  }

  private activeFollowZone(): FollowZone {
    const bounds = this.readingBounds();
    if (!bounds || !this.active) return 'hold';
    const rect = this.active.getBoundingClientRect();
    return followZone(rect.top, rect.bottom, bounds.top, bounds.bottom);
  }

  private beginManualScroll(): void {
    this.manualScrolling = true;
    this.expectedScrollTop = null;
    if (this.followResumeTimer !== null)
      this.followResumeTimer.window.clearTimeout(this.followResumeTimer.id);
    const win = this.contentEl.ownerDocument.defaultView;
    if (!win) return;
    this.followResumeTimer = {
      window: win,
      id: win.setTimeout(() => {
        this.followResumeTimer = null;
        if (this.pointerScrolling) return;
        this.manualScrolling = false;
        // Only a completed manual scroll may restore follow; playback ticks never do.
        if (
          this.follow &&
          this.followPausedByScroll &&
          !this.followBlocked() &&
          this.manualReturnToCenter === this.active &&
          this.activeFollowZone() === 'center'
        ) {
          this.followPausedByScroll = false;
          this.resumedActive = this.active;
          this.syncToolbar();
        }
        this.manualReturnToCenter = null;
      }, 400),
    };
  }

  private manualReturnToCenter: HTMLElement | null = null;
  private resumedActive: HTMLElement | null = null;

  private onTranscriptScroll(): void {
    this.positionFollowNotice();
    this.updateScrollPastEnd();
    if (
      this.expectedScrollTop !== null &&
      Math.abs((this.viewport?.scrollTop ?? 0) - this.expectedScrollTop) < 2
    )
      return;
    if (!this.manualScrolling && !this.pointerScrolling) return;
    this.beginManualScroll();
    const zone = this.activeFollowZone();
    this.manualReturnToCenter = zone === 'center' ? this.active : null;
    if (zone === 'outside') this.pauseFollow();
  }

  private revealActive(element: HTMLElement): void {
    if (
      this.manualScrolling ||
      this.followPausedByScroll ||
      this.resumedActive === element ||
      this.followBlocked()
    )
      return;
    const details = element.closest('details');
    if (details) details.open = true;
    const body = this.viewport;
    if (!body) return;
    const rect = element.getBoundingClientRect();
    const bounds = this.readingBounds();
    if (!bounds) return;
    const delta = followScrollDelta(rect.top, rect.bottom, bounds.top, bounds.bottom);
    if (delta !== 0) {
      body.scrollTop += delta;
      this.expectedScrollTop = body.scrollTop;
    }
  }
}

export default class TranscriptStudioPlugin extends Plugin {
  private lastTextEdit: { file: TFile; path: string; change: TextChange } | null = null;
  private lastChapterImport: { file: TFile; path: string; before: string; after: string } | null =
    null;
  annotationPreviewLayout: AnnotationPreviewLayout = 'replace';
  annotationFormat: AnnotationKind = 'obsidian';
  annotationMetadata = {
    includeAuthor: false,
    authorName: '',
    includeDate: false,
    dateTime: false,
  };
  newCommentMetadata(): CommentMetadata {
    return {
      ...(this.annotationMetadata.includeAuthor && this.annotationMetadata.authorName.trim()
        ? { displayName: this.annotationMetadata.authorName.trim() }
        : {}),
      ...(this.annotationMetadata.includeDate
        ? {
            createdAt: formatCommentCreationDate(new Date(), this.annotationMetadata.dateTime),
          }
        : {}),
    };
  }
  displaySettings: DisplaySettings = { ...DEFAULT_DISPLAY_SETTINGS };
  updateDisplaySettings(settings: DisplaySettings): void {
    this.displaySettings = settings;
    for (const leaf of this.app.workspace.getLeavesOfType(VIEW))
      if (leaf.view instanceof TranscriptView) leaf.view.applyDisplaySettings();
    void this.persistPreferences().catch((error: unknown) =>
      this.diagnostics.report(error, 'plugin'),
    );
  }
  async setSpeakerColor(name: string, color: string | null): Promise<void> {
    if (color !== null && !/^#[0-9a-f]{6}$/i.test(color))
      throw new Error(t('ui.invalidSpeakerColor'));
    const colors = { ...this.displaySettings.speakerColors };
    if (color === null) delete colors[name];
    else
      Object.defineProperty(colors, name, {
        value: color,
        enumerable: true,
        configurable: true,
        writable: true,
      });
    this.displaySettings = { ...this.displaySettings, speakerColors: colors };
    for (const leaf of this.app.workspace.getLeavesOfType(VIEW))
      if (leaf.view instanceof TranscriptView) leaf.view.refreshSpeakerColors();
    await this.persistPreferences();
  }
  profiles: SavedProfile[] = [];
  defaultProfile = 'Reading';
  chapterSettings = readChapterSettings(undefined);
  private preferencesWrite: Promise<void> = Promise.resolve();
  private settingsReadable = true;

  profileOptions(name: string): ViewOptions | undefined {
    return (
      Object.entries(PROFILES).find(([key]) => key === name)?.[1] ??
      this.profiles.find((item) => item.name === name)?.options
    );
  }
  persistPreferences(): Promise<void> {
    if (!this.settingsReadable)
      return Promise.reject(new Error(t('diagnostics.settingsUnavailable')));
    const write = (): Promise<void> =>
      this.saveData({
        ...this.preferences,
        displaySettings: this.displaySettings,
        profiles: this.profiles,
        defaultProfile: this.defaultProfile,
        chapterSettings: this.chapterSettings,
        annotationMetadata: this.annotationMetadata,
        annotationFormat: this.annotationFormat,
        annotationPreviewLayout: this.annotationPreviewLayout,
      });
    // Serialize settings writes; each caller still receives its own failure.
    this.preferencesWrite = this.preferencesWrite.then(write, write);
    return this.preferencesWrite.catch((error: unknown) => {
      this.diagnostics.report(error, 'settings');
      throw error;
    });
  }
  private async applyTextChange(
    file: TFile,
    change: TextChange,
    valid: () => boolean,
  ): Promise<void> {
    const path = file.path;
    const output = await writeSource(
      this.app,
      file,
      (current) => {
        if (
          this.stopped ||
          file.path !== path ||
          !valid() ||
          activation(this.app.metadataCache.getFileCache(file)?.frontmatter) !== 'on'
        )
          throw new Error(t('ui.editingContextChangedReopenTheEditor'));
        if (current !== change.before) throw new Error(t('ui.sourceChangedYourDraftIsKeptCopy'));
        return change.after;
      },
      { nativeUndo: true },
    );
    for (const leaf of this.app.workspace.getLeavesOfType(VIEW))
      if (leaf.view instanceof TranscriptView) leaf.view.acceptSource(file, output);
  }

  async saveTextEdit(file: TFile, change: TextChange, valid: () => boolean): Promise<void> {
    const path = file.path;
    try {
      await this.applyTextChange(file, change, valid);
    } catch (error) {
      this.diagnostics.report(error, 'source');
      throw error;
    }
    if (change.before !== change.after) this.lastTextEdit = { file, path, change };
  }

  openExportDialog(file: TFile): void {
    if (activation(this.app.metadataCache.getFileCache(file)?.frontmatter) !== 'on') {
      new Notice(t('ui.exportRequiresASupportedTranscriptFormatSee'));
      return;
    }
    const modal = new ExportModal(this.app, file, this.diagnostics);
    this.register(() => modal.close());
    modal.open();
  }
  openImportDialog(): void {
    // TODO: Implement transcript import with explicit preview and guarded writes.
    const modal = new MovableModal(this.app);
    modal.setTitle(t('import.title'));
    modal.contentEl.createEl('p', { text: t('import.inDevelopment') });
    this.register(() => modal.close());
    modal.open();
  }
  openChapterDialog(file: TFile): void {
    if (activation(this.app.metadataCache.getFileCache(file)?.frontmatter) !== 'on') {
      new Notice(t('ui.chapterEditsBlockedUnsupportedFormatSeeDiagnostics'));
      return;
    }
    const modal = new ChapterImportModal(this.app, file, this.diagnostics);
    modal.preferences = { ...this.chapterSettings };
    modal.onPreferencesChanged = (settings) => {
      this.chapterSettings = { ...settings };
      return this.persistPreferences();
    };
    modal.onApplied = (before, after) => {
      this.lastChapterImport = { file, path: file.path, before, after };
    };
    this.register(() => modal.close());
    modal.open();
  }
  preferences = {
    interfaceLanguage: 'auto',
    autoOpen: true,
    defaultView: 'transcript',
    warn: true,
  };
  openReport(kind: 'bug' | 'feature' = 'bug'): void {
    if (this.stopped) return;
    const modal = new ReportModal(this.app, this.diagnostics, FEEDBACK_REPOSITORY, kind);
    this.register(() => modal.close());
    modal.open();
  }

  readonly diagnostics = new Diagnostics(
    (_code, retry) => {
      const fragment = createFragment();
      fragment.append(t('diagnostics.operationFailed'));
      let button: HTMLButtonElement | undefined;
      if (retry) {
        button = createEl('button');
        button.textContent = t('diagnostics.retry');
        button.onclick = () => {
          notice.hide();
          retry();
        };
        fragment.append(button);
      }
      const report = createEl('button');
      report.textContent = t('support.report');
      report.onclick = () => {
        notice.hide();
        this.openReport();
      };
      fragment.append(report);
      const notice = new Notice(fragment);
      return () => {
        notice.hide();
        report.onclick = null;
        if (button) button.onclick = null;
      };
    },
    () => ({
      pluginVersion: this.manifest.version,
      obsidianVersion: apiVersion,
      platform: Platform.isMobile ? 'mobile' : 'desktop',
      os: Platform.isIosApp
        ? 'ios'
        : Platform.isAndroidApp
          ? 'android'
          : Platform.isWin
            ? 'windows'
            : Platform.isMacOS
              ? 'macos'
              : Platform.isDesktopApp
                ? 'linux'
                : 'unknown',
      locale: appLocale(),
      displayMode: this.app.workspace.getActiveViewOfType(TranscriptView)
        ? 'transcript'
        : 'reading',
      mediaProvider: this.app.workspace.getActiveViewOfType(TranscriptView)?.hasMedia()
        ? 'youtube'
        : 'none',
    }),
  );
  private stopped = false;
  private readonly transitions = new WeakSet<WorkspaceLeaf>();
  private readonly viewContexts = new WeakMap<
    WorkspaceLeaf,
    WeakMap<TFile, { markdown?: ViewState; studio?: ViewState }>
  >();
  private readonly markdownActions = new WeakMap<
    MarkdownView,
    ReturnType<typeof addHeaderActions>
  >();

  private updateMarkdownAction(): void {
    const view = this.app.workspace.getActiveViewOfType(MarkdownView);
    if (!view) return;
    let header = this.markdownActions.get(view);
    if (!header) {
      const withFile =
        (run: (file: TFile) => void): (() => void) =>
        () => {
          if (view.file) run(view.file);
        };
      header = addHeaderActions(
        view,
        [
          {
            icon: 'list-tree',
            title: t('export.exportModal.chapters'),
            command: 'transcript-studio:transcript-chapters',
            group: 'navigation',
            secondary: true,
            run: withFile((file) => this.openChapterDialog(file)),
          },
          {
            icon: 'columns-2',
            title: t('ui.openMarkdownAndTranscriptStudio'),
            command: 'transcript-studio:open-transcript-to-side',
            group: 'views',
            secondary: true,
            run: withFile((file) => {
              void this.switchView(file, view.leaf, VIEW, true);
            }),
          },
          {
            icon: 'captions',
            title: t('ui.openInTranscriptStudio'),
            command: 'transcript-studio:open-transcript-view',
            group: 'views',
            run: withFile((file) => {
              void this.switchView(file, view.leaf, VIEW, false);
            }),
          },
          {
            icon: 'download',
            title: t('command.export'),
            command: 'transcript-studio:export-transcript',
            group: 'document',
            secondary: true,
            run: withFile((file) => this.openExportDialog(file)),
          },
        ],
        (cleanup) => {
          view.register(cleanup);
          const reference = new WeakRef(cleanup);
          this.register(() => reference.deref()?.());
        },
      );
      this.markdownActions.set(view, header);
    }
    header.setVisible(
      !!view.file &&
        activation(this.app.metadataCache.getFileCache(view.file)?.frontmatter) !== 'off',
    );
  }

  private sourceOnly = new WeakSet<TFile>();
  private states = new WeakMap<TFile, string>();

  private current(): TFile | null {
    const view = this.app.workspace.getActiveViewOfType(TranscriptView);
    return view?.file ?? this.app.workspace.getActiveFile();
  }

  override async onload(): Promise<void> {
    setLocale(appLocale());
    const data: unknown = await this.diagnostics.run(async () => {
      try {
        const stored: unknown = await this.loadData();
        return stored;
      } catch (error) {
        this.settingsReadable = false;
        throw error;
      }
    }, 'settings');
    if (this.stopped) return;
    if (data && typeof data === 'object') {
      if (
        'annotationFormat' in data &&
        (data.annotationFormat === 'obsidian' ||
          data.annotationFormat === 'html' ||
          data.annotationFormat === 'footnote' ||
          data.annotationFormat === 'callout')
      )
        this.annotationFormat = data.annotationFormat;
      if (
        'annotationMetadata' in data &&
        data.annotationMetadata &&
        typeof data.annotationMetadata === 'object'
      ) {
        const settings = data.annotationMetadata;
        this.annotationMetadata = {
          includeAuthor: Reflect.get(settings, 'includeAuthor') === true,
          authorName:
            typeof Reflect.get(settings, 'authorName') === 'string'
              ? String(Reflect.get(settings, 'authorName'))
                  .replace(/[\r\n]/g, '')
                  .slice(0, 200)
              : '',
          includeDate: Reflect.get(settings, 'includeDate') === true,
          dateTime: Reflect.get(settings, 'dateTime') === true,
        };
      }
      if (
        'annotationPreviewLayout' in data &&
        (data.annotationPreviewLayout === 'replace' ||
          data.annotationPreviewLayout === 'below' ||
          data.annotationPreviewLayout === 'side')
      ) {
        this.annotationPreviewLayout = data.annotationPreviewLayout;
      }

      if (
        'interfaceLanguage' in data &&
        (data.interfaceLanguage === 'en' || data.interfaceLanguage === 'ru')
      )
        this.preferences.interfaceLanguage = data.interfaceLanguage;
      if ('chapterSettings' in data)
        this.chapterSettings = readChapterSettings(data.chapterSettings);
      if ('profiles' in data) this.profiles = readProfiles(data.profiles);
      if (
        'defaultProfile' in data &&
        typeof data.defaultProfile === 'string' &&
        this.profileOptions(data.defaultProfile)
      )
        this.defaultProfile = data.defaultProfile;
      if ('autoOpen' in data && typeof data.autoOpen === 'boolean')
        this.preferences.autoOpen = data.autoOpen;
      if ('warn' in data && typeof data.warn === 'boolean') this.preferences.warn = data.warn;
      if (
        'defaultView' in data &&
        (data.defaultView === 'markdown' || data.defaultView === 'transcript')
      )
        this.preferences.defaultView = data.defaultView;
    }
    setLocale(
      appLocale(
        this.preferences.interfaceLanguage === 'auto'
          ? undefined
          : this.preferences.interfaceLanguage,
      ),
    );
    this.displaySettings = {
      ...DEFAULT_DISPLAY_SETTINGS,
      ...(this.profileOptions(this.defaultProfile) ?? {}),
      showTimestamps: (this.profileOptions(this.defaultProfile)?.time ?? 'none') !== 'none',
      time:
        this.profileOptions(this.defaultProfile)?.time === 'none'
          ? 'start'
          : (this.profileOptions(this.defaultProfile)?.time ?? 'start'),
      ...readDisplayOverrides(
        data && typeof data === 'object' && 'displaySettings' in data ? data.displaySettings : {},
      ),
    };
    this.addCommand({
      id: 'report-an-issue',
      name: t('support.report'),
      callback: () => this.openReport(),
    });
    this.addCommand({
      id: 'browse-annotations',
      name: t('annotations.browse'),
      checkCallback: (checking) => {
        const view = this.app.workspace.getActiveViewOfType(TranscriptView);
        if (!view?.file) return false;
        if (!checking) view.openAnnotationBrowser();
        return true;
      },
    });
    this.addCommand({
      id: 'add-annotation',
      name: t('annotations.add'),
      checkCallback: (checking) => {
        const view = this.app.workspace.getActiveViewOfType(TranscriptView);
        if (!view?.file) return false;
        if (!checking) view.addAnnotation();
        return true;
      },
    });
    this.addCommand({
      id: 'export-transcript',
      name: t('command.export'),
      checkCallback: (checking) => {
        const file = this.current();
        if (!file || activation(this.app.metadataCache.getFileCache(file)?.frontmatter) !== 'on')
          return false;
        if (!checking) this.openExportDialog(file);
        return true;
      },
    });
    for (const [id, name] of [
      ['transcript-chapters', t('chapters.importModal.transcriptChapters')],
      ['import-chapters', t('ui.importChapters')],
    ] as const)
      this.addCommand({
        id,
        name,
        checkCallback: (checking) => {
          const file = this.current();
          if (
            !file ||
            file.extension !== 'md' ||
            activation(this.app.metadataCache.getFileCache(file)?.frontmatter) !== 'on'
          )
            return false;
          if (!checking) this.openChapterDialog(file);
          return true;
        },
      });
    this.addCommand({
      id: 'undo-transcript-text-edit',
      name: t('command.undoText'),
      checkCallback: (checking) => {
        const operation = this.lastTextEdit;
        if (!operation || this.current() !== operation.file) return false;
        if (!checking)
          void this.applyTextChange(
            operation.file,
            { before: operation.change.after, after: operation.change.before },
            () => operation.file.path === operation.path && this.lastTextEdit === operation,
          )
            .then(() => {
              if (this.lastTextEdit === operation) this.lastTextEdit = null;
            })
            .catch((error: unknown) => this.diagnostics.report(error, 'plugin'));
        return true;
      },
    });
    this.addCommand({
      id: 'undo-chapter-import',
      name: t('command.undoChapters'),
      checkCallback: (checking) => {
        const operation = this.lastChapterImport;
        if (!operation || this.current() !== operation.file) return false;
        if (!checking)
          void writeSource(this.app, operation.file, (current) => {
            if (
              this.stopped ||
              operation.file.path !== operation.path ||
              !chapterEditorsMatch(this.app, operation.file, current)
            )
              throw new Error(t('ui.contextChangedOrEditorHasUnsavedChanges'));
            return restoreChapterImport(current, operation.after, operation.before);
          })
            .then(() => {
              if (this.lastChapterImport === operation) this.lastChapterImport = null;
              new Notice(t('chapters.undone'));
            })
            .catch((error: unknown) => this.diagnostics.report(error, 'plugin'));
        return true;
      },
    });
    this.registerEvent(
      this.app.workspace.on('file-menu', (menu, file, _source, leaf) => {
        if (
          !(file instanceof TFile) ||
          file.extension !== 'md' ||
          activation(this.app.metadataCache.getFileCache(file)?.frontmatter) !== 'on'
        )
          return;
        for (const [title, type, side] of [
          [t('ui.openInTranscriptStudio'), VIEW, false],
          [t('ui.openInMarkdown'), 'markdown', false],
          [t('ui.openTranscriptStudioToTheSide'), VIEW, true],
          [t('ui.openMarkdownToTheSide'), 'markdown', true],
        ] as const)
          menu.addItem((item) =>
            item.setTitle(title).onClick(() => {
              void this.switchView(
                file,
                leaf ?? this.app.workspace.getMostRecentLeaf() ?? this.app.workspace.getLeaf(false),
                type,
                side,
              );
            }),
          );
        menu.addItem((item) =>
          item
            .setTitle(t('command.export'))
            .setIcon('download')
            .onClick(() => this.openExportDialog(file)),
        );
      }),
    );
    this.registerView(VIEW, (leaf: WorkspaceLeaf) => new TranscriptView(leaf, this));
    this.registerView(VIDEO_VIEW, (leaf: WorkspaceLeaf) => new VideoView(leaf));
    for (const action of ['Enable', 'Disable', 'Toggle'] as const) {
      this.addCommand({
        id: `${action.toLowerCase()}-current-note`,
        name: t(
          (
            {
              Enable: 'command.enable',
              Disable: 'command.disable',
              Toggle: 'command.toggle',
            } as const
          )[action],
        ),
        checkCallback: (checking) => {
          const file = this.current();
          if (!file || file.extension !== 'md') return false;
          if (!checking)
            void this.change(file, action).catch((error: unknown) =>
              this.diagnostics.report(error, 'plugin'),
            );
          return true;
        },
      });
    }
    this.addCommand({
      id: 'open-transcript-view',
      name: t('command.open'),
      checkCallback: (checking) => {
        const file = this.current();
        if (!file || activation(this.app.metadataCache.getFileCache(file)?.frontmatter) === 'off')
          return false;
        if (!checking) void this.open(file);
        return true;
      },
    });
    this.addCommand({
      id: 'open-markdown-source',
      name: t('ui.openMarkdownSource'),
      checkCallback: (checking) => {
        const file = this.current();
        if (!file || file.extension !== 'md') return false;
        if (!checking) {
          void this.openMarkdown(
            file,
            this.app.workspace.getMostRecentLeaf() ?? this.app.workspace.getLeaf(false),
          );
        }
        return true;
      },
    });
    for (const [id, name, type] of [
      ['open-markdown-to-side', t('ui.openMarkdownToTheSide'), 'markdown'],
      ['open-transcript-to-side', t('ui.openTranscriptStudioToTheSide'), VIEW],
    ] as const)
      this.addCommand({
        id,
        name,
        checkCallback: (checking) => {
          const file = this.current();
          if (!file || activation(this.app.metadataCache.getFileCache(file)?.frontmatter) === 'off')
            return false;
          if (!checking)
            void this.switchView(
              file,
              this.app.workspace.getMostRecentLeaf() ?? this.app.workspace.getLeaf(false),
              type,
              true,
            );
          return true;
        },
      });
    this.addCommand({
      id: 'check-installation',
      name: t('ui.checkInstallation'),
      callback: () => {
        new Notice(t('ui.transcriptStudioLoaded'));
      },
    });
    this.registerEvent(
      this.app.workspace.on('file-open', (file) => {
        this.updateMarkdownAction();
        if (file) this.sync(file, true);
      }),
    );
    this.registerEvent(
      this.app.workspace.on('active-leaf-change', () => this.updateMarkdownAction()),
    );
    this.registerEvent(
      this.app.metadataCache.on('changed', (file) => {
        this.updateMarkdownAction();
        this.sync(file, false);
      }),
    );
    this.registerEvent(
      this.app.vault.on('delete', (file) => {
        if (file instanceof TFile) this.close(file);
      }),
    );
    this.registerEvent(
      this.app.vault.on('rename', (file) => {
        if (file instanceof TFile) this.sync(file, false);
      }),
    );
    this.app.workspace.onLayoutReady(() => {
      // Restored video leaves have no live transcript session; the next text click binds a new one.
      for (const leaf of this.app.workspace.getLeavesOfType(VIDEO_VIEW))
        if (!(leaf.view instanceof VideoView) || !leaf.view.onClosed) leaf.detach();
      this.updateMarkdownAction();
      const file = this.current();
      if (file && !this.stopped) this.sync(file, true);
    });
    const saveAnnotationSettings = (): void => {
      void this.persistPreferences().catch((error: unknown) =>
        this.diagnostics.report(error, 'settings'),
      );
    };
    const tab = new (class extends PluginSettingTab {
      constructor(
        app: App,
        private readonly owner: TranscriptStudioPlugin,
      ) {
        super(app, owner);
      }

      override getSettingDefinitions(): SettingsRow[] {
        return [
          {
            name: t('support.heading'),
            render: (setting) => {
              setting.setHeading();
            },
          },
          {
            name: t('support.report'),
            aliases: [t('support.feature')],
            render: (setting) => {
              setting.settingEl.addClass('transcript-studio-settings-actions');
              setting
                .setName('')
                .addButton((button) =>
                  button.setButtonText(t('support.report')).onClick(() => this.owner.openReport()),
                )
                .addButton((button) =>
                  button
                    .setButtonText(t('support.feature'))
                    .onClick(() => this.owner.openReport('feature')),
                );
            },
          },
          {
            name: t('support.logs'),
            aliases: [t('support.system'), t('support.clear')],
            render: (setting) => {
              setting.settingEl.addClass('transcript-studio-settings-actions');
              setting
                .setName('')
                .addButton((button) =>
                  button.setButtonText(t('support.logs')).onClick(() => {
                    const modal = diagnosticLogs(this.owner.app, this.owner.diagnostics);
                    this.owner.register(() => modal.close());
                    modal.open();
                  }),
                )
                .addButton((button) =>
                  button.setButtonText(t('support.system')).onClick(() => {
                    void navigator.clipboard
                      .writeText(
                        JSON.stringify(this.owner.diagnostics.systemInformation(), null, 2),
                      )
                      .then(() => new Notice(t('support.systemCopied')))
                      .catch(() => new Notice(t('support.deliveryFailed')));
                  }),
                )
                .addButton((button) =>
                  button
                    .setButtonText(t('support.clear'))
                    .onClick(() => this.owner.diagnostics.clear()),
                );
            },
          },
          {
            name: t('ui.interfaceLanguage'),
            desc: t('ui.languageReload'),
            render: (setting) => {
              setting.addDropdown((dropdown) =>
                dropdown
                  .addOptions({ auto: t('ui.languageAuto'), en: 'English', ru: 'Русский' })
                  .setValue(this.owner.preferences.interfaceLanguage)
                  .onChange(async (value) => {
                    if (value !== 'auto' && value !== 'en' && value !== 'ru') return;
                    this.owner.preferences.interfaceLanguage = value;
                    await this.owner
                      .persistPreferences()
                      .catch((error: unknown) => this.owner.diagnostics.report(error, 'settings'));
                    setLocale(appLocale(value === 'auto' ? undefined : value));
                    this.refreshSettings();
                    new Notice(t('ui.languageReload'));
                  }),
              );
            },
          },
          {
            name: t('ui.automaticallyOpenTranscriptView'),
            render: (setting) => {
              setting.addToggle((toggle) =>
                toggle.setValue(this.owner.preferences.autoOpen).onChange(async (value) => {
                  this.owner.preferences.autoOpen = value;
                  await this.owner
                    .persistPreferences()
                    .catch((error: unknown) => this.owner.diagnostics.report(error, 'settings'));
                }),
              );
            },
          },
          {
            name: t('ui.defaultViewWhenOpeningANote'),
            render: (setting) => {
              setting.addDropdown((dropdown) =>
                dropdown
                  .addOptions({
                    transcript: t('ui.transcript'),
                    markdown: t('export.exportModal.markdown'),
                  })
                  .setValue(this.owner.preferences.defaultView)
                  .onChange(async (value) => {
                    this.owner.preferences.defaultView = value;
                    await this.owner
                      .persistPreferences()
                      .catch((error: unknown) => this.owner.diagnostics.report(error, 'settings'));
                  }),
              );
            },
          },
          {
            name: t('annotations.title'),
            render: (setting) => {
              setting.setHeading();
            },
          },
          {
            name: t('annotations.includeAuthor'),
            render: (setting) => {
              setting.addToggle((toggle) =>
                toggle.setValue(this.owner.annotationMetadata.includeAuthor).onChange((value) => {
                  this.owner.annotationMetadata.includeAuthor = value;
                  saveAnnotationSettings();
                }),
              );
            },
          },
          {
            name: t('annotations.defaultAuthor'),
            render: (setting) => {
              setting.addText((field) =>
                field.setValue(this.owner.annotationMetadata.authorName).onChange((value) => {
                  this.owner.annotationMetadata.authorName = value
                    .replace(/[\r\n]/g, '')
                    .slice(0, 200);
                  saveAnnotationSettings();
                }),
              );
            },
          },
          {
            name: t('annotations.includeDate'),
            render: (setting) => {
              setting.addToggle((toggle) =>
                toggle.setValue(this.owner.annotationMetadata.includeDate).onChange((value) => {
                  this.owner.annotationMetadata.includeDate = value;
                  saveAnnotationSettings();
                }),
              );
            },
          },
          {
            name: t('annotations.dateFormat'),
            render: (setting) => {
              setting.addDropdown((dropdown) =>
                dropdown
                  .addOptions({
                    date: t('annotations.dateOnly'),
                    datetime: t('annotations.dateAndTime'),
                  })
                  .setValue(this.owner.annotationMetadata.dateTime ? 'datetime' : 'date')
                  .onChange((value) => {
                    this.owner.annotationMetadata.dateTime = value === 'datetime';
                    saveAnnotationSettings();
                  }),
              );
            },
          },
          {
            name: t('ui.warnAboutUnsupportedFormat'),
            render: (setting) => {
              setting.addToggle((toggle) =>
                toggle.setValue(this.owner.preferences.warn).onChange(async (value) => {
                  this.owner.preferences.warn = value;
                  await this.owner
                    .persistPreferences()
                    .catch((error: unknown) => this.owner.diagnostics.report(error, 'settings'));
                }),
              );
            },
          },
        ];
      }

      override display(): void {
        this.refreshSettings();
      }

      private refreshSettings(): void {
        if (requireApiVersion('1.13.0')) {
          this.update();
          return;
        }
        this.containerEl.empty();
        this.containerEl.addClass('transcript-studio');
        for (const row of this.getSettingDefinitions()) {
          const setting = new Setting(this.containerEl).setName(row.name);
          if (row.desc) setting.setDesc(row.desc);
          row.render(setting);
        }
      }
    })(this.app, this);
    this.addSettingTab(tab);
  }

  private async change(file: TFile, action: string): Promise<void> {
    await this.app.fileManager.processFrontMatter(file, (properties: Record<string, unknown>) => {
      setActivation(
        properties,
        action === 'Enable' || (action === 'Toggle' && properties['transcript-studio'] !== true),
      );
    });
  }

  private close(file: TFile): void {
    for (const leaf of this.app.workspace.getLeavesOfType(VIEW)) {
      if (leaf.view instanceof TranscriptView && leaf.view.file === file)
        void this.openMarkdown(file, leaf);
    }
  }

  private sync(file: TFile, opening: boolean): void {
    if (this.stopped || file.extension !== 'md') return;
    const state = activation(this.app.metadataCache.getFileCache(file)?.frontmatter);
    const changed = this.states.get(file) !== state;
    if (changed) this.sourceOnly.delete(file);
    this.states.set(file, state);
    for (const leaf of this.app.workspace.getLeavesOfType(VIEW)) {
      if (leaf.view instanceof TranscriptView && leaf.view.file === file && state !== 'off')
        void leaf.view
          .show(file)
          .catch((error: unknown) => this.diagnostics.report(error, 'plugin'));
    }
    if (state === 'off') {
      this.close(file);
      return;
    }
    const exists = this.app.workspace
      .getLeavesOfType(VIEW)
      .some((leaf) => leaf.view instanceof TranscriptView && leaf.view.file === file);
    if (
      !exists &&
      !this.sourceOnly.has(file) &&
      this.current() === file &&
      this.preferences.autoOpen &&
      ((opening && this.preferences.defaultView === 'transcript') || (!opening && changed))
    )
      void this.open(file);
  }

  async openMarkdown(file: TFile, leaf: WorkspaceLeaf, side = false): Promise<void> {
    await this.switchView(file, leaf, 'markdown', side);
  }

  private async open(file: TFile, side = false): Promise<void> {
    await this.switchView(
      file,
      this.app.workspace.getMostRecentLeaf() ?? this.app.workspace.getLeaf(false),
      VIEW,
      side,
    );
  }

  private async switchView(
    file: TFile,
    origin: WorkspaceLeaf,
    type: string,
    side: boolean,
  ): Promise<void> {
    if (this.stopped || this.transitions.has(origin)) return;
    if (
      type === VIEW &&
      activation(this.app.metadataCache.getFileCache(file)?.frontmatter) === 'off'
    )
      return;
    if (!side && origin.view instanceof TranscriptView && !origin.view.canSwitch()) return;
    this.transitions.add(origin);
    let target = origin;
    let replacing = false;
    try {
      const view = origin.view;
      const path = file.path;
      if (view instanceof MarkdownView && view.file === file) await view.save();
      if (this.stopped || file.path !== path || origin.view !== view) return;
      let contexts = this.viewContexts.get(origin);
      if (!contexts) {
        contexts = new WeakMap();
        this.viewContexts.set(origin, contexts);
      }
      const context = contexts.get(file) ?? {};
      if (view instanceof MarkdownView && view.file === file)
        context.markdown = origin.getViewState();
      if (view instanceof TranscriptView && view.file === file)
        context.studio = origin.getViewState();
      contexts.set(file, context);
      if (type === 'markdown') this.sourceOnly.add(file);
      else this.sourceOnly.delete(file);
      if (side)
        target = this.app.workspace.createLeafBySplit(origin, 'vertical', type === 'markdown');
      const saved = type === 'markdown' ? context.markdown : context.studio;
      replacing = true;
      await target.setViewState({
        ...saved,
        type,
        active: true,
        state: { ...saved?.state, file: path },
      });
      await target.loadIfDeferred();
      if (
        type === VIEW &&
        (this.stopped ||
          activation(this.app.metadataCache.getFileCache(file)?.frontmatter) === 'off')
      ) {
        this.sourceOnly.add(file);
        await target.setViewState({ type: 'markdown', state: { file: file.path } });
        return;
      }
      if (target.view instanceof TranscriptView) await target.view.show(file);
    } catch (error) {
      this.diagnostics.report(error, 'plugin');
      // Failed save leaves the native editor intact; failed Studio creation returns to Markdown.
      if (replacing && type === VIEW) {
        this.sourceOnly.add(file);
        await target
          .setViewState({ type: 'markdown', state: { file: file.path } })
          .catch((fallback: unknown) => this.diagnostics.report(fallback, 'view'));
      }
    } finally {
      this.transitions.delete(origin);
    }
  }

  override onunload(): void {
    this.diagnostics.dispose();
    this.stopped = true;
    this.lastChapterImport = null;
    this.lastTextEdit = null;
    for (const leaf of this.app.workspace.getLeavesOfType(VIEW))
      if (leaf.view instanceof TranscriptView) leaf.view.stopPlaybackForUnload();
  }
}
