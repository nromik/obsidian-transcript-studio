import type { Diagnostics } from '../diagnostics/diagnostics';
import { t } from '../i18n';
import { enableModalMovement, enableExportSplit } from '../views/modal-layout';
import { Modal, Notice, parseYaml, Setting } from 'obsidian';
import type { App, TFile, ButtonComponent, TextComponent } from 'obsidian';
import { parseTranscript } from '../transcript/parser';
import { DEFAULT_EXPORT, exportPath, exportTranscript } from './engine';
import type { ExportFormat, ExportOptions, ExportResult } from './engine';

let nextPathStatusId = 0;

export class ExportModal extends Modal {
  private options: ExportOptions = { ...DEFAULT_EXPORT };
  private source = '';
  private metadata: Record<string, unknown> = {};
  private result: ExportResult | null = null;
  private directory = '_exports';
  private name: string;
  private closed = false;
  private saving = false;
  private createButton: ButtonComponent | null = null;
  private pathStatus: HTMLElement | null = null;
  private pathControls: TextComponent[] = [];
  private disposeMovement: (() => void) | null = null;
  private disposeSplit: (() => void) | null = null;
  constructor(
    app: App,
    private readonly file: TFile,
    private readonly diagnostics?: Diagnostics,
  ) {
    super(app);
    this.name = `${file.basename}-export`;
  }
  override onOpen(): void {
    this.closed = false;
    this.modalEl.addClass('transcript-studio', 'transcript-studio-export-modal');
    this.titleEl.setText(t('command.export'));
    this.disposeMovement = enableModalMovement(this.modalEl, this.titleEl);
    void this.load().catch((error: unknown) => this.diagnostics?.report(error, 'view'));
  }
  private async load(): Promise<void> {
    this.source = await this.app.vault.read(this.file);
    if (this.closed) return;
    const doc = parseTranscript(this.source);
    if (doc.frontmatter) {
      const value: unknown = parseYaml(
        this.source.slice(doc.frontmatter.start, doc.frontmatter.end),
      );
      if (value && typeof value === 'object' && !Array.isArray(value))
        this.metadata = Object.fromEntries(Object.entries(value));
    }
    if (typeof this.metadata.video === 'string') this.options.mediaUrl = this.metadata.video;
    this.contentEl.addClass('transcript-studio-export-layout');
    const root = this.contentEl.createDiv({ cls: 'transcript-studio-export-settings' });
    root.createEl('h3', { text: t('export.exportModal.exportSettings') });
    const divider = this.contentEl.createDiv({ cls: 'transcript-studio-export-divider' });
    const output = this.contentEl.createDiv({ cls: 'transcript-studio-export-output' });
    output.createEl('h3', { text: t('export.exportModal.livePreview') });
    this.disposeSplit = enableExportSplit(this.contentEl, divider);
    new Setting(root).setName(t('export.exportModal.format')).addDropdown((control) =>
      control
        .addOptions({
          md: t('export.exportModal.markdown'),
          txt: t('export.exportModal.text'),
          json: t('export.format.json'),
          youtube: t('export.exportModal.youTubeChapters'),
          media: t('export.exportModal.mediaExtendedLinks'),
        })
        .onChange((value) => {
          this.options.format = value as ExportFormat;
          update();
        }),
    );
    for (const [key, label] of [
      ['chapters', t('export.exportModal.chapters')],
      ['speakers', t('export.exportModal.speakers')],
      ['start', t('export.exportModal.startTime')],
      ['end', t('export.exportModal.endTime')],
      ['milliseconds', t('export.exportModal.milliseconds')],
      ['metadata', t('export.exportModal.metadata')],
      ['original', t('export.exportModal.originalMarkdownContent')],
      ['clip', t('export.exportModal.boundedMediaClip')],
    ] as const)
      new Setting(root).setName(label).addToggle((control) =>
        control.setValue(this.options[key]).onChange((value) => {
          this.options[key] = value;
          update();
        }),
      );
    new Setting(root).setName(t('export.exportModal.mediaURL')).addText((control) =>
      control.setValue(this.options.mediaUrl).onChange((value) => {
        this.options.mediaUrl = value;
        update();
      }),
    );
    new Setting(root)
      .setName(t('export.exportModal.selectedChapterStartsMillisecondsBlankAll'))
      .addText((control) =>
        control.onChange((value) => {
          this.options.selectedChapters = value.trim()
            ? value.split(',').map((item) => Number(item.trim()))
            : null;
          update();
        }),
      );
    new Setting(root).setName(t('export.exportModal.exportDirectory')).addText((control) => {
      this.pathControls.push(control);
      control.setValue(this.directory).onChange((value) => {
        this.directory = value;
        this.showPathError('');
      });
    });
    new Setting(root)
      .setName(t('export.exportModal.filenameWithoutExtension'))
      .addText((control) => {
        this.pathControls.push(control);
        control.setValue(this.name).onChange((value) => {
          this.name = value;
          this.showPathError('');
        });
      });
    const pathStatusId = `ts-export-path-status-${++nextPathStatusId}`;
    this.pathStatus = root.createEl('p', {
      cls: 'transcript-studio-export-path-error',
      attr: { role: 'status', id: pathStatusId },
    });
    for (const control of this.pathControls)
      control.inputEl.setAttribute('aria-describedby', pathStatusId);
    root.createEl('p', {
      text: t('export.exportModal.exportsUseTheSavedSnapshotLoadedWhen'),
    });
    const status = output.createEl('p', { attr: { role: 'status' } });
    const preview = output.createEl('textarea', {
      cls: 'transcript-studio-export-preview',
      attr: { 'aria-label': t('export.exportModal.exportPreview'), rows: '14', readonly: '' },
    });
    const copyStatus = output.createEl('p', { attr: { role: 'status' } });
    const update = (): void => {
      copyStatus.setText('');
      this.showPathError('');
      try {
        this.result = exportTranscript(this.source, this.options, this.metadata);
        preview.value = this.result.text;
        status.setText(this.result.diagnostics.join('\n'));
      } catch (error) {
        this.result = null;
        preview.value = '';
        this.diagnostics?.report(error, 'view', 'TS-MD-001');
        status.setText(t('diagnostics.invalidMarkdown'));
      }
    };
    new Setting(output)
      .addButton((button) => {
        let copying = false;
        button.setButtonText(t('export.exportModal.copy')).onClick(async () => {
          const text = this.result?.text;
          if (text === undefined || this.closed || copying) return;
          copying = true;
          button.setDisabled(true);
          copyStatus.setText('');
          try {
            await navigator.clipboard.writeText(text);
            if (!this.closed && this.result?.text === text)
              copyStatus.setText(t('export.exportModal.copied'));
          } catch (error) {
            if (!this.closed) copyStatus.setText(t('export.exportModal.copyFailed'));
            this.diagnostics?.report(error, 'view');
          } finally {
            copying = false;
            if (!this.closed) button.setDisabled(false);
          }
        });
      })
      .addButton((button) => {
        this.createButton = button;
        button.setButtonText(t('export.exportModal.createExportFile')).onClick(() => this.save());
      });
    update();
  }
  private showPathError(message: string): void {
    this.pathStatus?.setText(message);
    for (const control of this.pathControls)
      control.inputEl.setAttribute('aria-invalid', String(message !== ''));
  }
  private setSaving(saving: boolean): void {
    this.saving = saving;
    if (this.closed) return;
    this.createButton
      ?.setDisabled(saving)
      .setButtonText(
        t(saving ? 'export.exportModal.creating' : 'export.exportModal.createExportFile'),
      );
    for (const control of this.pathControls) control.setDisabled(saving);
  }
  private async save(): Promise<void> {
    if (!this.result || this.closed || this.saving) return;
    const result = this.result;
    const directory = this.directory;
    let path: string;
    try {
      path = exportPath(directory, this.name, result.extension);
    } catch (error) {
      this.showPathError(
        error instanceof Error ? error.message : t('export.exportModal.createFailed'),
      );
      return;
    }
    this.showPathError('');
    this.setSaving(true);
    try {
      if (path === this.file.path || this.app.vault.getAbstractFileByPath(path)) {
        this.showPathError(t('export.exportModal.destinationAlreadyExistsChooseAnotherFilename'));
        return;
      }
      const parts = directory.split('/');
      for (let i = 1; i <= parts.length; i++) {
        if (this.closed) return;
        const folder = parts.slice(0, i).join('/');
        if (!this.app.vault.getAbstractFileByPath(folder))
          await this.app.vault.createFolder(folder);
      }
      if (this.closed) return;
      await this.app.vault.create(path, result.text);
      if (!this.closed) new Notice(t('export.exportModal.exportCreated', { path }));
    } catch (error) {
      if (!this.closed) this.showPathError(t('export.exportModal.createFailed'));
      this.diagnostics?.report(error, 'view');
    } finally {
      this.setSaving(false);
    }
  }
  override onClose(): void {
    this.closed = true;
    this.disposeSplit?.();
    this.disposeSplit = null;
    this.disposeMovement?.();
    this.disposeMovement = null;
    this.contentEl.empty();
    this.createButton = null;
    this.pathStatus = null;
    this.pathControls = [];
  }
}
