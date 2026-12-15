---
name: obsidian-release-review
description:
  Audit Obsidian community plugins before releases or submissions, investigate community scanner findings, and verify release readiness. Use when preparing a
  release, reviewing a release candidate, or fixing Obsidian review failures.
---

# Obsidian Release Review

## Operating rules

Default to read-only audit. Apply scoped fixes only when requested. Never publish, push, tag, change versions, raise minAppVersion, or disable checks without
explicit authorization. Preserve unrelated changes. Do not claim official approval from local checks.

## 1. Establish scope and requirements

- Read AGENTS.md, package.json, lockfile, manifest.json, versions.json (if present), lint configuration, workflows, and prior review findings. Record commit,
  version, working tree status and target release.
- Verify current official requirements when network access permits; otherwise report that policy freshness is unverified.
- Sources: https://docs.obsidian.md/community-directory/developer-policies ; https://docs.obsidian.md/community-directory/submission-requirements-for-plugins ;
  https://docs.obsidian.md/Plugins/Releasing/Submit%20your%20plugin ; https://github.com/obsidianmd/eslint-plugin ;
  https://docs.github.com/en/actions/security-for-github-actions/using-artifact-attestations

## 2. Reproduce validation

- Identify the package manager and supported Node version from repository and CI configuration. Install from the committed lockfile in an isolated clean
  checkout (e.g. npm ci for npm). Do not reset the user's working tree or regenerate the lockfile just to pass.
- Always pass `--registry=https://registry.npmjs.org/` to npm install/update/ci commands (environment configuration can override `.npmrc`). Use
  `https://registry.npmjs.org/` for this project's module installation and updates. Verify `.npmrc` and every lockfile `resolved` tarball URL use that registry;
  reject private mirrors and committed registry credentials.
- Check dependency portability: inspect lockfile `resolved` URLs and npm configuration for private/machine-specific registries. For public review, verify an
  anonymous install with empty cache and isolated user/global npm config against the public registry. Preserve versions and integrity hashes when correcting
  verified public tarball URLs; do not embed registry credentials or print authentication config.
- Treat "Source review dependency installation failed" as an ERROR and dependency-aware checks as BLOCKED, even when partial scanning reports other findings.
  Record the failing install command, Node/npm versions and sanitized error. A successful local install does not clear the external failure; rerun that scanner
  after fixing its cause and report any remaining external failure separately.
- Run existing format, lint, type-check, test and production build scripts. Record commands and exit status; run independent checks even if another fails where
  feasible.
- Verify official Obsidian ESLint rules are enabled and applicable source files are covered. Review exclusions and suppressions. Do not silently weaken checks.
  Report missing automation separately.
- Always check the user's requested target version explicitly with `node scripts/check-release.mjs <target-version>`; agreement among files alone is
  insufficient if they all contain the wrong version. Verify `package.json`, both lockfile version entries, `manifest.json`, the `versions.json` minimum-host
  mapping and any release tag. Keep the consistency check in `npm run check`, including non-release work, so partial bumps fail immediately. Do not hardcode the
  current target into the validator or change the requested version to make checks pass; preserve version history and `minAppVersion`.
- Validate consistent source metadata before development-release workflows apply their temporary prerelease manifest version. Keep attestation and publication
  after that override; do not weaken the normal version check to accommodate CI-only asset metadata.

## 3. Source and CSS review

- Check `obsidianmd/no-static-styles-assignment` beyond locally reported lines: include ternary assignments and clearing/resetting `style.height`, `minHeight`
  and similar properties. Static presentation belongs in CSS classes; dynamic dimensions and resets use `setCssProps`/`setCssStyles` where appropriate. Do not
  hide fixed styling behind variables to evade scanning. Check preview/Edit/Below transitions as well as initial rendering.
- Check `obsidianmd/prefer-create-el`: use `createEl`, `createDiv`, `createSpan` and `createFragment` in Obsidian UI, including detached markers, probes and
  fragments. Keep nodes in the intended document; never move mounted controls across documents merely to satisfy lint. Standalone hosted pages have no Obsidian
  helpers. Prefer a script element declared in the hosted HTML and assign its fixed provider URL only after the validated parent/token handshake. Register
  failure handling before assigning `src`, handle a missing loader, preserve CSP and cleanup, and test actual script execution in a browser. Do not import
  Obsidian into the standalone bundle, start remote loading before validation, or hide script creation behind aliases to evade review.
- Resolve `prefer-instanceof` and `no-deprecated` findings together: older scanners can recommend deprecated `.instanceOf()` even for owner-window constructors.
  Prefer native namespace/tag checks when only HTML membership or a specific tag matters: an `Element` with the XHTML namespace is an `HTMLElement`;
  `matches('details')` plus the reflected `open` attribute opens a disclosure without constructor checks. These also handle adopted nodes. Do not oscillate
  between deprecated `.instanceOf()` and scanner-flagged `instanceof`, erase deprecation types, suppress rules or raise the minimum. Use owner-window
  constructors only where an actual class check is needed and the target scanner accepts them. Test foreign-window focus restoration, SVG exclusion, sibling
  inert-state restoration, toolbar reuse and disclosure opening; report local/external scanner differences explicitly.
- Do not assume constructor aliases (`const Element = ...`) or nullish-coalescing owner-window constructors satisfy every scanner. Renaming the constructor does
  not resolve the underlying rule conflict. Adopted nodes may retain their original realm's prototype even after `ownerDocument` changes, so an owner-document
  constructor alone is not proof of cross-window correctness.
- For confirmation layers, use an explicit HTML namespace type guard (`element?.namespaceURI === 'http://www.w3.org/1999/xhtml'`) on values already typed as
  `Element | null`. Preserve null handling, exclude SVG/MathML, restore the actual focused element, and restore each sibling's previous inert state. Test both
  foreign-window and adopted HTML elements; do not replace the guard with an unchecked cast or a property-existence test.
- After any cross-window fix, check `obsidianmd/prefer-instanceof`, `@typescript-eslint/no-deprecated` and `obsidianmd/no-unsupported-api` together. Inspect
  warning counts as well as the exit code; passing one rule must not reintroduce another finding. Keep the declared minimum unchanged and record external
  scanner verification separately from local lint and browser checks.
- Guard newer settings `update()` calls with `requireApiVersion('1.13.0')`; a `typeof` check may be runtime-safe but does not establish the version to the
  official unsupported-API rule. Route refreshes through a shared method instead of calling deprecated `display()` directly; retain its legacy override.
- Replace deprecated `setWarning()` with guarded `setDestructive().setCta()` for a destructive primary action on 1.13.0+. For earlier supported hosts, retain
  the native destructive appearance through the button element's `mod-warning` class using one shared helper. Verify both branches without invoking unsupported
  or deprecated methods; preserve safe initial focus and cancellation behavior.
- Remove deprecated `setDynamicTooltip()` without losing the slider's current value on older hosts. A localized setting description updated by `onChange`
  provides a visible value independently of newer hosts' automatic inline readout. Verify initial and changed values, disabled state and persistence.
- Replace deprecated `caretRangeFromPoint()` with feature-detected `caretPositionFromPoint()` and a collapsed range in the host document. Where older supported
  browsers lack it, use standard Range geometry over text nodes; do not erase deprecation types or hide the legacy method behind an alias. Check containment,
  invalid hits, wrapped/formatted and RTL text, Unicode code-point boundaries, annotation exclusion and keyboard selection fallback. Exercise the fallback in a
  real browser as well as unit tests, and report untested native WebKit/mobile behavior separately.
- Treat reported recommendations as remediation work when the user asks to fix them. Look for compatible replacements before accepting a warning; do not
  silently raise `minAppVersion`, suppress rules or retain a deprecated call solely because its direct replacement is newer. Preserve imported severities,
  distinguish local versus external scanner results and rerun the external scanner when available.
- Do not detach workspace leaves in onunload; preserve layout while disposing listeners, timers, observers and plugin-owned resources.
- Check `obsidianmd/settings-tab/prefer-setting-definitions`: provide real, localized, non-empty `getSettingDefinitions()` entries for settings search on
  1.13.0+, with working controls/actions and persistence. Share renderers with the legacy `display()` fallback when supporting older hosts; guard newer runtime
  methods and use type-only imports for definition types. When `update()` triggers the modern host renderer, do not also run the legacy rendering loop; verify
  language changes do not duplicate rows and that search indexing refreshes. Do not return empty definitions just to silence the warning or raise
  `minAppVersion` implicitly.
- Check mobile compatibility, guarded newer APIs and manifest minAppVersion. Preserve the original severity and rule identifier of imported scanner findings;
  record scanner/local rule-version differences when local lint does not reproduce a reported warning or error.
- Reproduce CSS findings with Obsidian's Stylelint compatibility and selector rules. Record the rule/config versions, browser target and warning counts before
  and after. Check both the manifest minimum and any older baseline named by the scanner; a newer local default does not clear an older-host warning. Keep
  isolated review tooling outside application dependencies. Do not raise `minAppVersion`, suppress partial-support warnings or disable rules to pass.
- Check reported `css-boxdecorationbreak`, `css-clip-path`, `css-display-contents`, `text-decoration` and `multicolumn` features, including prefixed
  declarations. Prefer supported layout/styling alternatives: overflow clipping that preserves sticky positioning, real grid children instead of
  `display: contents`, and borders for dotted annotation targets. Verify wrapping, clipping, line heights, theme colors and hit areas. Distinguish grid
  `column-gap` from actual multicolumn layout; an equivalent `gap` shorthand can avoid the scanner's broad feature match without changing spacing.
- Reject `:has()` selectors (`selector-pseudo-class-disallowed-list`): use explicit state classes or semantic attributes owned by the renderer/controller.
  Verify setup and cleanup on save/cancel/close and all marker creation paths, including transient and expanded annotations. Keep confirmation focus/inert
  behavior, callout hover states and speaker-edit wrapping intact. Inspect affected light/dark and narrow layouts, sticky speaker transitions with pinned media,
  and dialog movement/resizing/scrolling; report native minimum-version/mobile gaps separately.

## 4. Security and dependencies

- Inspect source AND final main.js for dynamically created scripts, remote executable code, eval/new Function, obfuscation, and suspicious network or data
  access. Trace findings to first-party code or dependencies; do not hide patterns by renaming APIs or suppressing scanner checks.
- Review media integrations and hosted-page boundaries if present. Distinguish iframe embedding from executing remote scripts in the plugin context. Escalate
  architecture changes rather than silently breaking playback.
- Audit clipboard access for user intent, vault access scope, disclosures of external services, telemetry, secrets and dependency licenses/vulnerabilities.
  Treat scanner matches as evidence to investigate, not automatic proof of malicious behavior.
- Distinguish clean-install failures, dependency findings and external API rate limits. Mark unavailable checks as BLOCKED, never PASS.

## 5. Release artifacts and metadata

- Check manifest fields, version consistency, versions.json if used, matching release tag, README, LICENSE and relevant disclosures against current submission
  rules.
- Verify required assets main.js, manifest.json and styles.css if used are present and correspond to the reviewed source commit. Inspect workflow triggers,
  permissions and build reproducibility.
- Check GitHub artifact attestations for main.js and styles.css when applicable. Treat missing attestations according to current policy and project release
  requirements; do not misclassify a recommendation as a mandatory official error. If assets are already published and tools are available, verify provenance
  with gh attestation verify against the expected repository.

## 6. Runtime verification

Use available native Obsidian environments to check install, enable/disable, reload, workspace restoration, settings, core workflows, mobile (if supported),
popouts and light/dark themes. Test minimum supported version where feasible. For media/transcript plugins, include playback, seeking, annotation editing and
persistence. Never infer native runtime success from unit tests or browser previews. Provide a manual checklist for unavailable environments.

## 7. Report and release gate

Return a concise report with:

- Target version, commit, scope and policy verification date.
- Verdict: READY (all required checks verified, no unresolved blockers), NOT READY (confirmed blocker), or INCOMPLETE (required evidence missing, no confirmed
  blocker). If both blocker and missing evidence exist, use NOT READY and list missing evidence.
- Findings table: severity (ERROR/WARNING/RECOMMENDATION), source (official scanner/local/policy/project), file:line or asset, evidence, remediation, status
  (PASS/FAIL/BLOCKED/NOT RUN/NOT APPLICABLE).
- Executed commands and results; skipped checks and reasons; manual verification checklist; recommended next steps ordered by severity.

Preserve original scanner severity when importing findings. Distinguish official errors from local release policy, external failures and accepted
recommendations. Do not call a release READY when mandatory source, security, dependency or runtime checks remain unresolved. In fix mode, re-run affected
checks and summarize changes. Do not publish automatically.
