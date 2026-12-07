# Verification

## Obsidian compatibility runtime checks

See [COMPATIBILITY.md](../docs/COMPATIBILITY.md) for the version recommendation, API floor and platform limitations. The results below are historical; the
recorded Check installation success does not establish a tested minimum version or current-build Desktop/Mobile compatibility.

All items are **pending**; unit tests and compilation cannot establish native host compatibility. Test the production bundle in a disposable vault. Record app
version, installer/Electron or mobile OS/WebView version, device and result. Run at 1.8.0 and current stable; additionally test 1.7.4 before considering a
reduction. Use 1.7.2 only to investigate the theoretical early-access floor.

- [ ] Desktop Windows, macOS and Linux: enable/reload/unload without errors; restore saved workspace and deferred tabs; open/split/close transcript views.
- [ ] Render Markdown, internal/external links, embeds and annotations; switch notes repeatedly and confirm cleanup.
- [ ] Edit native buffers and proofreading text; check undo, dirty buffers, rename/delete, external edits and guarded chapter/frontmatter writes; compare source
      bytes outside intended patches.
- [ ] Save/reload all settings, test English fallback before 1.8.7 and language detection at/after 1.8.7; export to new folders and copy to clipboard.
- [ ] Desktop media: play/pause/seek/follow, inline/popout transfers, hide/show, close/reopen and unload; verify no orphan iframe or timers.
- [ ] Every modal and media window: move and resize, keyboard access, small viewport, scrolling and reachable footer controls; verify popout rendering in its
      own document.
- [ ] Mobile iOS and Android: enable/reload, restore views, edit/export/settings, touch scrolling, soft keyboard, portrait/landscape, narrow-screen dialogs,
      clipboard and media user-gesture playback.
- [ ] Mobile: unavailable desktop-window placement stays unavailable; background/resume and interrupted connectivity recover without source changes.

## Evidence and limits

The historical complete check recorded on 2026-12-06 passed 395 tests in 37 files, lint, formatting, TypeScript and build. Node 22 CI was not observed locally;
earlier local validation used Node 25.8.1/npm 11.11.0. These are historical results, not a rerun of this checkout.

2026-12-03: user confirmed Check installation (host version unspecified) and completion of TS-002/003. This does not establish every listed host criterion.

### unified-workspace recorded evidence

— 2026-12-04 local time

Obsidian 1.15.1 (installer 1.12.4), macOS desktop. CLI was enabled by the user. Opening an unregistered temporary vault by URI did not register it. Instead, the
diagnostic plugin was temporarily installed in the existing vault; Obsidian was reloaded to discover its manifest. The probe created only a new fixture with
`transcript-studio: false` and a report. It was then disabled and uninstalled using the CLI. Existing note contents were not edited by the probe.

Observed report (`workspace-spike-report-1796338458319.md`, UTC 2026-12-03T22:54:18.159Z):

- PASS Source: same leaf, saved text and native mode retained.
- PASS Live Preview request: same leaf, saved text and source mode retained.
- PASS Reading: same leaf, saved text and native mode retained.

The assertion checks source versus preview mode, not the effective Live Preview preference independently. Save was explicitly awaited before replacing the view;
this does not prove preservation without a save barrier. The test used a minimal ItemView, not production TranscriptView. It does not validate dirty inline
drafts, undo/history, media, mobile or leak freedom. Fixtures and report remain available for inspection. No source note was deleted.

Next gate: production Studio transition with save/cancel/conflict handling, native history and player cleanup. ADR 0002 remains accepted until these integration
gates pass.

### TS-020 recorded evidence

Obsidian 1.15.1, CLI, a new no-video fixture. Production plugin reloaded with no open inline editor detected. Explicit Markdown → Studio → Markdown retained
leaf identity/count, rendered fixture text and native Live Preview state (`mode: source`, `source: false`). Source text remained exact. Explicit Studio-to-side
retained the source Markdown leaf and rendered the fixture in a native split. Test leaves were closed, original leaf revealed and fixture retained. Existing
note contents were not edited.

The host test found that getLeaf(false) can select another native Markdown leaf while Studio is active; current-leaf actions now use getMostRecentLeaf with
getLeaf only as an empty-workspace fallback. Regression assertion added.

Manual simplification review used the project protocol (no Simplify tool available): no dependencies, state framework or new dialogs; weak context maps avoid
retaining closed leaves/documents. Remaining manual checks: dirty inline edit gestures, media disposal, native history, mobile.

Final automated validation: `npm run check` passed — lint, formatting, 231 tests across 22 files, typecheck and production build.

## Header and split follow-up

Markdown side actions insert the native split before Studio (Markdown left, Studio right). The Markdown header includes a one-click pair action that retains
Markdown and opens Studio on the right, plus Chapters and Export using the existing dialogs. Header actions remain hidden for ordinary notes, carry ARIA labels
and are mounted once per native Markdown view. No new dialog or layout mechanism is introduced. Focused regression tests verify split ordering, header
deduplication, action routing and eligibility visibility.

Header follow-up verification: `npm run check` passed (232 tests, lint, formatting, typecheck and build). Obsidian CLI host smoke confirmed all four Markdown
header actions visible, the pair button opening Markdown left/Studio right, and Open Markdown to the side placing the new Markdown pane left of Studio (actual
container coordinates checked). Test panes closed and original leaf restored; fixture retained. Existing dialogs are reused; mobile checks remain pending.

### TS-021 recorded evidence

`npm run check`: passed — lint, formatting, 235 tests across 23 files, typecheck and production build. Obsidian 1.15.1 desktop smoke confirmed Studio header
order and two group boundaries, vertical eight-button order and three boundaries, and no aria-pressed on action buttons. Actual computed separator width is 1px.
At 280×200 the header shows Chapters, Markdown and More actions; the vertical toolbar has overflow:auto, 128px visible height and 288px scrollable content.
Native menu remains visible. Light/dark host screenshots were inspected. Quick timestamp/fold changes enabled local overrides; global data.json bytes and
sibling Studio workspace states remained unchanged. Test fixtures were created without media, so this smoke did not start network playback. Source notes were
not edited.

No new dialogs/windows or movement/resizing mechanisms were introduced. The native controls, menu, workspace layout and existing movable/resizable dialogs
remain owned by their existing mechanisms. Limits: mobile, arbitrary third-party themes and physical interface zoom combinations need separate smoke testing;
the plugin has no default global shortcuts, so tooltip command hints come from user assignments only.

### TS-022 recorded evidence

Obsidian 1.15.1 desktop: toolbar centering and reachability were observed through scrolling, media-placeholder visibility, pinning, folding, inline editing and
independently sized leaves. Small containers retained internal toolbar scrolling. The fixture used no live media; mobile and third-party themes were not
validated. Automated check passed with 235 tests across 23 files. Original numerical measurements are retained in the private documentation archive.

### TS-023 recorded evidence

`npm run check` passed: lint, formatting, 239 tests across 23 files, typecheck and production build. Obsidian 1.15.1 host smoke used a new test transcript and
the official YouTube iframe:

- No iframe existed before explicit Play. Playback advanced and native controls were available.
- Display settings height changed 360→540px; measured iframe height became 540px and the same iframe DOM instance remained mounted.
- Hiding removed the iframe, left Studio controls available, and captured position 28733.75ms (last polling sample before hiding was 28719.75ms).
- Show restored one 540px iframe with Play state; the captured position stayed unchanged across subsequent checks, confirming paused restoration.
- The existing Display settings modal retained native resize:both. The test player was disposed and the previous view restored; fixture retained.

Separate-window transfer/hide races are covered by tests; this follow-up did not repeat physical window resizing or mobile smoke. No user source note was
edited. Hidden playback/audio-only YouTube is intentionally unsupported.

## Outstanding acceptance matrix

All checks below remain pending unless the specific evidence above establishes that exact case. A synthetic browser or mocked host is not physical mobile
validation.

| Area / former task IDs                 | Required checks                                                                                                                                                                                                                                                             |
| -------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tooling TS-014                         | Link/unlink conflicts, Hot Reload, loopback debugger and Windows junction behavior; enable/reload/unload in disposable vault.                                                                                                                                               |
| Chapters TS-002/015/016                | Import/merge/replace/clear/undo, labels, exact/nearest/tolerance/sort, legacy fallback, H2 precedence, CRLF, unknown text, invalid YAML, stale/dirty buffers and rename/delete; clipboard denial, Back/focus, preferences reopen/restart. No v2 migration exists.           |
| View TS-003/017/021/022                | Source bytes unchanged across profiles, custom profile persistence, native Markdown links/callouts/selection, folding, keyboard/screen reader, theme/zoom/narrow panes; no late renders/leaks. Retain specific desktop evidence above.                                      |
| Inline editing / speaker rename TS-007 | F2/double-click/touch versus playback; Save/Cancel/Escape, clean-editor undo and vault undo, stale save retaining draft, external edits, rename/delete/close/unload while saving; marker-only and all-occurrence rename preserve structure.                                 |
| Fragment playback TS-018               | Grouped fragment bounds, replay/loop/restoration, asynchronous command races and player icon state; textarea resize/font/zoom.                                                                                                                                              |
| Export TS-004                          | Preview/copy/file byte equality, new folders, existing destinations refused, source unchanged, clipboard failure, close during async action, keyboard/layout and reload.                                                                                                    |
| Media TS-010/023                       | Real seek/current-time/highlight/follow, manual scroll/resume, pin, inline/popout transfer/audio/close/hide races, blocked autoplay/embedding/error 153/offline, vertical video and unload cleanup. Inline height/hide smoke above does not establish all media acceptance. |
| Workspace TS-019/020                   | Dirty drafts/buffers, save failure/conflicts, history/Back/Forward, rapid navigation, rename/delete, pinned/deferred leaves, restart, safe unload and 50-switch resource counts. Primitive probe is not production lifecycle proof.                                         |
| Localization TS-024/025                | English/Russian, fallback before 1.8.7, long/pseudo labels, Unicode, commands/menu/tooltips, mounted refresh, preserved drafts/focus/playback; desktop/mobile themes and 320/375px controls. Synthetic pseudo-layout passed but native acceptance remains open.             |
| Diagnostics                            | Error notice/Retry, guarded save failure retaining draft, unreadable settings not overwritten, bounded logs/clear, media error, late completion/unload.                                                                                                                     |
| Reporting                              | All entry points, offline exact copy, exported new note, consent and browser handoff, long-URL copy-first failure, cancelled/closed modal and unload.                                                                                                                       |
| All windows/dialogs                    | Pointer/keyboard movement, native resizing, owning-window cleanup, small viewport scrolling, reachable actions/footer, popout document rendering; touch and soft keyboard separately.                                                                                       |

## Test strategy

Run `npm run check`: lint, format check, Vitest, TypeScript and production build. Preserve fixtures for flexible/canonical times, duplicate/ambiguous anchors,
unknown Markdown, fences/callouts/YAML, LF/CRLF and Unicode. Verify minimal patches, source immutability, revision/conflict guards, native undo, create-only
paths, export golden output, i18n key/parameter/plural parity and lifecycle disposal. Mock only the host boundary. Never infer release readiness from test
counts.

Record date, source revision plus working-tree state, Node/npm and host/OS/device versions, command/outcome, fixture and observed limitations for every new
result. Screenshots/tutorials, release artifacts, BRAT install and minimum-host claims need actual evidence before advertising.

## Consolidation validation — 2026-12-06

`npm run check` passed: ESLint, Prettier, 395 tests across 37 files, TypeScript and production build. Documentation-only consolidation; no application source
changed. Native Obsidian, mobile, BRAT and GitHub Actions were not run. Local file links were checked; intentional image links in parser fixtures and the
GitHub-relative releases link are excluded. `git diff --check` passed. Private archive restoration and SHA-256 checks passed before original files were removed.

## Audience organization validation — 2026-12-06

On macOS, Node 25.8.1/npm 11.11.0, `npm run check` passed: ESLint, Prettier, 395 tests in 37 files, TypeScript and production build. Format moved to docs;
technical diagnostics/API audit moved to Architecture. Local Markdown links and heading anchors passed validation (GitHub-relative releases URL excluded).
Application code, test fixtures, CI, release configuration and ignore rules were unchanged. Native Obsidian/Mobile checks were not run or promoted to passed.
The pre-migration documentation snapshot was extracted and SHA-256 verified in the external private archive before changes. Historical detailed toolbar
measurements remain there; the public verification record preserves environment, scenario, outcome and limits.

## iOS HTTPS player bridge — 2026-12-06

`npm run check` passed lint, formatting, 400 tests in 39 files, TypeScript and production build. `npm run build:player` built the independent static page.
Focused tests cover the iOS route, no network before explicit start, private-port handshake/parent/token validation, bounded commands and snapshots, seek/pause,
error 153 diagnostics, timeout and disposal. Provider and browser objects are mocked. Manual Simplify review checked lifecycle cleanup, protocol validation,
reuse of existing playback ownership and absence of extra windows/dialogs. No native Simplify tool was used.

Pages publication, real browser/provider interaction and physical iPhone acceptance remain pending. This is not a claim that the reported error is resolved on
the device. See [deployment and pending acceptance](YOUTUBE-PLAYER.md).

## Hosted bridge stabilization — 2026-12-07

Working tree based on the current repository revision; changes are uncommitted. `npm run check` passed lint, formatting, 413 tests in 40 files, TypeScript and
production build. `npm run build:player` and `git diff --check` passed. Focused coverage includes legacy v1 ready, incompatible protocol rejection, snapshot
watchdog, hidden-document deferral, foreground grace, listener/timer disposal and Retry replacing the previous player. Browser/provider boundaries are mocked.
Manual Simplify/source security review covered the private channel, HTTPS destination, token/parent checks, bounded messages, sandbox/CSP, privacy and reuse of
existing media hosts. No new window or dialog was introduced. No native Simplify tool was run.

The user reported Pages publication and initial physical-device playback success. This run did not deploy or inspect the live site. Physical iPhone note
switching/reopening, background/foreground, screen lock/unlock, network interruption and Desktop/Android regression smoke remain mandatory and unverified.
Future protocol majors must retain existing builds in the complete Pages artifact; only major v1 currently exists.

## iOS playback simplification — 2026-12-07

On macOS, Node 25.8.1/npm 11.11.0, working tree based on `32d457b`: `npm run check` passed lint, formatting, 409 tests across 40 files, TypeScript and
production build. `npm run build:player` and `git diff --check` passed. Four tests specific to the removed experimental Embed path were removed with that
implementation; Bridge routing, error/retry and lifecycle tests remain. Manual Simplify review removed the native experiment, settings/context plumbing and
redundant bridge state/timer code while retaining protocol validation, legacy compatibility and recovery. No new windows, dialogs or dependencies. No native
Simplify tool was used. Physical iPhone and Desktop/Android host smoke and deployment were not run.
