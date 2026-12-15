import { readFileSync } from 'node:fs';
const read = (path) => JSON.parse(readFileSync(path, 'utf8'));
const manifest = read('manifest.json');
const pkg = read('package.json');
const lock = read('package-lock.json');
const versions = read('versions.json');
const tag = process.argv[2];
if (
  manifest.version !== pkg.version ||
  lock.version !== pkg.version ||
  lock.packages?.['']?.version !== pkg.version ||
  versions[manifest.version] !== manifest.minAppVersion ||
  (tag && tag !== manifest.version)
) {
  throw new Error(
    'Release tag, package, lockfile, manifest and versions.json must agree.\n' +
      `Tag: ${JSON.stringify(tag) ?? '(not provided)'}\n` +
      `package.json version: ${JSON.stringify(pkg.version)}\n` +
      `package-lock.json version: ${JSON.stringify(lock.version)}\n` +
      `package-lock.json root package version: ${JSON.stringify(lock.packages?.['']?.version)}\n` +
      `manifest.json version: ${JSON.stringify(manifest.version)}\n` +
      `manifest.json minAppVersion: ${JSON.stringify(manifest.minAppVersion)}\n` +
      `versions.json[${JSON.stringify(manifest.version)}]: ${JSON.stringify(versions[manifest.version]) ?? '(missing)'}\n` +
      'Update release metadata before tagging; the tag must match the version exactly (no v prefix).',
  );
}
