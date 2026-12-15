import { expect, it, vi } from 'vitest';
import type { App, EditorTransaction, TFile, WorkspaceLeaf } from 'obsidian';
vi.mock('obsidian', () => ({ MarkdownView: class {} }));
import { MarkdownView } from 'obsidian';
import { writeSource } from '../src/source-write';

function setup(open = false) {
  const file = { path: 'note.md' } as TFile;
  let disk = 'first\nold text\nlast';
  let buffer = disk;
  const transaction = vi.fn((tx: EditorTransaction) => {
    const change = tx.changes?.[0];
    if (!change?.to) throw new Error('Expected bounded change');
    const offset = (pos: { line: number; ch: number }): number =>
      buffer
        .split('\n')
        .slice(0, pos.line)
        .reduce((sum, line) => sum + line.length + 1, 0) + pos.ch;
    buffer = buffer.slice(0, offset(change.from)) + change.text + buffer.slice(offset(change.to));
  });
  const view = Object.assign(new MarkdownView({} as WorkspaceLeaf), {
    file,
    editor: {
      getValue: () => buffer,
      transaction,
      offsetToPos: (offset: number) => {
        const lines = buffer.slice(0, offset).split('\n');
        return { line: lines.length - 1, ch: lines.at(-1)?.length ?? 0 };
      },
    },
    save: vi.fn(async () => {
      disk = buffer;
    }),
  });
  const leaves = open ? [{ view }] : [];
  const process = vi.fn(async (_file: TFile, update: (source: string) => string) => {
    disk = update(disk);
    return disk;
  });
  const read = vi.fn(async () => disk);
  const app = {
    workspace: { getLeavesOfType: () => leaves },
    vault: { read, process },
  } as unknown as App;
  const before = disk;
  const transform = (current: string): string => {
    if (current !== before) throw new Error('Source changed');
    return current.replace('old text', 'corrected');
  };
  return {
    app,
    file,
    view,
    leaves,
    process,
    read,
    transaction,
    before,
    transform,
    disk: () => disk,
    setDisk: (text: string) => {
      disk = text;
    },
    setBuffer: (text: string) => {
      buffer = text;
    },
  };
}
it('uses one minimal native editor transaction with undo and persists through the public save API', async () => {
  const host = setup(true);
  await writeSource(host.app, host.file, host.transform, { nativeUndo: true });
  expect(host.transaction).toHaveBeenCalledWith({
    changes: [{ from: { line: 1, ch: 0 }, to: { line: 1, ch: 8 }, text: 'corrected' }],
  });
  expect(vi.spyOn(host.view, 'save')).toHaveBeenCalledOnce();
  expect(host.process).not.toHaveBeenCalled();
  expect(host.disk()).toBe('first\ncorrected\nlast');
});
it('uses a guarded vault process when no native editor is open', async () => {
  const host = setup();
  await writeSource(host.app, host.file, host.transform, { nativeUndo: true });
  expect(host.process).toHaveBeenCalledOnce();
  expect(host.disk()).toBe('first\ncorrected\nlast');
});
it('rejects dirty buffers in any matching pane', async () => {
  const host = setup(true);
  host.setBuffer('unsaved user text');
  await expect(
    writeSource(host.app, host.file, host.transform, { nativeUndo: true }),
  ).rejects.toThrow('unsaved');
  expect(host.transaction).not.toHaveBeenCalled();
  expect(host.process).not.toHaveBeenCalled();
  expect(host.disk()).toBe(host.before);
});
it('rechecks revision and session inside the atomic vault callback', async () => {
  const host = setup();
  host.process.mockImplementationOnce(async (_file, update) => {
    host.setDisk('external edit');
    return update(host.disk());
  });
  await expect(
    writeSource(host.app, host.file, host.transform, { nativeUndo: true }),
  ).rejects.toThrow('Source changed');
  expect(host.disk()).toBe('external edit');
  await expect(
    writeSource(host.app, host.file, () => {
      throw new Error('View closed');
    }),
  ).rejects.toThrow('View closed');
});
it('does not create an undo transaction for unchanged text', async () => {
  const host = setup(true);
  await writeSource(host.app, host.file, (value) => value, { nativeUndo: true });
  expect(host.transaction).not.toHaveBeenCalled();
  expect(vi.spyOn(host.view, 'save')).not.toHaveBeenCalled();
});
