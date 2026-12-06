import { mkdtemp, mkdir, lstat, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it } from 'vitest';

it('links idempotently, unlinks safely and refuses directory conflicts', async () => {
  // Tooling is native ESM; its public boundary is exercised without mocking filesystem calls.
  const { linkVault } = await import('../scripts/vault-link.mjs');
  const root = await mkdtemp(join(tmpdir(), 'transcript-link-'));
  try {
    const project = join(root, 'project');
    const vault = join(root, 'vault');
    await mkdir(project);
    await mkdir(vault);
    const target = join(vault, '.obsidian/plugins/transcript-studio');
    await linkVault(project, vault);
    await linkVault(project, vault);
    expect((await lstat(target)).isSymbolicLink()).toBe(true);
    await linkVault(project, vault, true);
    await linkVault(project, vault, true);
    await mkdir(target);
    await expect(linkVault(project, vault)).rejects.toThrow('Conflict');
    await expect(linkVault(project, vault, true)).rejects.toThrow('Conflict');
    expect((await lstat(target)).isDirectory()).toBe(true);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
