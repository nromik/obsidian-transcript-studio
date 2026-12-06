import type { Diagnostics } from '../diagnostics/diagnostics';
import { t } from '../i18n';
import { editorsMatch, writeSource } from '../source-write';
import { enableModalMovement } from '../views/modal-layout';
import { Modal, Notice, parseYaml, Setting, stringifyYaml } from 'obsidian';
import type { App, TFile } from 'obsidian';
import {
  legacyChapters,
  patchFrontmatter,
  previewChapters,
  writeChapterHeadings,
} from './chapters';
import { parseTranscript } from '../transcript/parser';
import { readChapterSettings } from './dialog-settings';
import type { ChapterDialogSettings } from './dialog-settings';

type ChapterAction = 'import' | 'clear';
interface PendingChapterChange {
  source: string;
  output: string;
  path: string;
  label: string;
  removeAll: boolean;
}

function isMapping(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

export function chapterEditorsMatch(app: App, file: TFile, source: string): boolean {
  return editorsMatch(app, file, source);
}

export class ChapterImportModal extends Modal {
  onApplied: (before: string, after: string) => void = () => {};
  preferences = readChapterSettings(undefined);
  onPreferencesChanged: (settings: ChapterDialogSettings) => Promise<void> = async () => {};
  private input = '';
  private revision = 0;
  private disposeWindowControls: (() => void) | null = null;
  private form: HTMLElement | null = null;
  private inputField: HTMLTextAreaElement | null = null;
  private review: HTMLElement | null = null;
  private footer: HTMLElement | null = null;
  private pending: PendingChapterChange | null = null;
  private report = '';
  private details: HTMLTextAreaElement | null = null;
  private reportArea: HTMLTextAreaElement | null = null;
  private applying = false;
  private stage: 'input' | 'review' = 'input';
  constructor(
    app: App,
    private readonly file: TFile,
    private readonly diagnostics?: Diagnostics,
  ) {
    super(app);
  }
  override onOpen(): void {
    this.modalEl.addClass('transcript-studio', 'transcript-studio-import-modal');
    this.contentEl.addClass('transcript-studio-chapter-workflow');
    this.titleEl.setText(t('chapters.importModal.transcriptChapters'));
    this.disposeWindowControls = enableModalMovement(this.modalEl, this.titleEl);
    const form = this.contentEl.createDiv({ cls: 'transcript-studio-chapter-stage' });
    this.form = form;
    const invalidate = (): void => {
      this.revision++;
      this.pending = null;
    };
    const inputSetting = new Setting(form);
    inputSetting.settingEl.addClass('transcript-studio-chapter-input');
    inputSetting
      .setName(t('chapters.importModal.oneChapterPerLineFirstTimeIs'))
      .addTextArea((text) => {
        this.inputField = text.inputEl;
        text.onChange((value) => {
          this.input = value;
          invalidate();
        });
      });
    new Setting(form).setName(t('chapters.importModal.allowNearestMatch')).addToggle((toggle) =>
      toggle.setValue(this.preferences.nearest).onChange((value) => {
        this.preferences.nearest = value;
        tolerance.disabled = !value;
        invalidate();
        this.savePreferences();
      }),
    );
    const toleranceLabel = form.createEl('label', {
      text: t('chapters.importModal.nearestToleranceSeconds'),
    });
    const tolerance = toleranceLabel.createEl('input', { type: 'number' });
    tolerance.min = '0';
    tolerance.step = '0.1';
    tolerance.value = String(this.preferences.toleranceMs / 1000);
    tolerance.disabled = !this.preferences.nearest;
    let enteredTolerance = this.preferences.toleranceMs;
    tolerance.oninput = () => {
      enteredTolerance = Math.round(tolerance.valueAsNumber * 1000);
      invalidate();
      if (Number.isSafeInteger(enteredTolerance) && enteredTolerance >= 0) {
        this.preferences.toleranceMs = enteredTolerance;
        this.savePreferences();
      }
    };
    tolerance.onchange = () => {
      if (!Number.isSafeInteger(enteredTolerance) || enteredTolerance < 0) {
        tolerance.value = String(this.preferences.toleranceMs / 1000);
        enteredTolerance = this.preferences.toleranceMs;
      }
    };
    new Setting(form)
      .setName(t('chapters.importModal.confirmSortingChaptersByTimestamp'))
      .addToggle((toggle) =>
        toggle.setValue(this.preferences.sort).onChange((value) => {
          this.preferences.sort = value;
          invalidate();
          this.savePreferences();
        }),
      );
    new Setting(form).setName(t('chapters.importModal.existingChapters')).addDropdown((dropdown) =>
      dropdown
        .addOptions({
          replace: t('chapters.importModal.replace'),
          merge: t('chapters.importModal.mergeRejectDuplicateBoundaries'),
        })
        .setValue(this.preferences.merge ? 'merge' : 'replace')
        .onChange((value) => {
          this.preferences.merge = value === 'merge';
          invalidate();
          this.savePreferences();
        }),
    );
    form.createEl('p', {
      text: t('chapters.importModal.reviewChangesBeforeApplyingOnlyChapterHeadings'),
    });
    this.review = this.contentEl.createDiv({ cls: 'transcript-studio-chapter-stage' });
    this.review.hidden = true;
    this.footer = this.contentEl.createDiv({ cls: 'transcript-studio-chapter-footer' });
    this.renderFooter();
  }

  private savePreferences(): void {
    void this.onPreferencesChanged({ ...this.preferences }).catch((error: unknown) => {
      this.diagnostics?.report(error, 'settings');
      this.pending = null;
      if (this.review)
        this.showReview(
          t('chapters.importModal.settingsCouldNotBeSaved', {
            error: t('diagnostics.operationFailed'),
          }),
          '',
          t('diagnostics.operationFailed'),
        );
      else
        new Notice(
          t('chapters.importModal.settingsCouldNotBeSaved', {
            error: t('diagnostics.operationFailed'),
          }),
        );
    });
  }

  private showReview(summary: string, text = '', details = ''): void {
    if (!this.review || !this.form) return;
    this.stage = 'review';
    this.form.hidden = true;
    this.review.hidden = false;
    this.review.empty();
    this.review.scrollTop = 0;
    const heading = this.review.createEl('h3', {
      text: t('chapters.importModal.reviewChapterChanges'),
    });
    heading.tabIndex = -1;
    this.review.createEl('p', { text: summary, attr: { role: 'status' } });
    this.report = [summary, text, details].filter(Boolean).join('\n\n');
    this.reportArea = this.review.createEl('textarea', {
      text,
      cls: 'transcript-studio-chapter-report',
      attr: { 'aria-label': t('chapters.importModal.chapterPreview') },
    });
    this.reportArea.value = text;
    this.reportArea.readOnly = true;
    this.reportArea.hidden = !text;
    this.details = this.review.createEl('textarea', {
      text: details,
      cls: 'transcript-studio-chapter-report',
      attr: { 'aria-label': t('chapters.importModal.detailedReport') },
    });
    this.details.value = details;
    this.details.readOnly = true;
    this.details.hidden = !this.preferences.debug || !details;
    this.renderFooter();
    heading.focus();
  }

  private renderFooter(): void {
    const footer = this.footer;
    if (!footer) return;
    footer.empty();
    const button = (text: string, callback: () => void): HTMLButtonElement => {
      const element = footer.createEl('button', { text });
      element.disabled = this.applying;
      element.onclick = callback;
      return element;
    };
    if (this.stage === 'input') {
      button(t('chapters.importModal.preview'), () => {
        void this.preview('import');
      }).addClass('mod-cta');
      button(t('chapters.importModal.removeAllChapters'), () => {
        void this.preview('clear');
      });
      button(t('chapters.importModal.cancel'), () => this.close());
    } else {
      button(t('chapters.importModal.back'), () => {
        if (this.applying) return;
        this.revision++;
        this.pending = null;
        this.stage = 'input';
        if (this.form) this.form.hidden = false;
        if (this.review) this.review.hidden = true;
        this.renderFooter();
        this.inputField?.focus();
      });
      button(t('chapters.importModal.copyReport'), () => {
        void this.copyReport();
      });
      const pending = this.pending;
      if (pending)
        button(pending.label, () => {
          void this.apply(pending);
        }).addClass(pending.removeAll ? 'mod-warning' : 'mod-cta');
    }
    const label = footer.createEl('label', {
      text: t('chapters.importModal.showInformationDebug'),
    });
    const debug = label.createEl('input', { type: 'checkbox' });
    debug.checked = this.preferences.debug;
    debug.disabled = this.applying;
    debug.onchange = () => {
      this.preferences.debug = debug.checked;
      if (this.details) this.details.hidden = !debug.checked || !this.details.value;
      this.savePreferences();
    };
  }

  private async copyReport(): Promise<void> {
    try {
      const clipboard = this.modalEl.ownerDocument.defaultView?.navigator.clipboard;
      if (!clipboard) throw new Error(t('chapters.importModal.clipboardUnavailable'));
      await clipboard.writeText(this.report);
      new Notice(t('chapters.importModal.reportCopied'));
    } catch {
      if (this.reportArea) {
        this.reportArea.hidden = false;
        this.reportArea.value = this.report;
        this.reportArea.focus();
        this.reportArea.select();
        new Notice(t('chapters.importModal.reportSelectedPressCtrlCmdCTo'));
      }
    }
  }

  private async apply(pending: PendingChapterChange): Promise<void> {
    if (this.applying || this.pending !== pending) return;
    const revision = this.revision;
    this.applying = true;
    this.renderFooter();
    try {
      const after = await writeSource(this.app, this.file, (current) => {
        if (
          revision !== this.revision ||
          this.file.path !== pending.path ||
          !chapterEditorsMatch(this.app, this.file, pending.source)
        )
          throw new Error(t('chapters.importModal.contextChangedPreviewAgain'));
        if (current !== pending.source) throw new Error(t('chapters.sourceChangedPreviewAgain'));
        return pending.output;
      });
      this.onApplied(pending.source, after);
      new Notice(t('chapters.importModal.chapterChangesAppliedUseTranscriptStudioUndo'));
      this.close();
    } catch (error) {
      this.diagnostics?.report(error, 'source', 'TS-MD-001');
      this.pending = null;
      this.showReview(
        t('chapters.importModal.changesWereNotApplied', {
          error: t('diagnostics.operationFailed'),
        }),
        '',
        t('diagnostics.operationFailed'),
      );
    } finally {
      this.applying = false;
      this.renderFooter();
    }
  }
  private async preview(action: ChapterAction): Promise<void> {
    const revision = ++this.revision;
    this.pending = null;
    this.showReview(t('chapters.importModal.checkingChapterChanges'));
    const removeAll = action === 'clear';
    try {
      const path = this.file.path;
      const source = await this.app.vault.read(this.file);
      if (revision !== this.revision) return;
      if (!chapterEditorsMatch(this.app, this.file, source))
        throw new Error(t('chapters.importModal.editorHasUnsavedChangesSaveBeforePreview'));
      const document = parseTranscript(source);
      const raw: unknown = document.frontmatter
        ? parseYaml(source.slice(document.frontmatter.start, document.frontmatter.end))
        : {};
      if (raw !== null && !isMapping(raw))
        throw new Error(t('chapters.importModal.frontmatterMustBeAMapping'));
      const properties: Record<string, unknown> = isMapping(raw) ? raw : {};
      const version = properties['transcript-format-version'] ?? properties['format-version'] ?? 1;
      if (version !== 1)
        throw new Error(t('chapters.importModal.unsupportedTranscriptFormatVersion'));
      const hasLegacy =
        Object.hasOwn(properties, 'chapters') || Object.hasOwn(properties, 'chapter-labels');
      if (removeAll && !hasLegacy && !document.chapters.length) {
        this.showReview(t('chapters.importModal.thisNoteHasNoChaptersToRemove'));
        return;
      }
      const legacy = removeAll
        ? []
        : legacyChapters(source, properties.chapters, properties['chapter-labels']);
      const result = removeAll
        ? { chapters: [], errors: [], warnings: [], prefixSegments: 0 }
        : previewChapters(source, this.input, {
            nearest: this.preferences.nearest,
            toleranceMs: this.preferences.toleranceMs,
            sort: this.preferences.sort,
          });
      const errors = [...result.errors];
      const chapters = [
        ...(this.preferences.merge && !removeAll
          ? document.chapters.length
            ? document.chapters
            : legacy
          : []),
        ...result.chapters,
      ];
      if (this.preferences.sort) chapters.sort((a, b) => a.startMs - b.startMs);
      else if (
        chapters.some((chapter, i) => i > 0 && chapter.startMs < (chapters[i - 1]?.startMs ?? 0))
      )
        errors.push(t('chapters.importModal.confirmSortingChaptersByTimestamp2'));
      const reportDetails = [
        ...result.warnings.map((warning) =>
          t('chapters.importModal.warning', { warning: warning }),
        ),
        ...errors.map((error) => t('chapters.importModal.error', { error: error })),
      ].join('\n');
      if (errors.length) {
        this.showReview(
          t('chapters.importModal.changesBlocked', {
            error: errors[0] ?? '',
            errorCount:
              errors.length > 1
                ? t('chapters.importModal.errorCount', { count: errors.length })
                : '',
          }),
          '',
          reportDetails,
        );
        return;
      }
      const updated = writeChapterHeadings(
        source,
        chapters,
        removeAll ? 'clear' : this.preferences.merge ? 'merge' : 'replace',
      );
      const plan = parseTranscript(updated);
      const text = plan.chapters
        .map((chapter) => `## ${chapter.timestamp} ${chapter.title}`)
        .join('\n');
      const legacyCount = Array.isArray(properties.chapters) ? properties.chapters.length : 0;
      const count = document.chapters.length || legacyCount;
      const label = removeAll
        ? count
          ? t('chapters.importModal.remove', { count: count })
          : t('chapters.importModal.removeChapterDefinitions')
        : t('chapters.importModal.applyChapters');
      const summary = removeAll
        ? t('chapters.importModal.transcriptTextAndOrdinaryHeadingsWillBe', { label: label })
        : t('chapters.importModal.readyChaptersWarningsReviewBeforeApplying', {
            chapters: plan.chapters.length,
            warnings: result.warnings.length,
          });
      const details = t('chapters.importModal.sourceSegmentsNearestTolerance', {
        reportDetails: reportDetails,
        segments: document.segments.length,
        tolerance: this.preferences.nearest
          ? t('chapters.importModal.s', { seconds: this.preferences.toleranceMs / 1000 })
          : t('chapters.importModal.off'),
      });
      delete properties.chapters;
      delete properties['chapter-labels'];
      properties['transcript-format-version'] = 1;
      if (Object.hasOwn(properties, 'format-version')) properties['format-version'] = 1;
      const output = patchFrontmatter(updated, updated, stringifyYaml(properties));
      this.pending = { source, output, path, label, removeAll };
      this.showReview(summary, text, details);
    } catch (error) {
      this.diagnostics?.report(error, 'source', 'TS-MD-001');
      if (revision === this.revision) {
        this.pending = null;
        this.showReview(
          t('chapters.importModal.changesBlocked2', { error: t('diagnostics.operationFailed') }),
          '',
          t('diagnostics.operationFailed'),
        );
      }
    }
  }
  override onClose(): void {
    this.disposeWindowControls?.();
    this.disposeWindowControls = null;
    this.revision++;
    this.pending = null;
    this.form = null;
    this.inputField = null;
    this.review = null;
    this.footer = null;
    this.details = null;
    this.reportArea = null;
    this.contentEl.empty();
  }
}
