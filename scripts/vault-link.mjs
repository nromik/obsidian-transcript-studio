import { lstat, realpath, mkdir, symlink, unlink } from 'node:fs/promises';
import { resolve, dirname, relative, isAbsolute } from 'node:path';
import { fileURLToPath } from 'node:url';

export async function linkVault(project, vault, remove = false) {
  if (!vault) throw new Error('Set OBSIDIAN_VAULT_PATH in .env.');
  const root = await realpath(project);
  const vaultRoot = await realpath(vault);
  const within = relative(vaultRoot, root);
  if (!within || (!within.startsWith('..') && !isAbsolute(within))) {
    throw new Error('Project must be outside the vault.');
  }
  const target = resolve(vaultRoot, '.obsidian/plugins/transcript-studio');
  const existing = await lstat(target).catch((error) => {
    if (error.code === 'ENOENT') return null;
    throw error;
  });
  if (existing) {
    if (!existing.isSymbolicLink() || (await realpath(target)) !== root) {
      throw new Error(`Conflict at ${target}: only this project's link may be changed.`);
    }
    if (remove) await unlink(target);
    return;
  }
  if (remove) return;
  await mkdir(dirname(target), { recursive: true });
  await symlink(root, target, process.platform === 'win32' ? 'junction' : 'dir');
}

export async function run(remove) {
  const root = fileURLToPath(new URL('../', import.meta.url));
  try {
    process.loadEnvFile(resolve(root, '.env'));
    await linkVault(root, process.env.OBSIDIAN_VAULT_PATH, remove);
    console.log(remove ? 'Vault disconnected.' : 'Vault connected. Enable the plugin in Obsidian.');
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
