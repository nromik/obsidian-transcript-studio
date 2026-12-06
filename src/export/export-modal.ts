import type { Diagnostics } from '../diagnostics/diagnostics';
import { t } from '../i18n';
import { enableModalMovement, enableExportSplit } from '../views/modal-layout';
import { Modal, Notice, parseYaml, Setting } from 'obsidian';
import type { App, TFile } from 'obsidian';
import { parseTranscript } from '../transcript/parser';
import { DEFAULT_EXPORT, exportPath, exportTranscript } from './engine';
import type { ExportFormat, ExportOptions, ExportResult } from './engine';

export class ExportModal extends Modal {
  private options: ExportOptions = { ...DEFAULT_EXPORT };
  private source = '';
  private metadata: Record<string, unknown> = {};
  private result: ExportResult | null = null;
  private directory = '_exports';
  private name: string;
  private closed = false;
  private saving = false;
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
    new Setting(root).setName(t('export.exportModal.exportDirectory')).addText((control) =>
      control.setValue(this.directory).onChange((value) => {
        this.directory = value;
      }),
    );
    new Setting(root).setName(t('export.exportModal.filenameWithoutExtension')).addText((control) =>
      control.setValue(this.name).onChange((value) => {
        this.name = value;
      }),
    );
    root.createEl('p', {
      text: t('export.exportModal.exportsUseTheSavedSnapshotLoadedWhen'),
    });
    const status = output.createEl('p', { attr: { role: 'status' } });
    const preview = output.createEl('textarea', {
      cls: 'transcript-studio-export-preview',
      attr: { 'aria-label': t('export.exportModal.exportPreview'), rows: '14', readonly: '' },
    });
    const update = (): void => {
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
      .addButton((button) =>
        button.setButtonText(t('export.exportModal.copy')).onClick(() => {
          if (this.result)
            void navigator.clipboard
              .writeText(this.result.text)
              .catch((error: unknown) => this.diagnostics?.report(error, 'view'));
        }),
      )
      .addButton((button) =>
        button.setButtonText(t('export.exportModal.createExportFile')).onClick(() => {
          void this.save().catch((error: unknown) => this.diagnostics?.report(error, 'view'));
        }),
      );
    update();
  }
  private async save(): Promise<void> {
    if (!this.result || this.closed || this.saving) return;
    this.saving = true;
    const result = this.result;
    try {
      const path = exportPath(this.directory, this.name, result.extension);
      if (path === this.file.path || this.app.vault.getAbstractFileByPath(path))
        throw new Error(t('export.exportModal.destinationAlreadyExistsChooseAnotherFilename'));
      const parts = this.directory.split('/');
      for (let i = 1; i <= parts.length; i++) {
        const folder = parts.slice(0, i).join('/');
        if (!this.app.vault.getAbstractFileByPath(folder))
          await this.app.vault.createFolder(folder);
      }
      if (this.closed) return;
      await this.app.vault.create(path, result.text);
      new Notice(t('export.exportModal.exportCreated', { path: path }));
    } finally {
      this.saving = false;
    }
  }
  override onClose(): void {
    this.closed = true;
    this.disposeSplit?.();
    this.disposeSplit = null;
    this.disposeMovement?.();
    this.disposeMovement = null;
    this.contentEl.empty();
  }
}
