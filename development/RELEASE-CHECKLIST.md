# Obsidian Plugin — Release Checklist

## 1. Pre-release review

Run the Codex skill:

```text
$obsidian-release-review
Perform a full pre-release audit.
```

- [ ] Resolve blocking review findings; document remaining warnings.
- [ ] Run `npm run version:check -- <target-version>` and verify `manifest.json`, `package.json`, both lockfile version entries, the `versions.json` mapping and
      the intended tag agree with the requested version.
- [ ] Confirm `minAppVersion` has not changed unintentionally.
- [ ] Update release notes.

## 2. Validate the build

- [ ] Run clean dependency installation (`npm ci`).
- [ ] Run project lint, type checks, tests and production build.
- [ ] Check Obsidian-specific lint rules, CSS compatibility and bundle security.
- [ ] Test installation, reload, playback, annotations and workspace layout in Obsidian.
- [ ] Verify desktop, mobile and popout windows where applicable.
- [ ] Confirm the release skill reports `READY`.

## 3. Publish

Commit and push the reviewed changes. If the release workflow is triggered by plain version tags, create and push the matching tag (example):

```bash
git status
git tag 0.2.3
git push origin 0.2.3
```

- [ ] Confirm GitHub Actions completed successfully.
- [ ] Verify release tag matches `manifest.json` exactly (no `v` prefix).
- [ ] Verify release assets: `main.js`, `manifest.json`, `styles.css` (if used).
- [ ] Verify artifact attestations for `main.js` and `styles.css`.
- [ ] Install or update from the published release and perform a smoke test.
- [ ] Re-run Community Plugin review when applicable.

## Release gate

Do not publish with unresolved blocking findings or incomplete required checks. External review failures (rate limits, unavailable services) must be recorded
and retried, not treated as a pass.

## References

- [Obsidian plugin submission requirements](https://docs.obsidian.md/community-directory/submission-requirements-for-plugins)
- [Obsidian developer policies](https://docs.obsidian.md/community-directory/developer-policies)
- [Obsidian ESLint plugin](https://github.com/obsidianmd/eslint-plugin)
