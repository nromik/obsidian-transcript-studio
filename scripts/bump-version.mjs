import { readFileSync, writeFileSync } from 'node:fs';

const version = process.argv[2];
const versionPattern = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
if (process.argv.length !== 3 || !versionPattern.test(version ?? '')) {
  throw new Error('Usage: npm run version:bump -- <major.minor.patch> (no v prefix).');
}

const paths = ['package.json', 'package-lock.json', 'manifest.json', 'versions.json'];
const [pkg, lock, manifest, versions] = paths.map((path) => JSON.parse(readFileSync(path, 'utf8')));
const next = version.split('.').map(BigInt);
for (const current of [pkg.version, lock.version, lock.packages[''].version, manifest.version]) {
  if (!versionPattern.test(current)) throw new Error(`Invalid current version: ${current}`);
  const parts = current.split('.').map(BigInt);
  const difference = next.findIndex((part, index) => part !== parts[index]);
  if (difference === -1 || next[difference] < parts[difference]) {
    throw new Error(`New version must be greater than ${current}.`);
  }
}
if (Object.hasOwn(versions, version)) {
  throw new Error(`Version ${version} already exists in versions.json.`);
}

pkg.version = version;
lock.version = version;
lock.packages[''].version = version;
manifest.version = version;
versions[version] = manifest.minAppVersion;
const contents = [pkg, lock, manifest, versions].map(
  (value) => JSON.stringify(value, null, 2) + '\n',
);
paths.forEach((path, index) => writeFileSync(path, contents[index]));
console.log(`Updated release metadata to ${version}. Review CHANGELOG.md, then run npm run check.`);
