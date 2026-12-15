import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, beforeEach, expect, test } from 'vitest';

const script = resolve('scripts/bump-version.mjs');
const check = resolve('scripts/check-release.mjs');
let cwd: string;
const fixtures = {
  'package.json': { version: '0.1.2', scripts: { test: 'vitest' } },
  'package-lock.json': { version: '0.1.2', packages: { '': { version: '0.1.2' } } },
  'manifest.json': { version: '0.1.2', minAppVersion: '1.8.0', id: 'test' },
  'versions.json': { '0.1.0': '1.7.0', '0.1.2': '1.8.0' },
};
beforeEach(() => {
  cwd = mkdtempSync(join(tmpdir(), 'transcript-version-'));
  for (const [path, value] of Object.entries(fixtures)) {
    writeFileSync(join(cwd, path), JSON.stringify(value));
  }
});
afterEach(() => rmSync(cwd, { recursive: true, force: true }));

test('updates all metadata, preserves history and passes the release gate', () => {
  execFileSync(process.execPath, [script, '0.2.0'], { cwd });
  execFileSync(process.execPath, [check, '0.2.0'], { cwd });
  for (const [path, fixture] of Object.entries(fixtures)) {
    const actual: unknown = JSON.parse(readFileSync(join(cwd, path), 'utf8'));
    const expected =
      path === 'versions.json'
        ? { ...fixture, '0.2.0': '1.8.0' }
        : path === 'package-lock.json'
          ? { version: '0.2.0', packages: { '': { version: '0.2.0' } } }
          : { ...fixture, version: '0.2.0' };
    expect(actual).toEqual(expected);
  }
});

test.each(['v0.1.3', '01.1.3', '0.1.3-beta', '0.1.2', '0.1.1', ''])(
  'rejects invalid or non-increasing version %s without writing',
  (version) => {
    const result = spawnSync(process.execPath, [script, version], { cwd });
    expect(result.status).not.toBe(0);
    for (const [path, value] of Object.entries(fixtures)) {
      expect(readFileSync(join(cwd, path), 'utf8')).toBe(JSON.stringify(value));
    }
  },
);

test('validates consistent metadata without requiring a release tag', () => {
  execFileSync(process.execPath, [check], { cwd });
});

test.each([
  { path: 'package.json', value: { ...fixtures['package.json'], version: '0.2.1' } },
  { path: 'manifest.json', value: { ...fixtures['manifest.json'], version: '0.2.1' } },
  { path: 'package-lock.json', value: { ...fixtures['package-lock.json'], version: '0.2.1' } },
  {
    path: 'package-lock.json',
    value: { version: '0.1.2', packages: { '': { version: '0.2.1' } } },
  },
  { path: 'versions.json', value: { '0.1.2': '1.9.0' } },
])('rejects inconsistent release metadata in $path: $value', ({ path, value }) => {
  writeFileSync(join(cwd, path), JSON.stringify(value));
  const result = spawnSync(process.execPath, [check], { cwd, encoding: 'utf8' });
  expect(result.status).not.toBe(0);
  expect(result.stderr).toContain('must agree');
  expect(readFileSync(join(cwd, path), 'utf8')).toBe(JSON.stringify(value));
});

test('rejects a requested target even when all metadata agrees on another version', () => {
  const result = spawnSync(process.execPath, [check, '0.2.1'], { cwd, encoding: 'utf8' });
  expect(result.status).not.toBe(0);
  expect(result.stderr).toContain('Tag: "0.2.1"');
});
