import { build } from 'esbuild';
import { mkdir, copyFile } from 'node:fs/promises';
await mkdir('player-dist', { recursive: true });
await build({
  entryPoints: ['src/media/hosted-page.ts'],
  bundle: true,
  format: 'iife',
  platform: 'browser',
  target: 'es2020',
  minify: true,
  outfile: 'player-dist/player.js',
});
for (const name of ['index.html', 'player.css'])
  await copyFile(`player/${name}`, `player-dist/${name}`);
