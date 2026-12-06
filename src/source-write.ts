import { t } from './i18n';
import { MarkdownView } from 'obsidian';
import type { App, TFile } from 'obsidian';

export function editorsMatch(app: App, file: TFile, source: string): boolean {
  return app.workspace
    .getLeavesOfType('markdown')
    .every(
      (leaf) =>
        !(leaf.view instanceof MarkdownView) ||
        leaf.view.file !== file ||
        leaf.view.editor.getValue() === source,
    );
}

/** Central host boundary; the caller's transform checks its revision and session. */
export async function writeSource(
  app: App,
  file: TFile,
  transform: (current: string) => string,
  options: { nativeUndo?: boolean } = {},
): Promise<string> {
  const guarded = (current: string): string => {
    if (!editorsMatch(app, file, current))
      throw new Error(t('sourceWrite.editorHasUnsavedChangesSaveItBefore'));
    return transform(current);
  };
  if (options.nativeUndo) {
    const current = await app.vault.read(file);
    const output = guarded(current);
    const view = app.workspace
      .getLeavesOfType('markdown')
      .find((leaf) => leaf.view instanceof MarkdownView && leaf.view.file === file)?.view;
    if (view instanceof MarkdownView) {
      if (output !== current) {
        let start = 0;
        while (start < current.length && start < output.length && current[start] === output[start])
          start++;
        let end = current.length;
        let outputEnd = output.length;
        while (end > start && outputEnd > start && current[end - 1] === output[outputEnd - 1]) {
          end--;
          outputEnd--;
        }
        view.editor.transaction({
          changes: [
            {
              from: view.editor.offsetToPos(start),
              to: view.editor.offsetToPos(end),
              text: output.slice(start, outputEnd),
            },
          ],
        });
        await view.save();
      }
      return output;
    }
  }
  return app.vault.process(file, guarded);
}
