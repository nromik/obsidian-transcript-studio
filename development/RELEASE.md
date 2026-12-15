# Development and releases

Node 22, npm. `npm ci` then `npm run format`, `npm run check`. The committed package-lock.json and workflow `npm ci` provide reproducible CI. Copy main.js,
manifest.json, styles.css to `<vault>/.obsidian/plugins/transcript-studio/`; enable plugin; run Transcript Studio: Check installation. `npm run dev` watches
build output; manually copy/reload in test vault, no automatic changes to real vault. Test in separate vault. Use `npm run version:bump -- 0.1.3` before a
release, not before every push. The command updates package.json, package-lock.json, manifest.json and versions.json together, preserving version history and
using the current manifest minAppVersion. Choose a version greater than all current versions; use three numeric parts without a `v` prefix. It does not change
CHANGELOG, create commits or tags, push, or publish. Update CHANGELOG and run `npm run check`, then commit the release metadata. Create a matching tag on that
commit (for example `git tag 0.1.3`) and push the commit and tag when ready. `node scripts/check-release.mjs 0.1.3` checks that the tag matches the metadata.
GitHub Actions runs checks and publishes assets on tag. Review repo visibility, owner/license and permissions first; use BRAT for prerelease testing via repo
URL. Users enable update settings in BRAT. Community catalog submission later, verify current policies. Do not commit generated main.js/node_modules. Add
`/_exports/` to actual vault .gitignore only if user wants it; does not exclude already tracked files or Obsidian Sync. Plugin repo ignore does not change
vault. Never commit personal data.json or secrets; shared settings and local identities kept distinct (configure vault sync exclusions). Funding optional later.

During release preparation, move verified `Unreleased` entries in `CHANGELOG.md` into the corresponding version section and use them to prepare GitHub release
notes.

The stable `release.yml` checks metadata from the tagged commit, not the latest branch contents. A mismatch prints the tag and metadata values; fix the metadata
before creating the release tag. Rerunning an existing tag still checks the same commit.

Every `npm run check` starts with `npm run version:check`, which verifies package, both lockfile version entries, manifest and compatibility-map consistency.
Also run `npm run version:check -- 0.2.1` when validating that specific target; matching files must still agree with the requested release version.

For a development build, manually run `release-dev.yml` and set **Branch to build**. It derives a unique `<base>-dev.<run>.<attempt>` version from that branch's
manifest, validates/builds the consistent source version, then updates only the CI copy of `manifest.json`. It publishes a prerelease without changing source
files in the branch.

## Screenshot reminder

When preparing release notes, consider refreshing the README, Community Directory and documentation screenshots if the visible interface has changed. This is an
optional manual step, separate from release workflows.

- Run `npm run screenshots:readme -- --scenario meaning-of-life` for the transcript example in light and dark themes (1280 × 720 WebP). This explicitly selected
  scenario requires internet access, loads real YouTube video at 00:05 and hides the file sidebars.
- Run `npm run screenshots:community -- --scenario meaning-of-life` for the Community Directory profile (1200 × 800 WebP, maximum 5 MB).
- Use `npm run screenshots` to capture all available scenarios and both profiles; unsupported playback scenarios are reported as blocked.
- Inspect the generated `README.md` gallery in `_exports/screenshots/run-*/`. Review both themes, text, comments and controls before choosing images.
- Manually copy approved images into the appropriate `assets/screenshots/` directory and update README/documentation references in the release change.
  Generation does not overwrite published assets, commit images or publish them automatically.

See [Automated UI screenshots](SCREENSHOTS.md) for prerequisites, individual scenarios and known platform limitations.

## Feedback repository at build time

The default is `https://github.com/nromik/obsidian-transcript-studio`, matching the project's origin. Set a separate public feedback repository for
distributions of a private source repository:

```sh
FEEDBACK_REPOSITORY=https://github.com/your-org/public-feedback npm run build
```

Only a plain `https://github.com/<owner>/<repo>` address is accepted: credentials, queries, fragments, other hosts and additional paths are rejected. An
invalid/empty configuration disables GitHub delivery while keeping local copy/export available. The plugin does not probe repository visibility, existence, or
whether Issues are enabled; release maintainers must check those properties. No new runtime setting, provider framework or backend is introduced.

`src/support/report.ts` is the pure single report builder and URL planner. `transport.ts` performs the explicit action through small copy/export/open callbacks;
UI owns native host adapters and consent. This separation allows a future authorized API action without rebuilding the form or adding a provider registry now.
`diagnostics/stack.ts` is the shared early sanitization boundary.

## Publication gates

Public repository visibility, MVP release, BRAT installation and community catalog submission are separate decisions. Review support/security destinations and
privacy before visibility changes. Verify artifacts and actual installation before advertising distribution channels. No automatic push, tag or release.

## Asset provenance

Stable and development release workflows validate the plugin and attest the exact `main.js`, `manifest.json` and `styles.css` before publishing. Attestation
requires GitHub OIDC and attestation permissions, plus repository/account support for GitHub artifact attestations. A local build cannot verify that service.
After an authorized release, download its assets and run `gh attestation verify main.js --repo nromik/obsidian-transcript-studio` and the same command for
`manifest.json` and `styles.css`. Record successful verification separately from local workflow review. Do not skip a failed attestation step to publish.

The test runner uses Vitest 4. The Obsidian test boundary resolves a virtual module supplied by each test's mock, without bundling or executing Obsidian outside
the host. The scoped `eslint-plugin-n` override updates the version pinned by Microsoft's SDL lint plugin to remove its vulnerable minimatch dependency; keep it
until the upstream dependency pin is updated. Official Obsidian rules remain enabled.

## Public scanner dependency installation

`.npmrc` uses the public npm registry and committed lockfile tarballs must remain anonymously accessible. A local install through an authenticated mirror or a
warm cache is insufficient for community source review. Check lockfile registry hosts and reproduce `npm ci --registry=https://registry.npmjs.org/` in a clean
snapshot with empty cache and isolated user/global npm configs, without npm authentication tokens. Preserve locked versions and integrity hashes when replacing
verified mirror tarball URLs. An external scanner's dependency-install failure keeps its dependency-aware checks blocked until that scanner is rerun.
