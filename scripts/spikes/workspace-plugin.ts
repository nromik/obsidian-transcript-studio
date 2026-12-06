import { ItemView, MarkdownView, Notice, Plugin } from 'obsidian';
import type { WorkspaceLeaf } from 'obsidian';

const VIEW = 'transcript-workspace-spike';

/** Disposable host probe, deliberately excluded from the production entry point. */
class ProbeView extends ItemView {
  override getViewType(): string {
    return VIEW;
  }
  override getDisplayText(): string {
    return 'Workspace spike';
  }
}

function assert(condition: boolean, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

export default class WorkspaceSpike extends Plugin {
  private running = false;

  override onload(): void {
    this.registerView(VIEW, (leaf) => new ProbeView(leaf));
    this.addCommand({
      id: 'run',
      name: 'Run same-leaf host probe (creates test files)',
      callback: () => {
        void this.run().catch((error: unknown) => new Notice(String(error), 0));
      },
    });
  }

  override onunload(): void {
    this.app.workspace.detachLeavesOfType(VIEW);
  }

  async run(): Promise<void> {
    assert(!this.running, 'Probe already running.');
    this.running = true;
    const report: string[] = ['# Same-leaf host probe', '', new Date().toISOString(), ''];
    const previous = this.app.workspace.getMostRecentLeaf();
    let leaf: WorkspaceLeaf | null = null;
    const count = (): number => {
      let total = 0;
      this.app.workspace.iterateAllLeaves(() => total++);
      return total;
    };
    try {
      const fixture = await this.app.vault.create(
        `workspace-spike-${Date.now()}.md`,
        '---\ntranscript-studio: false\n---\n\n[00:00:01.000-00:00:02.000]\nOriginal text.\n',
      );
      leaf = this.app.workspace.getLeaf('tab');
      await leaf.openFile(fixture);
      const expectedCount = count();
      for (const [label, state] of [
        ['Source', { mode: 'source', source: true }],
        ['Live Preview', { mode: 'source', source: false }],
        ['Reading', { mode: 'preview' }],
      ] as const) {
        await leaf.setViewState({ type: 'markdown', state: { file: fixture.path, ...state } });
        await leaf.loadIfDeferred();
        assert(leaf.view instanceof MarkdownView, `${label}: MarkdownView not loaded.`);
        const native = leaf.getViewState();
        // Exercise the proposed save barrier with text not yet saved by this probe.
        if (state.mode === 'source') {
          leaf.view.editor.replaceRange(`\n${label} dirty buffer sentinel.\n`, {
            line: leaf.view.editor.lastLine(),
            ch: leaf.view.editor.getLine(leaf.view.editor.lastLine()).length,
          });
          await leaf.view.save();
        }
        const source = await this.app.vault.read(fixture);
        const editor = leaf.view.editor.getValue();
        assert(source === editor, `${label}: save barrier did not persist editor contents.`);
        await leaf.setViewState({ type: VIEW, state: { file: fixture.path } });
        assert(leaf.view.getViewType() === VIEW, `${label}: probe view not loaded.`);
        assert(count() === expectedCount, `${label}: switching added or removed a leaf.`);
        await leaf.setViewState(native);
        await leaf.loadIfDeferred();
        assert(leaf.view instanceof MarkdownView, `${label}: return failed.`);
        assert(leaf.view.getMode() === state.mode, `${label}: native mode changed.`);
        assert(leaf.view.editor.getValue() === source, `${label}: buffer changed on return.`);
        assert((await this.app.vault.read(fixture)) === source, `${label}: source changed.`);
        assert(count() === expectedCount, `${label}: return changed leaf count.`);
        report.push(`- PASS: ${label}: same leaf, saved text and native mode retained.`);
      }
      report.push(
        '',
        'Not tested: production Studio, undo/history, inline drafts, media, mobile, resource leaks.',
      );
    } catch (error) {
      report.push(`- FAIL: ${String(error)}`);
      throw error;
    } finally {
      // Leave fixtures and any failed buffer available for inspection; never delete source.
      try {
        const path = `workspace-spike-report-${Date.now()}.md`;
        await this.app.vault.create(path, report.join('\n') + '\n');
        new Notice(`Workspace spike report: ${path}`, 0);
        if (previous) await this.app.workspace.revealLeaf(previous);
      } finally {
        this.running = false;
      }
    }
  }
}
