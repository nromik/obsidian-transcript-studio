# Release review — 2026-12-15

Target: 0.2.0, based on commit `2288b1597770f0895941157ee75b3e07e56ac24f` plus the working-tree release fixes. No version change, tag, push or publication.

Verdict: **INCOMPLETE**. Automated blockers are fixed. Native/platform acceptance and published provenance remain unverified; the direct-player security risk is
explicitly retained by the maintainer's requested scope. This report is not official community-plugin approval.

## Findings and fixes

| Severity | Source                 | Location                                                     | Evidence and remediation                                                                                                                                                                                                                                                   | Status                     |
| -------- | ---------------------- | ------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------- |
| ERROR    | Local lint             | `src/`, `tests/`, workspace spike                            | Fixed typing, mock assertions, native DOM helpers, dynamic textarea sizing and two regexes using unsupported lookbehind. Official Obsidian rules remain enabled; generated `_exports/` QA output is excluded alongside existing generated directories.                     | PASS                       |
| ERROR    | Local lint / project   | `src/main.ts`, `src/media/video-session.ts`, workspace spike | Plugin unload stops playback and clears popout callbacks without changing leaf state or detaching leaves. Pending popout opens honor layout preservation. Tests retain ordinary close/transfer behavior.                                                                   | PASS                       |
| ERROR    | Local dependency audit | `package.json`, `package-lock.json`                          | Updated Vitest to 4.1.12, adapted the virtual Obsidian mock boundary, upgraded esbuild to satisfy the new Vite peer range, and scoped the SDL lint plugin's pinned eslint-plugin-n dependency to 17.24.0. Audit reports zero vulnerabilities.                              | PASS                       |
| WARNING  | Local security review  | `src/media/youtube.ts`, generated `main.js`                  | Official YouTube API script still executes in the owning desktop/Android document after explicit playback. Maintainer chose to keep this architecture and document the unresolved trust boundary. README and player documentation disclose it; isolation is not claimed.   | FAIL (accepted scope)      |
| WARNING  | Local lint             | Confirmation controls / main view                            | Nine warnings remain: deprecated compatibility APIs, settings search definitions and a standalone hosted-page document reference. Existing 1.8.0 compatibility is retained. No lint suppressions were added.                                                               | PASS (documented warnings) |
| WARNING  | Project                | `.github/workflows/release*.yml`                             | Both workflows now validate and build, attest main.js/manifest.json/styles.css with OIDC and attestation permissions, then publish. YAML, permission and step-order checks pass. GitHub service execution and downloaded-asset verification require an authorized release. | BLOCKED                    |
| WARNING  | Project                | Native Obsidian / platform matrix                            | Isolated macOS Obsidian 1.15.1 runtime exercised below. Minimum 1.8.0, physical mobile, playback, persistence and full workspace recovery acceptance remain open.                                                                                                          | BLOCKED                    |

The CSS `:has()` selectors were not changed. Settings search adoption needs a separate compatibility-aware implementation; no empty definitions or raised
minimum version were introduced. Native Obsidian owns workspace restoration; the existing startup cleanup of unbound video leaves remains, so unload
preservation does not establish popout restoration across re-enable/reload.

## Automated evidence

An isolated snapshot of the reviewed working tree was installed from its lockfile using Node 22.24.0 and npm 11.11.0. The first clean-install attempt exposed an
incompatible/missing optional esbuild peer in the updated Vite graph; upgrading the existing esbuild development dependency resolved it. Final results:

- `npm ci --no-fund`: exit 0; zero reported vulnerabilities.
- `npm run check`: exit 0; lint has zero errors and nine warnings, formatting passes, **65 files / 652 tests pass**, type checking and production build pass.
- `npm audit --json`: exit 0; zero vulnerabilities, including development dependencies.
- `node scripts/check-release.mjs 0.2.0`: exit 0; metadata agrees. No matching release tag was created or verified.
- Workflow YAML and assertions for attestation permissions/order: pass. Workflows were not dispatched.
- Source and production-bundle pattern review: the documented YouTube script remains visible; no `eval(` or `new Function` matches in the generated plugin
  bundle.
- Simplify combined review: fixed eager timestamp suffix scanning and retained the creating window with each follow timer; added a cross-window cancellation
  regression test. Changed proof tests were retained.

## Runtime and visual evidence

A dedicated disposable vault and separate Obsidian profile were used; no personal vault was modified. Loopback-only CDP on port 9230 was checked. The build
loaded in native macOS Obsidian 1.15.1, rendered the fixture transcript, and could be disabled/re-enabled through native community-plugin settings. The host
returned to a new tab on disable; this is not a claim of complete workspace restoration. No YouTube video was used in this fixture.

The actual production inline editor and Annotation Editor were mounted through their production view handlers for screenshot inspection. Visual inspection and
its limits are recorded below. Direct mounting is not evidence that keyboard/menu entry points passed. Background/occlusion throttling reported
`document.hidden = true` in the isolated host; responsive observations require a foreground retest before visual acceptance. No native mobile result is claimed.

Visual status: **PARTIAL**. Inspected screenshots of both editors at 1000×760 and 390×740 in light/dark themes show wrapped text and reachable Cancel/Save or
Add annotation actions. The annotation textarea is 140px with the CSS property applied. Keyboard movement and a pointer resize changed the annotation modal's
geometry; scrolling its constrained content advanced scrollTop from 0 to 68. These checks reuse the existing movable/resizable host mechanism; no dialog was
added. Immediate inline geometry samples were stale at narrow width while the document was hidden; screenshots showed the subsequent resized content. This
timing observation is not full responsive acceptance. Native keyboard entry points, foreground resize timing, touch and physical mobile remain unverified.

Evidence is kept outside tracked source under `_exports/release-review-2026-12-15/`, including screenshots, JSON observations and validation logs. Unit tests do
not replace these native checks.

## Remaining release gates

- Retest foreground light/dark, wide/narrow inline editing and annotation editing, autosizing on viewport changes, focus/keyboard entry points, modal movement,
  native resizing, scrolling and reachable controls. Do not accept clipped or stale textarea sizing from the throttled run.
- Test installation, disable/reload, workspace restoration and popouts on current desktop hosts and 1.8.0; verify draft cancellation, explicit save and
  unchanged source when canceling.
- Verify playback, seeking, follow/highlight, audio state, annotation persistence and physical iOS/Android workflows, including hosted-page failures.
- After separately authorized publication, verify attestations on downloaded release assets using the commands in [RELEASE.md](RELEASE.md#asset-provenance).
- Retain the documented remote-script risk until an isolation change and its platform acceptance are separately completed.

## Policy freshness

Checked on 2026-12-15: [developer policies](https://docs.obsidian.md/community-directory/developer-policies),
[plugin submission requirements](https://docs.obsidian.md/community-directory/submission-requirements-for-plugins),
[official lint plugin](https://github.com/obsidianmd/eslint-plugin) and
[GitHub artifact attestations](https://docs.github.com/en/actions/how-tos/secure-your-work/use-artifact-attestations). The remaining script is reported as a
local security warning, not attributed to an official scanner verdict. Attestations are a project checklist requirement; no mandatory Obsidian attestation
policy is asserted here.

## Scanner follow-up — 2026-12-15

Follow-up base: `b90799e` plus the source-scanner fixes described here.

The external scan supplied a source-style ERROR at `annotations/editor.ts`, a dependency-installation ERROR, DOM-helper warnings and a settings-definition
warning. The earlier clean install used a corporate mirror and did not establish anonymous public-review portability. The lockfile contained 270 private
Artifactory tarball URLs. They now point to the matching public npm URLs; every locked version and integrity hash is unchanged. The project `.npmrc` selects the
public registry. A separate Node 22.24.0/npm 11.11.0 install with empty cache, empty user/global npm configuration and no npm auth-token variables succeeds
against `registry.npmjs.org`, with zero reported vulnerabilities. External scanner re-execution remains required; its installation ERROR is not declared cleared
by the local result alone.

Preview height/reset assignments now use `setCssStyles`, covered by the existing Edit → Preview → Edit selection/scroll regression. Detached Markdown breaks,
fragments, annotation markers/previews, the direct YouTube loader and speaker color probes use Obsidian helpers; insertion adopts detached nodes into the
intended document. The direct YouTube script's existing remote-code risk is unchanged and still documented.

The real `getSettingDefinitions()` entries reuse the existing native renderers and persistence callbacks, including localized labels and action aliases. The
same definitions drive the legacy `display()` fallback; `update()` is guarded, newer declaration imports are type-only, and minAppVersion remains 1.8.0. Focused
tests verify settings indexing, independent rendering/persistence and the fallback on a host without the newer API.

The `prefer-create-el` warning for `src/media/hosted-page.ts` remains an intentional standalone-browser boundary: its separately built HTTPS page has no
Obsidian DOM helpers. Replacing its native `doc.createElement('script')` with an Obsidian global would break playback. The source comment and review skill
record this exception; no lint suppression or remote-script scanner evasion was added. The other listed DOM-helper occurrences are corrected.

The release-review skill now explicitly checks all reported rule IDs, preview/reset styling, authenticated-mirror false confidence, anonymous lockfile
portability, dependency-gated skipped checks, real settings definitions and standalone DOM exceptions. Its bundled validator passes using an isolated tool
environment; no application dependency was added for validation. Combined Simplify review retained the proof tests and corrected stale persistence references
found during extraction of the settings renderers.

Follow-up validation: anonymous public `npm ci` and the complete Node 22 `npm run check` pass, with **65 files / 655 tests**, zero lint errors and seven
existing compatibility deprecation warnings. The isolated tool environment validates the updated skill. The source and bundle still visibly load the official
YouTube API; no isolation/security approval is inferred from a DOM-helper substitution.

| Original severity | Source finding                                                    | Remediation / evidence                                                                                                                                              | Status                                           |
| ----------------- | ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| ERROR             | `no-static-styles-assignment`, editor preview (original line 380) | Dynamic preview sizing/reset uses `setCssStyles`; Edit/Preview/Below tests and native transitions pass.                                                             | PASS locally; external rescan pending            |
| ERROR             | Source review dependency installation failed                      | 270 tarball URLs made public with versions/integrities unchanged; anonymous empty-cache public install passes.                                                      | BLOCKED until external scanner reruns            |
| WARNING           | `prefer-create-el`, plugin-owned nodes                            | All eight applicable reported locations use Obsidian helpers; soft breaks render correctly in the owning document.                                                  | PASS locally; external rescan pending            |
| WARNING           | `prefer-create-el`, standalone hosted-page script                 | Native creation retained because the separate HTTPS runtime has no Obsidian helpers; the remote-code trust boundary remains explicit.                               | NOT APPLICABLE as an Obsidian-helper replacement |
| WARNING           | `settings-tab/prefer-setting-definitions`                         | Real localized render definitions and aliases, shared legacy fallback and working persistence; native settings search indexes Default view under Transcript Studio. | PASS locally; external rescan pending            |

Native follow-up evidence: isolated macOS Obsidian 1.15.1 rendered and exercised annotation Edit → Preview → Edit/Below at 1000×760 and 390×740 in light/dark
modes. Preview height is 140px, switching Below clears the temporary height, drafts survive, and normalized soft breaks belong to the correct document. Settings
rendered at 1000×760 and 650×740 in both themes; the native search results contain the plugin's Default view entry. A narrow diagnostics-action overflow found
in the first render was fixed by wrapping those existing button rows, then rescreenshoted and inspected: every action stays within the control bounds. No new
window or dialog was introduced. Physical mobile, native 1.8.0, and external scanner acceptance remain pending; the original release verdict stays INCOMPLETE.

Inspected follow-up screenshots, JSON observations and logs are under `_exports/release-review-2026-12-15/scanner-followup/`. The disposable transcript was not
saved or modified by preview inspection. No personal vault was used.

The language-switch check additionally found and fixed duplicate settings rows on modern hosts: `update()` invokes the host renderer, so the legacy loop must
not run afterward. A regression test covers that boundary. Native Auto → Russian → Auto checks retain exactly 12 rows, update the localized labels and restore
the Default view search result after switching back. The legacy fallback remains separately tested without an `update()` method.

## CSS scanner follow-up — 2026-12-15

Scope: the 15 supplied CSS WARNINGs, based on `0f202e9` plus the current CSS fixes. Manifest version and minimum host version are unchanged. The pending public
npm registry instructions and workflow changes are preserved.

- Removed both `box-decoration-break` declarations; wrapped active text retains its background with simpler line-edge decoration.
- Replaced sticky-header `clip-path` with a positioned overflow wrapper. The sticky host stays at zero height and follows the pinned player offset.
- Replaced `display: contents` by making the existing scope description a full-width grid child; native `Setting.setDesc()` still updates it.
- Replaced dotted text-decoration longhands with a dotted bottom border and retained linked-annotation color. Replaced grid `column-gap` with equivalent
  `gap: 0 ...`; the original multicolumn warning matched a grid gap, not actual multicolumn layout.
- Removed all six `:has()` selectors. Speaker editing and confirmations use owned state classes; all footnote marker paths expose `data-kind`; the callout
  selector's existing background is unconditional because its renderer always creates the title.

Local CSS verification uses Stylelint 17.16.0, `stylelint-config-obsidianmd` 0.1.0 and `stylelint-no-unsupported-browser-features` 8.1.2, installed in an
isolated temporary tool directory through the public npm registry. The compatibility and disallowed-pseudo-class rules from the
[official configuration](https://github.com/obsidianmd/stylelint-config) were run with `browsers: ["electron >= 31"]`, covering the reported Obsidian 1.7.4
baseline rather than the configuration's newer default. No ignore list was added. The previous stylesheet produces all **15 warnings**; the updated stylesheet
produces **zero warnings/errors** under these two rules. This is a targeted local reproduction, not a full external scanner verdict or a new application
dependency.

Automated verification: Node 22 `npm run check` passes **65 files / 656 tests**, formatting, lint, typecheck and production build; seven existing compatibility
deprecation warnings remain. Focused regressions cover full-width scope-description ownership, footnote attributes and confirmation-state cleanup. Combined
Simplify review found no further changes needed and retained the proof tests. The updated release-review skill includes these CSS checks and passes its
validator.

Rendered verification: actual macOS Obsidian 1.15.1, disposable vault, 1000×780 and 390×780 desktop viewports, light/dark themes. Inspected wrapped active text,
dotted annotation targets, footnotes, scope name/toggle/description, speaker editing/cancellation, callout selection, discard confirmation and restored focus.
Delete-confirmation rendering was exercised directly through the existing controller without a delete/write action. Sticky labels were inspected while scrolling
and during speaker handoff; the clipped header translated above its wrapper without painting above the boundary. A synthetic 80px pinned-player fixture verified
the corresponding offset without network playback. Scope toggling updates the description in both directions. Existing display-settings and annotation dialogs
moved by keyboard and resized through native pointer interaction; settings scrolled to reachable bottom controls. An initial resize attempt timed out; after
bringing the test window forward, measured movement/resizing and screenshots passed (settings 600→520px; annotation editor 500→420px).

Inspected screenshots, targeted rule configuration/results and observations are saved under `_exports/release-review-2026-12-15/css-followup/`. No personal
vault was used, and draft edits were canceled/discarded. Visual acceptance remains **PARTIAL** across supported platforms: native Obsidian 1.7.4/1.8.0, physical
mobile, touch hit areas and custom themes remain unverified. The dedicated host intermittently reports a hidden document, so captures were used to flush layout
before geometry inspection. Repeat native scrolling, dialog resizing, focus and footnote checks on the minimum desktop host and physical mobile. The external
dependency-installation failure and documented remote-script risk retain their previous statuses; the overall release verdict remains INCOMPLETE.
