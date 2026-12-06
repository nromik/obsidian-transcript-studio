import { readFileSync } from 'node:fs';
const read = (path) => JSON.parse(readFileSync(path, 'utf8'));
const manifest = read('manifest.json');
const pkg = read('package.json');
const versions = read('versions.json');
const tag = process.argv[2];
if (
  manifest.version !== pkg.version ||
  versions[manifest.version] !== manifest.minAppVersion ||
  (tag && tag !== manifest.version)
) {
  throw new Error('Release tag, package, manifest and versions.json must agree.');
}
