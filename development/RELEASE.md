# Development and releases

Node 22, npm. `npm ci` then `npm run format`, `npm run check`. The committed package-lock.json and workflow `npm ci` provide reproducible CI. Copy main.js,
manifest.json, styles.css to `<vault>/.obsidian/plugins/transcript-studio/`; enable plugin; run Transcript Studio: Check installation. `npm run dev` watches
build output; manually copy/reload in test vault, no automatic changes to real vault. Test in separate vault. Update version in package.json, manifest.json and
versions.json, CHANGELOG; ensure tag exactly `0.1.0` format (no v). `node scripts/check-release.mjs 0.1.0`. GitHub Actions runs checks and publishes assets on
tag. Review repo visibility, owner/license and permissions first; use BRAT for prerelease testing via repo URL. Users enable update settings in BRAT. Community
catalog submission later, verify current policies. Do not commit generated main.js/node_modules. Add `/_exports/` to actual vault .gitignore only if user wants
it; does not exclude already tracked files or Obsidian Sync. Plugin repo ignore does not change vault. Never commit personal data.json or secrets; shared
settings and local identities kept distinct (configure vault sync exclusions). Funding optional later.

During release preparation, move verified `Unreleased` entries in `CHANGELOG.md` into the corresponding version section and use them to prepare GitHub release
notes.

The stable `release.yml` checks metadata from the tagged commit, not the latest branch contents. A mismatch prints the tag and metadata values; fix the metadata
before creating the release tag. Rerunning an existing tag still checks the same commit.

For a development build, manually run `release-dev.yml` and set **Branch to build**. It derives a unique `<base>-dev.<run>.<attempt>` version from that branch's
manifest and updates only the CI copy of `manifest.json`. It publishes a prerelease without changing source files in the branch.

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
