import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { expect, it } from 'vitest';

it('copies only plugin artifacts, refreshes successful builds and keeps the copy on compilation errors', () => {
  const config = resolve('esbuild.config.mjs');
  const cwd = mkdtempSync(join(tmpdir(), 'transcript-build-'));
  const artifacts = ['main.js', 'manifest.json', 'styles.css'];
  try {
    mkdirSync(join(cwd, 'src'));
    for (const name of ['.env', 'data.json', 'README.md'])
      writeFileSync(join(cwd, name), 'not a plugin artifact');
    let previousBundle: Buffer | undefined;
    for (const revision of [1, 2]) {
      writeFileSync(join(cwd, 'src/main.ts'), `console.log('revision ${revision}');`);
      writeFileSync(join(cwd, 'manifest.json'), JSON.stringify({ version: `0.0.${revision}` }));
      writeFileSync(join(cwd, 'styles.css'), `/* revision ${revision} */`);
      const result = spawnSync(process.execPath, [config, 'production'], { cwd });
      expect(result.status, result.stderr.toString()).toBe(0);
      expect(readdirSync(join(cwd, 'dist')).sort()).toEqual(artifacts);
      for (const name of artifacts)
        expect(readFileSync(join(cwd, 'dist', name))).toEqual(readFileSync(join(cwd, name)));
      const bundle = readFileSync(join(cwd, 'main.js'));
      if (previousBundle) expect(bundle).not.toEqual(previousBundle);
      previousBundle = bundle;
    }
    const snapshot = artifacts.map((name) => readFileSync(join(cwd, 'dist', name)));
    writeFileSync(join(cwd, 'src/main.ts'), 'export const broken = ;');
    writeFileSync(join(cwd, 'styles.css'), '/* unbuilt edit */');
    const failure = spawnSync(process.execPath, [config, 'production'], { cwd });
    expect(failure.status).not.toBe(0);
    expect(artifacts.map((name) => readFileSync(join(cwd, 'dist', name)))).toEqual(snapshot);
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
});
