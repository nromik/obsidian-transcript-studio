import { mkdtemp, mkdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = fileURLToPath(new URL('../../', import.meta.url));
const temporary = await mkdtemp(join(tmpdir(), 'transcript-workspace-spike-'));
const vault = join(temporary, 'Transcript Studio Spike');
const plugin = join(vault, '.obsidian/plugins/transcript-workspace-spike');
await mkdir(plugin, { recursive: true });
await writeFile(
  join(plugin, 'manifest.json'),
  JSON.stringify({
    id: 'transcript-workspace-spike',
    name: 'Transcript Workspace Spike',
    version: '0.0.1',
    minAppVersion: '1.8.0',
    description: 'Disposable same-leaf lifecycle probe; not a production plugin.',
    author: 'Transcript Studio contributors',
    isDesktopOnly: false,
  }),
);
await build({
  entryPoints: [join(root, 'scripts/spikes/workspace-plugin.ts')],
  bundle: true,
  format: 'cjs',
  platform: 'browser',
  target: 'es2022',
  outfile: join(plugin, 'main.js'),
  external: ['obsidian'],
});
console.log(`Disposable vault prepared: ${vault}`);
console.log(
  'Open this vault, enable the diagnostic community plugin and run its host probe command.',
);
