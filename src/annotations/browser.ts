import { Setting } from 'obsidian';
import type { App } from 'obsidian';
import { MovableModal } from '../views/modal-layout';
import type { Annotation, AnnotationKind } from './reader';
import { annotationEntries } from './query';
import { t } from '../i18n';

export class AnnotationBrowser extends MovableModal {
  private query = '';
  private kind: AnnotationKind | undefined;
  private list: HTMLElement | null = null;
  constructor(
    app: App,
    private source: string,
    private readonly actions: {
      readonly jump: (note: Annotation) => void;
      readonly play: (timeMs: number) => void;
      readonly playable?: boolean;
      readonly edit: (note: Annotation) => void;
      readonly time: (timeMs: number) => string;
      readonly closed: () => void;
    },
  ) {
    super(app);
  }
  override onOpen(): void {
    this.setTitle(t('annotations.browse'));
    super.onOpen();
    new Setting(this.contentEl).setName(t('annotations.search')).addSearch((search) =>
      search.setPlaceholder(t('annotations.search')).onChange((value) => {
        this.query = value;
        this.renderList();
      }),
    );
    new Setting(this.contentEl).setName(t('annotations.format')).addDropdown((dropdown) =>
      dropdown
        .addOptions({
          all: t('annotations.all'),
          obsidian: t('annotations.obsidian'),
          html: t('annotations.html'),
          footnote: t('annotations.footnotes'),
          callout: t('annotations.callouts'),
        })
        .setValue('all')
        .onChange((value) => {
          this.kind =
            value === 'obsidian' || value === 'html' || value === 'footnote' || value === 'callout'
              ? value
              : undefined;
          this.renderList();
        }),
    );
    this.list = this.contentEl.createDiv();
    this.renderList();
  }
  updateSource(source: string): void {
    this.source = source;
    if (this.list) this.renderList();
  }
  private renderList(): void {
    const list = this.list;
    if (!list) return;
    list.empty();
    const entries = annotationEntries(this.source, this.query, this.kind);
    if (!entries.length) list.createEl('p', { text: t('annotations.noResults') });
    for (const entry of entries) {
      const article = list.createEl('article', { cls: 'ts-annotation' });
      const metadata = article.createDiv({ cls: 'ts-annotation-browser-meta' });
      if (entry.startMs !== null) {
        const time = entry.startMs;
        if (this.actions.playable === false)
          metadata.createEl('span', { text: this.actions.time(time) });
        else {
          const play = metadata.createEl('button', {
            text: this.actions.time(time),
            attr: {
              type: 'button',
              'aria-label': t('annotations.playAt', { time: this.actions.time(time) }),
            },
          });
          play.onclick = () => this.actions.play(time);
        }
      }
      if (entry.speaker) metadata.createEl('span', { text: entry.speaker });
      article.createEl('p', { text: entry.annotation.text, cls: 'ts-annotation-browser-body' });
      if (entry.annotation.anchor && !entry.annotation.anchorTarget)
        article.createEl('p', { text: t('annotations.orphaned'), attr: { role: 'status' } });
      if (entry.excerpt)
        article.createEl('p', { text: entry.excerpt, cls: 'ts-annotation-browser-excerpt' });
      const actions = article.createDiv({ cls: 'ts-annotation-browser-actions' });
      const jump = actions.createEl('button', {
        text: t('annotations.jump'),
        attr: { type: 'button' },
      });
      jump.onclick = () => {
        this.close();
        this.actions.jump(entry.annotation);
      };
      const edit = actions.createEl('button', {
        text: t('annotations.edit'),
        attr: { type: 'button' },
      });
      edit.onclick = () => {
        this.close();
        this.actions.edit(entry.annotation);
      };
    }
  }
  override onClose(): void {
    this.list = null;
    super.onClose();
    this.actions.closed();
  }
}
