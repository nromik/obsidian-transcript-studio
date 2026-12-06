import { Setting } from 'obsidian';
import type { App, ButtonComponent } from 'obsidian';
import { MovableModal } from '../views/modal-layout';
import type { Diagnostics } from '../diagnostics/diagnostics';
import { t } from '../i18n';
import { buildReport, feedbackRepository, reportEvents } from './report';
import type { ReportInput } from './report';
import { deliverReport } from './transport';

export class ReportModal extends MovableModal {
  private closed = false;
  constructor(
    app: App,
    private readonly diagnostics: Diagnostics,
    private readonly repository: string,
    private readonly kind: 'bug' | 'feature' = 'bug',
  ) {
    super(app);
  }

  override onOpen(): void {
    const title = t(this.kind === 'feature' ? 'support.feature' : 'support.report');
    this.setTitle(title);
    super.onOpen();
    this.closed = false;
    this.contentEl.addClass('ts-support');
    this.contentEl.createEl('p', { text: t('support.privacy') });
    const repository = feedbackRepository(this.repository);
    if (repository)
      this.contentEl.createEl('p', { text: t('support.destination', { repository }) });
    const input: ReportInput = {
      kind: this.kind,
      description: '',
      steps: '',
      expected: '',
      actual: '',
      environment: this.diagnostics.systemInformation(),
      events: this.diagnostics.snapshot(),
      includeEvents: false,
      includeStack: false,
    };
    const update = (): void => {
      preview.value = buildReport(input);
    };
    for (const [key, label] of [
      ['description', 'support.description'],
      ['steps', 'support.steps'],
      ['expected', 'support.expected'],
      ['actual', 'support.actual'],
    ] as const) {
      new Setting(this.contentEl).setName(t(label)).addTextArea((control) => {
        control.inputEl.rows = 3;
        control.inputEl.setAttribute('aria-label', t(label));
        control.onChange((value) => {
          input[key] = value;
          update();
        });
      });
    }
    for (const [key, label] of [
      ['includeEvents', 'support.includeEvents'],
      ['includeStack', 'support.includeStack'],
    ] as const) {
      new Setting(this.contentEl).setName(t(label)).addToggle((control) =>
        control.onChange((value) => {
          input[key] = value;
          update();
        }),
      );
    }
    this.contentEl.createEl('p', { text: t('support.stackPrivacy') });
    this.contentEl.createEl('h3', { text: t('support.preview') });
    const preview = this.contentEl.createEl('textarea', {
      attr: { readonly: '', rows: '14', 'aria-label': t('support.preview') },
    });
    const status = this.contentEl.createEl('p', { attr: { role: 'status' } });
    let github: ButtonComponent | null = null;
    let consent = false;
    let busy = false;
    new Setting(this.contentEl).setName(t('support.consent')).addToggle((control) =>
      control.onChange((value) => {
        consent = value;
        github?.setDisabled(!consent || busy || !repository);
      }),
    );
    const actions = new Setting(this.contentEl);
    const perform = async (action: 'copy' | 'export' | 'github'): Promise<void> => {
      if (busy || this.closed || (action === 'github' && !consent)) return;
      busy = true;
      actions.settingEl.querySelectorAll('button').forEach((button) => {
        button.disabled = true;
      });
      try {
        const result = await deliverReport(action, preview.value, title, this.repository, {
          copy: (text) => navigator.clipboard.writeText(text),
          export: async (text) => {
            await this.app.vault.create(`transcript-studio-report-${crypto.randomUUID()}.md`, text);
          },
          open: (url) => {
            if (this.closed) return;
            const win = this.modalEl.ownerDocument.defaultView;
            if (!win) throw new Error(t('support.deliveryFailed'));
            win.open(url, '_blank', 'noopener,noreferrer');
          },
        });
        if (!this.closed) status.setText(t(`support.${result}`));
      } catch {
        if (!this.closed) status.setText(t('support.deliveryFailed'));
      } finally {
        busy = false;
        if (!this.closed) {
          actions.settingEl.querySelectorAll('button').forEach((button) => {
            button.disabled = false;
          });
          github?.setDisabled(!consent || !repository);
        }
      }
    };
    actions.addButton((button) =>
      button.setButtonText(t('support.copy')).onClick(() => {
        void perform('copy');
      }),
    );
    actions.addButton((button) =>
      button.setButtonText(t('support.export')).onClick(() => {
        void perform('export');
      }),
    );
    actions.addButton((button) => {
      github = button;
      button
        .setButtonText(t('support.github'))
        .setDisabled(true)
        .onClick(() => {
          void perform('github');
        });
    });
    actions.addButton((button) =>
      button.setButtonText(t('chapters.importModal.cancel')).onClick(() => this.close()),
    );
    if (!repository) status.setText(t('support.invalidRepository'));
    update();
  }
  override onClose(): void {
    this.closed = true;
    this.contentEl.empty();
    super.onClose();
  }
}

export function diagnosticLogs(app: App, diagnostics: Diagnostics): MovableModal {
  const modal = new MovableModal(app);
  modal.setTitle(t('support.logs'));
  const text = JSON.stringify(reportEvents(diagnostics.snapshot(), false), null, 2);
  modal.contentEl.addClass('ts-support');
  modal.contentEl.createEl('textarea', {
    text,
    attr: { readonly: '', rows: '18', 'aria-label': t('support.logs') },
  });
  new Setting(modal.contentEl).addButton((button) =>
    button.setButtonText(t('support.close')).onClick(() => modal.close()),
  );
  return modal;
}
