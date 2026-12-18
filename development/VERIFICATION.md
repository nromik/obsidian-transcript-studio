# Verification

## Additional interface languages — 2026-12-17

German, French, Spanish, Ukrainian, Japanese and Simplified Chinese each cover all 493 canonical English keys. Automated validation checks complete keys,
interpolation parameters, native plural categories, nonempty messages, regional/script resolution and language-choice validation. `npm run check` passes 703
tests, lint, formatting, type checking and production build. Focused i18n coverage passes 35 tests. A combined Simplify review found one Japanese wording issue,
corrected before completion. No dependency or transcript-format changes.

Native macOS Obsidian settings were exercised in an isolated temporary vault, offline, switching through all six new languages. Screenshots were captured in
light/dark themes at 1280×800 and 420×800; evidence is in ignored `_exports/screenshots/run-2026-12-17T13-26-37.423Z/readme/`. Wide settings are readable,
including CJK text and native language choices. At 420px, the host desktop settings sidebar leaves too little content space and severely compresses labels; this
remains a visual limitation, not mobile acceptance. Visual status is PARTIAL. No new dialogs were introduced. Native mobile, every translated dialog, player
controls, minimum-version acceptance, and native-speaker linguistic review remain unverified. Existing mounted labels still require reopening and command names
require plugin reload.

## CSS scanner fixes — 2026-12-15

All 15 supplied CSS warnings reproduce on the previous stylesheet and clear on the updated stylesheet using Obsidian's two reported Stylelint rules at the
scanner's older Electron 31 baseline. `npm run check` passes 656 tests in 65 files, formatting, lint, typecheck and production build, with seven existing lint
warnings. See [the CSS follow-up](RELEASE-REVIEW.md#css-scanner-follow-up--2026-12-15) for tool versions, rendered evidence and limitations. This does not
replace the external scanner rerun or minimum-version/mobile acceptance.

## Release-fix review — 2026-12-15

Follow-up: the reported preview style error and applicable DOM-helper warnings are corrected; real settings definitions support search while retaining the
legacy fallback. Anonymous empty-cache public dependency installation and the full 655-test Node 22 check pass. Native Obsidian 1.15.1 preview transitions,
light/dark responsive rendering and settings-search indexing were inspected; narrow settings action rows were corrected and reverified. See the scanner
follow-up in [the release review](RELEASE-REVIEW.md#scanner-follow-up--2026-12-15) for external-scanner and platform limitations.

See [the release review](RELEASE-REVIEW.md) for scope, evidence and remaining gates. A clean Node 22 install, full check (652 tests), production build and zero
vulnerability audit pass. Native macOS Obsidian 1.15.1 screenshots cover the two modified editors in light/dark, wide/narrow layouts; annotation dialog
movement, resizing and constrained scrolling were exercised. Visual acceptance remains partial because the isolated host reported a hidden document and delayed
resize observations. These checks do not close the minimum-version, mobile, playback, persistence or full workspace-restoration gates below.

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

### Transcript width description placement — 2026-12-14

The description uses native `Setting.setDesc()` inside the name/info block. It no longer becomes a third flex item beside the name and dropdown. Local overrides
retain both the description and the existing override notice.

Automated: `npm run check` passed lint, formatting, 643 tests in 64 files, typecheck and production build. The focused dialog regression switches all three
width modes in global and local scope and checks the native description structure. Manual code review found no additional layout mechanism necessary.

Rendered: isolated Obsidian 1.12.4, Electron 39.7.0, macOS, disposable vault, 1024×800 window. Captured and inspected before/after screenshots at 760px and
360px dialog widths in light/dark themes for Obsidian, Custom and Full width, plus Custom with a local override. Description coordinates remain identical across
mode changes at each width; the Appearance card has no horizontal overflow. Temporary evidence: `/tmp/transcript-width-ui-d0oDul/after-*.png`. These checks
cover the settings-row correction; native Mobile, custom themes, playback and annotation behavior were not retested.

### Video status spacing

Empty inline video status paragraphs no longer reserve space above the player. Loading, playback hints and errors keep their text with no top margin and the
standard small gap below. Playback and status transitions are unchanged. Rendered light/dark and Desktop/Mobile verification remains pending.

### Header toolbar reorganization

Update 2026-12-15: the unavailable transcript-file Import action is hidden from Studio and Markdown headers and their narrow-pane overflow menus. The earlier
placeholder behavior described below is historical; chapter import remains available through Chapters. The Display settings button reference was adjusted after
removing the Studio action.

Verification: 50 focused header/view-opening tests and all 644 tests in 65 files passed, as did TypeScript, production build and formatting. `npm run check`
stopped at the existing 56 lint errors and 23 warnings. The Impeccable changed-file detector returned no findings. The modified bundle loaded in an isolated
Obsidian 1.12.4 Desktop process on macOS with a disposable vault; Studio header DOM showed no Import and retained Export and Display settings. Screenshot and
viewport-check attempts timed out, so rendered light/dark, narrow-pane overflow and keyboard acceptance remain unverified. Native Mobile was not tested.

The Studio header groups Chapters navigation, paired view / Markdown, Import / Export and Display settings with the same 8 px additional spacing between groups.
Markdown headers retain the same relative workspace and import/export order. Import opens a movable/resizable placeholder with a localized development notice
and does not read or write files. Chapters keeps its existing dialog. Narrow panes use the existing native plugin overflow before Display settings, which
remains visible. The native Obsidian menu is untouched.

Focused automated verification: 43 tests passed in `tests/header-actions.test.ts` and `tests/view-opening.test.ts`, including actual Studio action definitions,
Display settings button binding, Markdown import/export callbacks and compact visibility/order. The Import placeholder reuses `MovableModal`; movement,
resizing, scrolling and native close behavior require host verification.

Rendered light/dark, Desktop/Mobile, narrow-pane overflow, touch targets and native menu placement remain pending. No screenshot or native runtime verification
is claimed for this change.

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

## Chapter actions F01/F02 — 2026-12-07

Chapter timestamps with valid YouTube media now have a separate, localized playback button; its click does not fold the chapter or open rename.
Disclosure-marker clicks fold immediately. Title clicks keep delayed folding and double-click/tap rename; summary Enter/Space and F2 remain available. No
source-writing behavior or window/dialog was added. Existing chapter-title write guards remain unchanged.

Focused event tests cover immediate disclosure, exclusion of embedded controls and disclosure double-click from rename, keyboard folding/F2, alongside existing
delayed-title/double-tap/selection/disposal coverage. `impeccable detect --json src/main.ts` returned `[]` (not visual acceptance).

Native smoke attempted in the demo vault after confirming no inline draft. Temporary main.js/styles.css replacement was backed up. The CLI plugin reload hung;
it was stopped and original installed files restored. No note content was edited. Current-build screenshots, real playback, light/dark rendering, 320 px
layouts, touch and screen-reader semantics remain **pending**. This slice is not fully visually verified.

Final automated gate: `npm run check` passed (exit 0): ESLint, formatting, 411 tests in 40 files, TypeScript and production build.

## Display scope F13 — 2026-12-07

The display dialog replaces the override toggle with an explicit native dropdown (Only this tab / Global settings). Its scope explanation describes immediate
application and global inheritance. The scope control stays mounted outside the scrolling/rerendered settings body. Retained overrides and existing saveSetting
boundaries are unchanged; quick side actions remain per-view. No new window/dialog or source write is introduced.

`npm run check` passed with 411 tests in 40 files, lint, formatting, TypeScript and production build, including the final scope flex-shrink adjustment. The
focused existing display override tests cover inheritance and retained inactive values; no new storage behavior was added. Native demo-vault CLI reload
succeeded, but calling openDisplaySettings did not expose a mounted modal in DOM or screenshots. Captured workspace screenshots were inspected and do not
establish this dialog's visual correctness. Light/dark, narrow/short, keyboard interaction, dropdown focus retention, move/resize and scrolling acceptance
remain pending. Test files installed for the attempt were backed up and restored; no transcript content was edited.

### F13 feedback correction — native toggle

The separate scope panel/dropdown was rejected in user feedback. Replaced with a native Only this tab toggle as the first setting in the shared scroll area,
without a scope frame or nested scrollbar. Its description names local/global consequences. The toggle stays mounted while the settings body rerenders. No
storage semantics, dialog movement or resizing behavior changed. The separate scope-panel CSS and dropdown were removed.

`npm run check` passed: 411 tests / 40 files, ESLint, Prettier, TypeScript and build. No new branching/storage behavior was introduced; existing override
inheritance and retention tests remain unchanged. Review found no additional abstraction needed for the native-control replacement. The demo-vault build
reloaded, but the attempted dialog opening (including deferred invocation) again produced no visible modal. Inspected screenshot `/tmp/ts-f13-toggle.png` shows
only the workspace; it is not dialog evidence. Visual/theme/narrow/movement/resizing/keyboard acceptance remains pending. Temporary installed build files were
restored; no transcript content was changed.

### F13 toggle alignment correction

The scope setting uses a scoped two-column grid: label and native toggle share the first row; the explanation spans the second row. Description length cannot
push the toggle onto another row. No behavior changed. Native rendered light/dark/narrow verification remains pending; no screenshot acceptance is claimed.

### F13 repeated scope-switch regression

Fixed accumulated timestamp cards and footer actions after repeated scope changes. Both were still appended to the outer content element while only the new
settings body was cleared. All rerendered sections and footer now belong to that cleared body; the scope control remains mounted once.
`tests/display-settings-dialog.test.ts` exercises the real dialog render with host-control stubs and six alternating scope changes, asserting five cards, one
footer and one scope control after each change. The regression was reproduced by temporarily restoring the old parent targets: the new test failed (card count 6
instead of 5); the fix restores a passing test. This test does not establish native rendering or interaction accessibility.

Final regression gate: `npm run check` passed — 412 tests in 41 files, lint, formatting, TypeScript and production build. Scoped simplification review found no
additional changes needed. Native visual acceptance remains separate and pending.

## F18 accidental Cancel recovery — 2026-12-08

Cancel closes the inline editor and retains the last changed canceled edit in view-local memory. Reopening the same file, exact source snapshot and target shows
an explicit Restore text / Delete draft offer. Original text remains the initial editor value; Restore only fills the textarea and never saves. Escape retains
the existing dirty-text confirmation; confirming discard clears matching recovery, not an unrelated fragment's recovery. Successful Save and view closure clear
the slot. No data enters plugin settings, workspace state or source Markdown. Segment, chapter and speaker inline editors share this flow; ambiguous chapter
starts do not offer recovery. A subsequent changed Cancel replaces the one recovery slot; this is not crash or restart recovery.

Focused tests cover Cancel text handoff, Escape confirmation refusal/acceptance, explicit restoration and deletion, no implicit write, pending-save guards,
retry after failure, exact file/revision/kind matching, unrelated Escape, repeated untouched Cancel, view closure and duplicate chapter times. `npm run check`
passed — 420 tests in 41 files, ESLint, Prettier, TypeScript and production build. Scoped Simplify review found and corrected unrelated-Escape clearing and
ambiguous-chapter recovery; no structural refactor was needed. `impeccable detect --json src/proofreading/inline-editor.ts` returned `[]`, which is not
rendered-UI acceptance.

No new dialog/window is introduced. Recovery uses native buttons and the existing wrapping inline action row; Escape uses the existing native confirmation.
Playwright/js_repl remains unavailable in this session, and previous demo-vault CLI attempts did not expose mounted editing UI. Current-build light/dark,
narrow/touch, focus and native screen-reader checks remain pending. No native visual acceptance is claimed for the recovery offer.

## Export feedback F23–F25 — 2026-12-08

Copy now reports Copied only after clipboard success and provides a retry/create-file message on failure, independently of format diagnostics. Copy requests are
serialized and late completions after close do not update the old dialog. Create shows Creating and disables repeat submission plus destination fields. The
clicked directory and output are captured before async folder/file creation. Validation/conflict/write errors appear below destination inputs, connected through
aria-describedby and aria-invalid, without replacing fields or preview. Editing destination inputs clears the error. Existing create-only and source-path guards
remain; arbitrary filesystem exception text is not displayed. Closing stops further folder/file steps that have not begun.

`npm run check` passed — 426 tests in 41 files, ESLint, Prettier, TypeScript and production build. Eight export-layout tests cover copied/failure, concurrent
copy/create, pending-state controls, conflict correction, invalid paths, write failure and retry, preserved preview/input, ARIA association and late completion.
The scoped Simplify review found no further changes needed. `impeccable detect --json src/export/export-modal.ts` returned `[]` (not rendered acceptance).

No new window/dialog or split/movement/resize implementation is introduced. Existing divider pointer/keyboard disposal tests still pass. Native light/dark,
narrow dialog, movement/resizing/scroll reachability, focus and screen-reader acceptance remain pending. Playwright/js_repl is unavailable in this session;
previous CLI dialog mounting limitations remain unresolved. No current native screenshot or visual pass is claimed.

### Recovery offer layout correction — 2026-12-08

Recovery copy and its actions now share a wrapping flex row: text left, actions right, with a 12px gap above the textarea. Recovery actions have a dedicated
class instead of inheriting the editor footer's top margin. Long labels wrap; narrow widths move actions below the explanation without covering the input. No
recovery/save/cancel logic changed.

Rendered evidence: an isolated preview of the current InlineSegmentEditor was bundled with esbuild and injected into the disposable demo vault's DOM using
Obsidian CLI/CDP. Component lifecycle/icon/translation adapters were test doubles; visible EN/RU labels matched the production dictionaries. Current repository
CSS and native Obsidian styles were used. Captured and inspected 700px EN dark/light and 320px RU dark/light layouts. The 320px layout had no horizontal
overflow and a measured 12px gap between recovery actions and textarea. Screenshots: `/tmp/ts-recovery-wide-front.png`, `/tmp/ts-recovery-wide-light.png`,
`/tmp/ts-recovery-narrow-forced.png`, `/tmp/ts-recovery-narrow-light-final.png`. Early CLI snapshots were stale; forcing a CDP viewport redraw produced current
frames. This is isolated component rendering evidence, not full transcript-view or physical mobile acceptance. Temporary preview DOM/styles, viewport override
and theme class were restored after the check; no transcript or settings file was edited.

Final gate for this layout correction: `npm run check` passed (426 tests / 41 files, lint, formatting, TypeScript and build). Detector returned `[]` for the
inline editor. A CDP Enter-activation attempt left the preview unchanged, so keyboard integration is not marked passed; existing unit recovery tests pass.

### Recovery dismiss simplification — 2026-12-08

Removed Delete draft and its data-clearing callback. Recovery now offers one Restore action plus a native x icon with localized accessible name/tooltip. Dismiss
removes only the current suggestion and returns focus to the textarea. The retained canceled edit is unchanged and can be offered on next opening. The copy is
shortened in EN/RU. Pending-save and closed-editor guards apply to both recovery controls.

Updated the focused test to dismiss, reopen with the retained recovery and explicitly restore, asserting no write. Inspected isolated current-component previews
using the existing CLI/CDP harness at 700px EN/dark and 320px RU/light: `/tmp/ts-recovery-dismiss-wide.png` and `/tmp/ts-recovery-dismiss-narrow.png`. The icon
was cloned from the host's native lucide-x SVG by the test adapter. Text/actions stay above the textarea; no overlap was visible. Preview/theme/viewport changes
were cleaned up. These are component previews, not complete transcript-view or physical mobile acceptance.

`npm run check` passed for the dismiss simplification: 426 tests / 41 files, lint, formatting, TypeScript and build. Detector returned `[]`. Scoped review found
no source issue and strengthened the dismiss test to assert removal of the offer and restoration of textarea focus; all 12 inline-editor tests passed again.

## Side toolbar F07/F09 — 2026-12-08

The existing nine actions are grouped as playback (Play/Pause, Follow, Highlight), video placement (Pin, popout), display (speakers, timestamps, folding), then
Edit. Existing separators, native controls and internal toolbar scrolling are retained. Manual interruption of enabled Follow sets a transient reason and shows
one Continue following action above the shared viewport only with playing media and an active segment, outside inline editing. Explicit toolbar-off clears the
reason and does not show the prompt. Resume hides the prompt before measuring/revealing the active element, records the resulting scroll position (including a
bottom clamp), and returns focus to the viewport. It never seeks, changes playback or toggles highlight. The reason is not serialized and resets on
state/file/media changes and view close. Repeat manual events do not repeat layout saves or append controls.

`npm run check` passed — 430 tests in 41 files, lint, formatting, TypeScript and production build. Tests cover group order/separators, existing control routing,
manual vs explicit off, repeated pause events, visibility with paused/missing media and drafts, restored state, no playback mutation, and bottom-scroll clamp
not immediately interrupting resumed Follow. Scoped Simplify review found the clamp case; it was corrected and covered by regression. Detector returned `[]` for
main.ts; git diff --check passed.

Native render check: Obsidian 1.15.1, demo vault, production TranscriptView and a newly created synthetic fixture `__ts_f07_f09_qa_20261208.md` (retained). No
inline draft was open before testing. VideoSession was replaced in the test view with a minimal playing-state adapter; no YouTube iframe was mounted or playback
started. A DOM wheel event plus scroll movement exercised the actual registered interruption handler; native button.click exercised Resume and explicit Follow.
Observed Resume: follow true, prompt hidden, playing unchanged, viewport focused. Observed explicit off + subsequent wheel: follow false, no paused reason,
prompt hidden. The fixture's stored contents were compared with the original generated string and remained identical.

Captured and inspected `/tmp/ts-follow-loaded.png`, `/tmp/ts-follow-paused-dark.png`, `/tmp/ts-follow-narrow-light.png` and `/tmp/ts-follow-short-light.png`.
Wide/dark and 320px/light controls did not overlap the transcript or overflow horizontally. The actual short 320×200 content area retained a 117px transcript
viewport and a scrollable toolbar (184px client / 321px scroll height); the bottom Edit action was reachable by scrolling. The Russian resume label was set only
in the test view to check its width; production EN/RU keys are tested separately. Native testing preceded the final scroll-expectation guard; that last
nonvisual change is covered by the bottom-clamp unit regression.

A CDP physical-wheel request did not complete and its client was stopped; DOM input checks do not establish physical mouse/touch/keyboard acceptance. Live
YouTube, actual mobile devices and screen-reader checks remain pending. No window/dialog was added. Test view/theme/viewport changes were cleared and the
original installed plugin files restored/reloaded. Existing user transcripts were not edited. The audit remains a local untracked document as requested.

### F09 placement correction — below video overlay

User feedback rejected the separate row above video. Resume now floats over the transcript at the visible video's lower edge, with an 8px gap. A zero-height
sticky host is placed before media in flow, so it does not move text and can clamp inside the viewport even with oversized video. It passes pointer events
through except on the button and sits above sticky speaker labels. Unpinned scrolling tracks the visible video edge, falling back to the viewport top once video
scrolls out. A registered ResizeObserver observes media/viewport/button sizing; explicit video-height changes also recalculate immediately.

Scoped review caught an initial after-media sticky-host ordering that could defeat the viewport clamp; the final host precedes media. Tests cover pinned,
partially visible and scrolled-away unpinned, hidden and popout video, short viewport clamping and direct height updates. Existing Follow/media state rules
stay.

Native demo-vault TranscriptView screenshots inspected: `/tmp/ts-follow-overlay-wide-dark.png` (700px dark), `/tmp/ts-follow-below-video-narrow.png` (320px
light), `/tmp/ts-follow-oversized-final.png` (900px video area in a 356px viewport). Test video was a synthetic element with a playing-state adapter; no YouTube
loaded. Measured normal placement: video bottom 319.58px, button top 327.58px. Partial unpinned: video bottom 272px, button top 280px; scrolled-away fallback:
viewport 122px, button 130px. Oversized case: button bottom 470px within viewport bottom 478px. The observer's asynchronous delivery was inconclusive in the
background CLI session; explicit recalculation after a 166px video resize produced a 166px offset and 8px gap. Source fixture remained byte-identical. Temporary
native view/theme/viewport changes and installed build were restored. Physical input, actual YouTube and mobile acceptance remain pending.

Final overlay gate: `npm run check` passed — 431 tests in 41 files, lint, formatting, TypeScript and production build. Detector returned `[]`; git diff --check
passed.

## Follow hysteresis and automatic resumption — 2026-12-08

- `npm run check`: passed lint, formatting, 446 tests across 42 files, typecheck and production build.
- Added reading-zone boundary and long-fragment tests, plus manual-scroll transition coverage for quiet-time resumption, preserved enabled state, blocked
  interaction, changed active fragment and explicit disabling. Existing resume-action and programmatic-scroll tests pass.
- Impeccable detector returned no findings. Manual source review checked reuse, lifecycle cleanup, keyboard/pointer/touch input, retained localization and
  absence of new settings or windows. The existing action reserves space while hidden; reading-zone geometry excludes video, sticky speaker and action strip.
- Native Obsidian Desktop/Mobile, rendered screenshots, light/dark themes, narrow layouts, scrollbar and touch inertia calibration remain unverified: no
  connected runtime/browser tool was available. The task is not marked fully accepted; 10/20/80/90 percent thresholds and 400 ms quiet time need host trials.

### Follow playback positioning correction

Source review after reported bottom-edge sticking found duplicate pinned-video height accounting and a skipped follow attempt that was never retried for the
same active fragment. Reading bounds now share one geometry calculation. Playback moves a fragment reaching the lower 20% to the upper third, with trailing
space allowing the final fragment to reach that position. Oversized fragments remain stable while spanning the reading area. An automatically resumed fragment
keeps its position until the active fragment changes.

`npm run check` passed: 452 tests in 42 files, lint, format, typecheck and production build. Regression tests cover the scroll target, long fragments, combined
video/action/speaker occlusion and retrying the same active fragment. Manual simplification and UX source review performed; no new controls/settings. Native
visual acceptance remains pending. The running Obsidian has no configured CDP listener; system screenshot capture failed with “could not create image from
display”. No rendered Desktop/Mobile or theme/layout verification is claimed.

### Follow spacing correction

Removed the permanent action strip above the video and the artificial tail-space mechanism. The existing zero-height sticky action overlay does not contribute
to document height; a hidden action is excluded from reading bounds. Near the document end, native scroll limits apply rather than adding blank space. The
earlier reserved-strip and tail-space descriptions above are superseded by this correction. Rendered Obsidian Desktop/Mobile checks remain pending.

### Transcript trailing block spacing

Removed host bottom padding from the Studio content pane and trailing margins from the last chapter/chunk/rendered block. Interior paragraph spacing remains
unchanged. Native visual verification is still pending; this CSS adjustment does not establish the cause or size of the user-observed gap at runtime.

### Transcript leading spacing

Removed the Studio pane's host top padding and the transcript title's top margin. The title rule uses `first-of-type` because the zero-height sticky speaker
host may precede it. Interior heading and paragraph spacing is unchanged. Native visual checks remain pending.

### Scroll past end — 50% of the reading container

The earlier removal of artificial tail space is superseded by the explicit scroll-past-end feature request. A noninteractive CSS pseudo-element supplies half
the container reading height, excluding pinned inline video and the sticky speaker. No source Markdown, settings, controls or timed fragments are added. Resize,
display changes and sticky speaker layout update the CSS variable without assigning scroll position; unchanged dimensions do not rewrite it. Focused tests cover
container/video resizing, hidden/unpinned video, Follow disabled/suspended, preserved scrollTop and playback reaching the last segment end. The source review
checked separation from timing/projection, reuse of lifecycle cleanup and no extra dependencies. Native Desktop/Mobile and rendered light/dark/narrow
screenshots remain unverified: no connected debug runtime or screenshot capture is available in this session. The 50% value is not visually calibrated; native
scroll-range clamping still applies when resizing reduces the available range.

Validation for scroll past end: `npm run check` passed lint, formatting, 454 tests in 42 files, typecheck and production build. Impeccable detector returned no
findings.

## Annotation implementation in progress (2026-12-08)

The annotation playground has a source-preservation and fourteen-segment regression test. The reader recognizes Obsidian/HTML comments, inline and referenced
footnotes, and callouts with UTF-16 source spans. Inline footnote timestamps and speaker markers are masked during transcript parsing. Display preferences use
the existing global/local settings mechanism; the toolbar exposes modes and independent format filters. Derived rendering separates recognized comments,
footnote definitions and standalone callouts from speech. A shared native disclosure renderer provides initial markers and expanded content.

Pure source planners cover comment/inline-footnote creation, edits and deletion, shared-footnote edits and reference-only deletion, delimiter validation and
stale annotation checks. These planners are not yet connected to a user-facing annotation editor. Callout creation, managed metadata/precise anchors, marker
placement, preview interaction, annotation browser and the complete Follow integration remain unfinished. No production CRUD or visual acceptance is claimed.

Focused annotation tests cover CRLF, Unicode, repeated references, code exclusion, ambiguous definitions, source preservation, filter independence and local
edits. The annotation menu also opens a movable/resizable browser with chronological listing, content/context/speaker search, format filters, editing and
separate text-navigation/playback actions. The browser refreshes its data on source changes. Query behavior has focused tests; host navigation remains
unverified.

Callout type/title fields now serialize a readable quote envelope and preserve existing folding state. Focused editor host tests cover empty-save disabling,
format switches without text loss, retained failed-save drafts and retry. These mocked host tests do not establish visual or native modal behavior.

Selection annotation creation now captures validated quote/context metadata for all four formats. Pure tests cover repeated words, delimiter encoding,
read/reopen/delete and orphan detection after text removal or duplicate timestamps. DOM mapping is conservative and has not been verified in Obsidian.

Precisely anchored inline notes now receive native icon buttons beside the matching rendered quotation when mapping is unambiguous, with a segment fallback.
Buttons toggle the disclosure and expose expanded state; focused tests cover repeated-word placement and ambiguous-render fallback. Ordinary unmarked callouts
remain native Markdown in Hidden mode; only managed callouts participate in annotation filtering. Native marker/touch/keyboard verification remains open.

Transcript edits now reject deletion/detachment of previously anchored notes with a localized explanation; regression tests verify retained comments and quotes.
A Chrome CDP browser harness exercised the actual annotation renderer and plugin CSS with a deliberately limited Obsidian/Markdown/icon adapter. Screenshots
were captured and inspected at 1100px (light/dark) and 390px (dark): no horizontal overflow, readable wrapping and inline marker placement. Marker click toggled
disclosure and `aria-expanded`. Local evidence is in ignored `_exports/annotation-qa/`; the harness used a temporary isolated Chrome profile. This does not
verify native Obsidian rendering, editor/browser dialogs, touch, full Markdown, playback or Follow integration.

New editor-created notes now carry UUID/local-author/creation metadata; edits retain original and unknown fields while updating edited time. Duplicate UUIDs
block edits/deletion. Local identity and last format round-trip through existing plugin settings, with pure metadata tests and a plugin reload test.

Grouped comment markers, numbered footnotes and dotted text underlines are implemented. Desktop preview uses an auto-dismiss native popover with the shared
movement mechanism and CSS resize; mobile/older-host fallback uses MovableModal. Browser-shim checks exercised mouse opening, light/dark/390px bounds,
Escape/focus return, outside dismissal, drag (+50/+30px) and resize (360 to 400px). A narrow-width overflow was found, fixed with border-box sizing and
rechecked. Preview screenshots are in ignored `_exports/annotation-qa/preview-*.png`. Native mobile modal and provider/Follow integration remain unverified.

Repeated-save regression tests now cover inline footnote escaping, multiparagraph definitions and LF/CRLF continuation indentation. Speech edits also reject
silent removal of handwritten annotations. Browser entries resolve managed-callout time/speaker from metadata rather than placement; derived excerpts remove
metadata even when annotation spans cross parser blocks.

Multiple notes on one phrase now capture context excluding existing annotation spans. A repeated-create test checks that all three inline formats remain
attached. Add annotation is exposed through the command palette and toolbar menu for keyboard/touch access. View-handler tests cover focused-segment creation
and suspended Follow retaining media state after editor closure; these are mocked host checks. The implementation-preview user guide is in docs/ANNOTATIONS.md.

The latest full `npm run check` passed with 508 tests, lint, formatting, types and production build. No supported browser/JS REPL tool was available, and no
Obsidian debugging listener was found on the default loopback port 9222. Native Obsidian Desktop/Mobile screenshots, light/dark and narrow-layout checks,
playback stability and touch behavior remain unverified.

### Native Desktop annotation check — 2026-12-09

A separate Obsidian process used an isolated temporary user-data directory and disposable vault containing the built plugin and annotation playground. The
packaged bootstrap was 1.12.4; the isolated app updater downloaded its own 1.15.1 package before the tested session. The observed application title was Obsidian
1.15.1. CDP bound to 127.0.0.1:9334; no personal vault was opened or modified. The temporary profile's vault registry was prepared while that process was
stopped, avoiding an inaccessible macOS folder chooser; global Accessibility settings were not changed. Automation used DOM controls and Chromium input, not
private Obsidian runtime APIs.

Verified against the actual host:

- Opening the copied playground automatically rendered Studio with existing comments, footnotes and ordinary callouts.
- Selecting `opening` and invoking Add annotation through the native command palette retained the exact quote, timestamp and speaker.
- Save was disabled for empty content. Chromium text input entered a two-line draft; Save wrote one UUID/author/anchor envelope and one comment to Markdown.
- Marker preview showed the saved body and retained transcript scroll position; the anchor was resolved.
- Edit loaded the body, Cancel prompted for a dirty draft, canceling that confirmation retained text, and confirmed discard left the file unchanged.
- Editing retained the original author and one annotation envelope. Reloading the renderer restored the edited note and resolved anchor from Markdown.
- Explicit Delete prompted before writing. After confirmation the entire test file matched the original playground byte for byte.
- Actual editor and preview screenshots were captured in native light/dark CSS themes and inspected. Local files are
  `_exports/annotation-qa/native-editor-{light,dark}.png` and `native-preview-{light,dark}.png` (ignored evidence).

This supersedes earlier statements that no Desktop runtime was available for these particular cases. Native browser navigation, all formats through host CRUD,
dialog movement/resizing/narrow viewport behavior, active YouTube playback/Follow, and physical iOS/Android acceptance remain unverified. No full task
completion is claimed.

### Native format and dialog follow-up — 2026-12-09

The isolated Obsidian session found a managed-callout projection defect: metadata began in the preceding segment, so the callout did not satisfy its unknown
block's source-start filter. Projection now assigns the callout by its body start. A focused regression test covers this split-block placement. New callouts
also record ownership of their inserted trailing line break; deletion removes that break without changing original blank lines (LF/CRLF regression tests).

After rebuilding and reloading the copied plugin, native HTML comment, inline footnote and question-callout creation all wrote one metadata envelope. Each note
reopened with its expected content; deleting each restored the disposable playground byte for byte. The callout retained the selected `question` type and
`Native question` title. The editor now includes the stored quote when reopening a text-anchored note.

The actual callout editor moved by +35/+20px through its title and resized from 600 to 630px through the native resize affordance. At a 390×700 Desktop
viewport, the dialog remained within bounds and Save remained visible. Light/dark screenshots were captured and inspected at
`_exports/annotation-qa/native-callout-narrow-{light,dark}.png`. Confirmed discard preserved the source exactly. This viewport test does not establish physical
mobile or virtual-keyboard acceptance; long expanded-preview scrolling and active playback integration remain open.

The full `npm run check` after these fixes passed: 511 tests, lint, formatting, types and production build.

### Native browser and long-content follow-up — 2026-12-09

Browse annotations is available through the command palette. In isolated native Obsidian, the playground listed ten managed/inline annotations; searching
`deadline` returned three entries, narrowing to HTML or footnotes returned one each, and an unmatched query displayed the empty state. The browser remained
within 1024×800 and 390×800 viewports and its content scrolled. Go to text closed the browser and moved transcript scroll from 0 to 1296.5 without creating an
iframe or changing source. Native light/dark/narrow screenshots were inspected. Metadata/action spacing found on the narrow capture was fixed and recaptured at
`_exports/annotation-qa/native-browser-{light,dark,narrow-dark}.png`. Notes without a media provider show time as text rather than an inactive play button.

The real annotation editor displayed a forty-line callout preview at 390×700. The dialog stayed within bounds, long content scrolled and Save/Cancel stayed
visible; confirmed cancellation left source unchanged. Inspected screenshots are `_exports/annotation-qa/native-long-preview-{light,dark}.png`.

Saved display-profile parsing now retains validated annotation mode and all four format filters; a round-trip regression test covers these fields. The latest
full `npm run check` passed with 512 tests, lint, formatting, types and production build. Real provider/Follow integration, more complex formatted selection
mapping and physical mobile/virtual-keyboard verification remain open.

### Formatted selection follow-up — 2026-12-09

A conservative inline Markdown map handles emphasis, highlights, inline links and aliased wiki-links only when its normalized output agrees with the actual
rendered text. Stored anchors keep the exact source quote plus optional visible `displayQuote`. Partial link selections use a separate insertion offset after
the entire link, preserving link syntax. Pure regressions cover formatting, repeated phrases, link placement, anchor recovery and byte-exact deletion.

The isolated native Obsidian session selected `bold and italic` across strong/emphasis DOM nodes. Add annotation retained that visible quote, saved without
changing the strong/emphasis text, placed the marker at the selected phrase and underlined three text-node portions. Preview and reopened editor showed the
visible quote, and Delete restored the original formatted transcript exactly. The actual screenshot was inspected at
`_exports/annotation-qa/native-formatted-selection.png`. Native partial-link behavior and unsupported code selections still need host acceptance; no universal
Markdown mapping is claimed. The latest full `npm run check` passed with 519 tests, lint, formatting, types and production build.

## Inline annotation marker and compact preview — 2026-12-10

macOS, Node 25.8.1/npm 11.11.0, working tree based on `81d6396` with pre-existing uncommitted annotation and other changes. Segment fallback markers now append
inside the final speech paragraph; joined-paragraph CSS tolerates annotation siblings and hidden disclosure blocks explicitly stay out of layout. Preview
removes its visible title, repeated quote and text action buttons, retaining rendered note content, an accessible close icon and a pencil per note. The existing
drag, keyboard movement, resize and lifecycle mechanisms remain. Native fallback dialogs retain an accessible name without a visible header.

Focused regressions passed: 3 tests covering exact second-occurrence placement, conservative mapping fallback and inline segment fallback placement with hidden
expanded content. `npm run check` passed lint, formatting, 521 tests in 56 files, TypeScript and production build. Simplify single-pass review found the missing
accessible fallback dialog name; it was restored. No other simplification changes were required. Impeccable's mechanical detector returned no findings.

An isolated headless Chromium harness exercised the production annotation renderer/preview with simulated Obsidian Component, DOM helpers, MarkdownRenderer and
icons. It verified inline placement, joined paragraph display, hidden disclosure, compact content, edit callback, close button, Escape, keyboard movement and
viewport bounds after resizing. Light/dark/375px screenshots were captured and inspected at `_exports/annotation-qa/compact-preview-{light,dark,narrow}.png`.
The harness used simple paragraph content and simulated theme variables; these captures do not establish full native Markdown/theme compatibility.

No Obsidian debugging listener was available on loopback port 9222 and `js_repl` was unavailable. No native Obsidian or physical mobile acceptance is claimed;
pointer drag/resize gestures, touch/soft keyboard, fallback modal rendering and real provider/Follow integration remain pending. No vault note was edited.

## Native comment format and physical positioning — 2026-12-10

macOS, Node 25.8.1/npm 11.11.0, working tree based on `81d6396` with existing uncommitted annotation/UI work. New comments use native %% storage, optional
prefix author/date fields and ts:N ranges. New creation no longer emits HTML/JSON metadata or UUIDs. Legacy creation fixtures were separated from the production
writer so reader/edit/delete compatibility regressions still exercise historical envelopes independently. No document migration runs.

`npm run check` passed: ESLint, Prettier, 555 tests in 57 files, TypeScript and production build. Native-format regressions cover the requested prefix forms,
literal -- handling, quoted authors, date preservation, Unicode, exact positions, highlights, repeated text, co-located notes, Markdown/entity/whitespace
mapping, range rebasing, malformed ranges and unsafe insertion refusal. The first full run found a storage patch property named text being mistaken for a UI
literal by the i18n audit; renaming that internal property to replacement resolved it without suppressing the audit. Simplify single-pass review found highlight
greediness, unchanged token rewriting, ambiguous separator detection, whitespace/Markdown mapping and enabled code-interior positions; focused regressions now
protect the fixes. The mechanical Impeccable detector returned no findings. No new dependencies were installed.

An isolated Obsidian instance used a new temporary vault and separate user-data profile, with a debugging listener confirmed on 127.0.0.1:9237 only. The initial
app was 1.12.4; its normal updater installed 1.15.1 in that isolated profile before the main acceptance run (installer/Electron 1.12.4). Tests exercised the
real plugin and native renderer through a local Playwright/CDP script because js_repl was unavailable. No existing user vault or source note was modified.

Observed in Obsidian 1.15.1:

- Right-click creation inserted `i%%Cursor note%%s` at the actual click, with no JSON/author/date by default.
- Start/end menu actions inserted at the matching segment boundaries. Selecting the second repeated word retained that occurrence through menu and editor focus.
- Two annotations at that range both persisted as ts:4 and displayed a grouped marker. Markdown/Studio reopening retained the range.
- Real plugin settings enabled a quoted author name and ISO datetime. Editing the comment body preserved every other source byte, including the creation time.
- Double-click inline speech editing changed word to long word and rebased both range tokens from 4 to 9 without changing note bodies.
- Native Markdown Reading rendered the source correctly with the plugin explicitly disabled through Community plugins. Metadata/comments stayed hidden and file
  bytes were unchanged by disabling/rendering.
- Light/dark and 390px desktop viewports were captured and inspected for the menu, editor, settings, markers and compact preview. Pointer dragging and CSS
  resize of the preview both changed its measured bounds. A narrow desktop viewport is not physical mobile acceptance.
- After the final full check, its production bundle was copied into the disabled test plugin and re-enabled. With author/date preferences off, selecting long
  word wrote exactly `%%ts:9 Final range%%`; existing notes reopened and grouped with the new note. Its actual screenshot was inspected.

Evidence:
`_exports/annotation-qa/native-simplified-{menu,editor,preview-light,preview-dark,preview-narrow-dark,menu-narrow-dark,settings-enabled,settings-dark, ranges-light,markdown-light,reopened,rebased-dark,without-plugin,final-bundle-dark}.png`
(local ignored artifacts). The temporary fixture and screenshots contain synthetic text only. The isolated app was stopped after verification; no plugin was
installed into the user's regular vault.

Limits: no physical iOS/Android, soft keyboard, screen reader, third-party theme or real provider/Follow run. Full dirty/stale/rename/delete/unload/Undo host
coverage remains pending. Source maps intentionally fail closed for unsupported entities/renderings; this does not establish universal Markdown equivalence.

## Annotation author and creation date — 2026-12-10

Author and creation date now render as a separate optional metadata row in opened and expanded comments. Desktop marker tooltips include bounded plain text for
at most two notes, with each body limited to 160 Unicode code points; opening the marker still renders the complete Markdown. Date-only values retain their
calendar day, date-times use `Intl.DateTimeFormat` with the current interface locale and user time zone, and the saved source spelling is available through the
date tooltip or a tap/click toggle. Native and legacy metadata share the same projection; storage and annotation bodies are unchanged.

Focused regressions cover author/date combinations, absent metadata, regional locales, explicit time zones, legacy creation metadata, Unicode truncation, group
bounds and saved-date toggling. `npm run check` passed with 569 tests in 59 files, ESLint, Prettier, TypeScript and the production build. Impeccable's
changed-file detector returned no findings. The popover now has an explicit viewport-relative maximum width so a manually resized preview cannot remain wider
than a narrowed workspace.

No current rendered host was available through the installed interactive UI tooling, so this pass does not claim new light/dark, native Desktop, physical
Mobile, touch or screen-reader acceptance. Those checks remain required before marking the corresponding release criteria complete.

## Inline annotation polish and multiline storage — 2026-12-10

New native comment bodies encode backslashes first and line breaks as `\n`, so paragraphs use `\n\n` while the complete `%%...%%` envelope remains on one
physical Markdown line. The reader decodes recognized escapes once; unknown escapes and old physical line breaks remain intact. Editing unchanged encoded text
is a no-op, changed text is encoded once, metadata/range spelling stays outside the body patch, and newly generated creation date-times omit fractional seconds.
Focused regressions cover line/paragraph breaks, literal backslashes, no double escaping, old physical multiline comments, editor text and date formatting.

Popover CSS now uses a compact metadata/action header, medium-weight author, smaller secondary date, content-driven height, bounded body scrolling and no resize
affordance. Edit and Close are adjacent; mouse opening does not programmatically focus Close, while keyboard opening retains focus. Inline markers use a smaller
borderless visual box with transparent extended hit areas and hover/active/expanded backgrounds. Expanded and popover bodies share smaller 1.5-line-height text,
preserved whitespace and long-word wrapping.

`npm run check` passed with 573 tests in 59 files, ESLint, Prettier, TypeScript and the production build. Impeccable's changed-file detector returned no
findings; the focused Web Interface Guidelines source review found no actionable violations. Simplify reviewers found no codec-specific reuse or efficiency
issue; broad pre-existing render/parser opportunities were left out of this scoped change.

An isolated headless Chrome fixture was prepared for short, long, multiline, metadata-free, Light/Dark and 1200/390 px states, but the installed macOS Chrome
process did not produce screenshots and remained held by its updater; the isolated processes and temporary profiles were removed. Playwright/js_repl was not
available. Therefore no new rendered screenshot, native Obsidian Desktop, physical Mobile, touch, focus-ring or marker line-box acceptance is claimed by this
pass.

## Cursor annotation word-boundary follow-up — 2026-12-10

A captured point inside a Unicode letter/mark/number word now advances to the end of that word before source insertion. Markdown closing syntax is included, so
clicking inside `**word**` writes the comment after the complete formatted word rather than inside its text or delimiters. Repeated words still use the clicked
occurrence; explicit segment boundaries and selected ranges are unchanged. Inline-code points continue to fail closed.

Focused tests cover a repeated formatted word, a Cyrillic word, the beginning of the first word and source output. `npm run check` passed with 573 tests in 59
files, ESLint, Prettier, TypeScript and the production build. Native pointer placement remains covered by the earlier host run only; this follow-up was not
rechecked in a live Obsidian instance.

## Annotation creation placement preview — 2026-12-10

Creation now carries one typed placement model from the invoking action through the dialog and writer. Focused regressions cover available positions, callout
Start/End filtering and fallback, bounded point/range excerpts, live dialog updates, LF/CRLF managed-callout creation and byte-exact deletion. The transcript
preview is DOM-only and its marker/highlight cleanup performs no source write or scroll.

`npm run check` passed with 581 tests in 60 files, ESLint, Prettier, TypeScript and the production build; `git diff --check` also passed. The scoped Simplify
review consolidated end-position calculation and placement validation, removed duplicate visible-text normalization and excerpt mapping, and limited transient
cleanup to elements created by the preview. Larger private-editor API and marker abstraction refactors were skipped to avoid widening this task.

No new native Obsidian screenshot or physical Mobile run was available for this pass. Light/Dark, narrow viewport, touch behavior and actual host focus/layout
therefore remain visually unverified; prior annotation UI evidence does not establish correctness for the new context and placement controls.

## Plain callout boundaries — 2026-12-11

New callouts use physical Markdown blocks without JSON anchors. Automated regressions cover LF/CRLF insertion at segment boundaries, reuse of existing
separators, adjacent independent callouts, stable separators across repeated edits, deletion preserving neighboring speech/paragraphs, legacy-envelope
compatibility and physical context in the annotation browser. Plain callouts now participate in Studio annotation projection and filters.

`npm run check`: passed (61 test files, 588 tests; lint, formatting, typecheck and production build).

Native Obsidian Reading View, Live Preview and rendered Studio visual checks remain pending. Automated source/projection tests do not establish native rendering
correctness. Deletion preserves unowned boundary whitespace rather than claiming byte-exact restoration of the pre-insertion source.

### Boundary follow-up — 2026-12-12

Saving unchanged legacy callout text now repairs missing block separators and remains stable on subsequent saves (LF/CRLF). Annotation-only projection chunks
discard separator-only Markdown; regressions cover 2, 4 and 8 surrounding line breaks without adding empty chunks or losing speech paragraphs. `npm run check`:
passed (61 files, 593 tests; lint, formatting, typecheck and build). Native Studio, Reading View and Live Preview visual acceptance remains pending: no
accessible automated Obsidian session or interactive browser tool was available. No native screenshot verification is claimed.

## Compact native callout rendering — 2026-12-12

Implemented a single native callout surface with view-local disclosure, no outer Callouts container/duplicate marker/edit button. Shared modes support Hidden,
Icons (`markers`), Compact and Expanded without migrating saved preferences. Compact keeps inline comments/footnotes as markers. Native Menu exposes Edit and
source-guarded confirmed Delete; touch/mobile CSS leaves the menu available. Existing Markdown fold flags are preserved in source.

`npm run check`: passed (62 files, 600 tests; lint, formatting, typecheck and production build). Focused tests use a simulated host renderer/DOM and cover
Compact toggle, keyboard toggle, Expanded overriding saved collapsed state without source writes, Icons preview, menu callbacks, Hidden controls and mode
validation/default preservation. Impeccable static detector returned no findings. Static checks and simulated controls are not native rendering evidence.

Pending native screenshots/inspection: Icons, Compact, locally expanded, Expanded, consecutive callout types, action menu and Mobile; also Light/Dark, narrow
panels, long titles, touch menu access, Markdown links/lists/tasks, and confirmation movement/resizing/scrolling. No interactive browser tool or accessible
automated Obsidian session was available, so no native screenshots or visual acceptance are claimed.

### Inline callout icons — 2026-12-12

In Icons mode, annotation-only callout chunks reuse the preceding segment host when immediately adjacent. The native icon is appended inside its final speech
paragraph and uses inline sizing, avoiding a separate chunk/line. Compact/Expanded retain block placement. Selection/caret/marker mapping excludes callout DOM
content. Regressions cover icon placement/preview, retained block placement and speech marker mapping in the presence of callout text. `npm run check` passed:
62 files, 604 tests, lint/formatting/typecheck/build. Static UI detector returned no findings. Native line wrapping and Desktop/Mobile visual checks remain
pending; simulated DOM tests do not establish rendered layout.

## Independent annotation density and segment grouping — 2026-12-12

Compact layout is a default-off boolean display preference, available in the existing annotation menu and Display settings, retained in global/view overrides
and saved profiles. Density-only changes update shared body CSS tokens immediately without remounting annotations, resetting local callout folding, writing
source or changing following state. No new visibility mode or storage format was added.

Expanded inline comments share one segment rule, sort by anchor position and retain independent metadata, markers and pencil/delete actions. Footnotes retain
document-wide numbering without a card. Callouts reuse their native surface and disclosure. Marker/row pointer and keyboard focus update only the note-local
row, marker and mapped range; mobile taps select/clear the relationship without scrolling. Icons/Compact reuse the existing preview without hidden cards.

`npm run check` passed: 63 files, 610 tests; lint, formatting, typecheck and production build. Focused regressions cover segment boundaries/ordering, individual
actions, absent metadata, footnote numbering, marker-row-range highlighting, mobile tap selection, validated/persisted density preferences and immediate
CSS-only application preserving Markdown and following. Interaction tests use a simulated DOM/host renderer. Impeccable static detector returned no findings.

Native visual acceptance and comparative screenshots remain pending: normal/compact short comments, multiple comments in one segment, absent metadata, multiline
content, callout task lists, footnotes, dense Expanded documents, narrow panels and Mobile, including Light/Dark themes. No accessible automated Obsidian
session or interactive browser tool was available; no native screenshots, rendered readability or device/theme results are claimed.

## Multiline annotation spacing — 2026-12-12

The shared annotation Markdown path removes duplicated renderer/CSS soft breaks without rewriting source. Anonymous Expanded rows omit the metadata header;
scoped normal/compact density uses 1.4 line-height and bounded paragraph gaps. Tests cover soft/hard breaks, paragraph separation, nested lists/tasks, code,
inline markup preservation, idempotence, hover newlines, anonymous/metadata headers and existing per-note grouping/actions.

`npm run check` passed: 64 files, 616 tests; lint, formatting, typecheck and production build. Static UI detector returned no findings.

Native Obsidian Desktop 1.12.4 was launched with an isolated temporary profile and demo vault using loopback debugging. Inspected Light/Dark, Normal/Compact,
420px narrow Desktop, editor preview and click popover. Three lines produce one paragraph and two DOM breaks in all three rendered surfaces. Blank lines retain
separate paragraphs, anonymous headers are absent and lists/tasks/links/emphasis remain visible. The Compact three-line row measured about 124.5px before and
56.7px after. Source fixture bytes were unchanged across display/editor checks.

See [comparison screenshots and provenance](screenshots/annotation-spacing-2026-12-12/README.md). The baseline is a documented isolated reconstruction of the
preceding uncommitted renderer/CSS, not a released binary. No screenshot pixels were modified. This evidence supersedes prior no-runtime statements only for the
states explicitly exercised here. Native Mobile and physical touch/keyboard behavior remain pending; a narrow Desktop capture does not establish them.

### Local annotation confirmations (2026-12-12)

Delete and Discard now share an editor-bounded confirmation layer, including deletion from transcript menus. Focused automated tests cover draft retention,
unchanged/reverted dismissal, discard without saving and deletion through the selected annotation callback. Source inspection found no remaining global
annotation delete/discard confirmation modal. Desktop/Mobile screenshots, Light/Dark, narrow panels, editor movement/resizing and top/bottom/left/right
placement checks remain pending for this change: this session has no js_repl runtime for Playwright Interactive. Earlier screenshots do not verify this layer.

### Footnote superscript styling (2026-12-12)

Local CSS overrides the shared icon-button geometry only for annotation markers containing `sup`: inherited transcript font, 0.75em number, raised position,
zero line height, no margins/padding or persistent decoration. The pseudo-element provides a 24px hit area (32px with a coarse pointer); hover/click handlers
remain intact. Both inline and reference footnotes retain their existing numbering and source mapping. Focused rendering coverage includes numbers 1–11 and
click registration. Native Obsidian comparison, Desktop/Mobile and Light/Dark visual inspection remain pending; no screenshots were captured for this change.

### Consistent annotation action buttons (2026-12-12)

In Compact/Expanded modes, callouts use the shared pencil/trash controls from expanded notes instead of the ellipsis menu. Markers mode renders only the note
icon, without action buttons. Both render through `annotations/actions.ts` and use native clickable-icon styling, accessible labels, keyboard activation and the
existing callbacks. Focused callout coverage verifies direct edit/delete actions without folding the note. Rendered Desktop/Mobile and Light/Dark inspection
remains pending; no runtime screenshots were captured in this session.

### Annotation editor icon controls (2026-12-12)

The existing editor now groups format icons on the left and supported placement icons on the right, with localized accessible labels, active states, disabled
cursor explanation and arrow/Home/End navigation. Callout placement remains restricted to the existing start/end writer contract. Context occupies one truncated
line. Existing format conversion restrictions remain enforced; creating HTML and converting existing annotations require further writer integration. No native
Obsidian, mobile keyboard, theme, movement/resize or screenshot acceptance is claimed for these changes. The supplied mockup was inspected; rendered runtime
verification remains pending.

### Adaptive annotation preview (2026-12-12)

Preview uses one split control with a native Obsidian layout menu. Replace is the default; Below renders live Markdown, and Side falls back to Replace below 640
px of editor width without changing the stored preference. Layout is validated and saved in plugin data, with no global settings control. Every editor opens
with Preview off. Shift-click opens/closes a temporary Below preview without persisting it. The textarea stays mounted; selection and scroll are restored after
Replace. Input starts at 96 px and grows to 320 px, subject to viewport CSS limits. Cancel precedes Save. Popover content resize preserves its current top where
viewport constraints allow; workspace scroll/resize still updates anchoring through the existing layout mechanism.

Focused tests cover preview toggling, selection/scroll restoration, live rendering, menu checkmarks, temporary override isolation, responsive fallback and
preference persistence/validation. Runtime visual verification remains pending: no Obsidian debug endpoint was available on the configured loopback port, and
the session has no js_repl tool. No screenshots, Desktop/Mobile, light/dark, keyboard visibility, movement/resize or rendered Markdown acceptance are claimed.

### Annotation Editor reference recovery (2026-12-13)

Rendered the production plugin in an isolated Obsidian Desktop 1.15.1 vault on macOS, using a loopback-only CDP connection (127.0.0.1:9223). The previous test
vault contained an older bundle; current `main.js` and `styles.css` were copied before the baseline. No js_repl tool was available, so existing CDP tooling was
used instead of Playwright Interactive. Fixture staging used the plugin view's editor entry point; functional checks used CDP mouse/keyboard input. User vaults
were not changed. Screenshots and detailed runtime logs are in the ignored `_exports/annotation-editor-review-2026-12-13/` directory; these artifacts are not
committed.

Inspected before/after screenshots against the supplied 500 px layout reference: Desktop Create/Edit Callout, colored Callout menu, Obsidian Comment, existing
HTML Comment, Footnote, Replace and Below previews, delete/discard confirmations, validation error, light/dark themes, 390 × 844 narrow viewport, 390 × 400
reduced height, and a dialog resized to 280 px. Native Desktop rendering passed these scoped checks. Narrow/reduced-height checks are Desktop viewport
emulation, not Obsidian Mobile or a real mobile keyboard. The reduced-height screenshot requires scrolling the editor content; the sticky footer remains
reachable.

Measured CSS geometry: modal 500 px, Type and Placement groups share a y coordinate, Callout selector/title share a y coordinate and are 36 px tall, content
starts at 140 px, preview controls are 28 px tall and inside content bounds, and Save aligns with the right edge. Zero Setting rows, zero-height hidden elements
and no horizontal overflow were observed. Fixed the hidden-options specificity defect found during this pass and re-rendered the affected formats. Native
movement shifted the dialog by 70 × 30 px; native resize changed its width from 500 to 580 px. Closing restored focus to the invoking Edit annotation action.

Functional runtime checks passed: type/title/body initialization; changing title immediately updates preview; `title` / `комент` preview has no delimiter error;
Replace hides the textarea and Below retains it; long input grows to 320 px and scrolls; preview round-trip retains selection 20–40 and scrollTop 120; invalid
comment closing delimiters disable Save; format switching retains text. A test Callout was saved with Ctrl+Enter, verified as `> [!note] QA saved title`
followed by `> комент`, reopened with the same fields, and explicitly deleted. Cmd+Enter during delete confirmation left the annotation/editor intact. Existing
custom types and write-failure draft/error retention are covered by focused unit tests rather than a forced native filesystem failure.

Automated gate: `npm run check` passed (64 files, 631 tests, ESLint, Prettier, TypeScript and production build). The Impeccable mechanical detector returned no
findings; source review used Web Design Guidelines and a manual review for reuse/readability. Tests do not establish acceptance on older Obsidian versions,
third-party themes, assistive technology or native Mobile. The previously reported title `N` / invalid-envelope combination did not reproduce with the current
bundle; validation and source-envelope checks were not weakened. No general parser repair is claimed from that observation.

### Direct Annotation Editor preview controls (2026-12-14)

Follow-up refinement uses the same isolated Obsidian Desktop 1.15.1 runtime and fixture vault as above. The eye/pencil directly switches editor/replacement
preview; the chevron directly toggles live preview below, with no layout menu or Shift-click behavior. Below hides the eye and exposes only the upward chevron;
collapse restores both controls. Existing stored preview-layout values remain readable for compatibility but no longer select the editor's actions.

Inspected the actual component before and after in light/dark, 1024 × 800, 390 × 844 and a 390 × 400 reduced Desktop viewport. Controls now stack vertically,
moving the eye rightward while leaving a separate gutter for the content scrollbar. Right text padding decreases from 76 to 54 px on Desktop and from 108 to 70
px in the narrow layout, reclaiming 22/38 px of text width. Modal bottom padding decreases from 20 to 12 px; the measured Footer-to-border gap decreases from 21
to 13 px. Narrow layouts preserve the safe-area inset. Preview below has full content width without the control gutter.

Runtime checks exercised eye → replacement → edit, replacement → below, below → collapse → eye, keyboard Enter on the chevron, live body/title updates, no menu
creation, actual hidden-eye bounds of zero, retained text/selection, and Footer reachability in the reduced-height viewport. Screenshot review found and
corrected the initial scrollbar/button proximity before the final captures. No source writes were made by preview; test drafts were discarded explicitly.

Focused editor tests now cover direct below toggling, the hidden-eye state, no menu semantics, keyboard-save guards, preserved selection/scroll, live rendering
and transition from replacement preview to below. `npm run check` passed (64 files, 631 tests, ESLint, Prettier, TypeScript and production build). Evidence is
in the ignored `_exports/annotation-editor-refinement-2026-12-14/` directory. Native Obsidian Mobile, its keyboard and third-party themes remain unverified;
narrow and reduced-height screenshots are Desktop emulation.

### Horizontal Callout placement icons (2026-12-14)

Callout Before/After now reuse the same `arrow-left-to-line` / `arrow-right-to-line` icons as other annotation types, as requested. Placement labels, allowed
positions and save behavior are unchanged. Inspected the actual Create Callout in isolated Obsidian Desktop 1.15.1 (light theme); DOM confirms both horizontal
Lucide icons. Screenshot: ignored `_exports/annotation-callout-arrows-2026-12-14/callout-arrows.png`. `npm run check` passed (64 files, 631 tests, lint, format,
typecheck and build). Native Mobile and additional themes were not re-tested for this icon-only change.

### Annotation core simplification (2026-12-14)

Applied the `code-simplifier` skill to the annotation work introduced by `b51b857`. Refined three core modules: reuse one parsed/validated document and
annotation list per write, share inline-footnote escaping and segment start/speaker checks, and express comment encoding, group-key precedence and range-offset
mapping without nested ternaries. Conflict, stale-target, envelope, source-boundary and post-write validation remain in place. Added grouping regressions for
segment anchors, independent footnotes, native point comments and unmanaged HTML comments.

A differential comparison against bundles built before the refactor matched all 16,733 results and exact error names/messages: creation (9,480), Callout
creation (5,760), editing (1,080), deletion (60), grouping (129), and range rebasing (224). Cases included LF/CRLF, metadata/literal comments, legacy anchors,
Unicode, escaped/shared footnotes, invalid headers, stale targets and source conflicts. This finite comparison supports behavior preservation; it is not an
exhaustive proof. Logs and the comparison script are in the ignored `_exports/annotation-simplifier-2026-12-14/` directory; generated comparison bundles were
temporary.

`npm run check` passed: 64 test files, 633 tests, ESLint, Prettier, TypeScript and production build. Source review was manual using the installed skill; no
review sub-agents were used. No UI, CSS, translations or persistence formats changed, and no new native Desktop/Mobile visual acceptance is claimed for this
core-only refactor. Existing unrelated instruction changes and draft documents were left outside the commit.

### Plain HTML comment creation (2026-12-14)

The existing Annotation Editor now enables HTML comments during creation and reuses the existing HTML serializer, delimiter validation and guarded source-write
boundary. The last saved HTML format is reused. Bodies retain literal text and document-style physical line breaks; no native header or JSON metadata is added.
Selected-text placement inserts after the selection without storing a range. Conversion of existing annotations remains disabled.

`npm run check` passed: 64 test files, 641 tests, ESLint, Prettier, TypeScript and production build. Focused regressions cover exact insertion/deletion,
LF/CRLF, literal backslashes and timestamps, absent metadata, HTML delimiter rejection, format-switch draft retention, placement and persisted format. A
combined Simplify reviewer found no changes needed. Impeccable's mechanical detector returned no findings.

Rendered the current production bundle in an isolated Obsidian Desktop 1.12.4 process on macOS with a disposable fixture vault and loopback-only CDP on
127.0.0.1:9223. No js_repl tool was available, so direct CDP tooling was used. Inspected screenshots of HTML creation in light/dark at 1024 x 800, Markdown
preview, invalid-delimiter feedback, reopened HTML editing, and a 390 x 400 Desktop viewport with the left sidebar collapsed, before/after editor scrolling. The
selected format is visible, content remains readable and footer actions stay reachable. Native input exercised format changes, text entry, save, reopen, edit
and confirmed deletion; deletion restored the fixture source byte-for-byte. Empty text and `--` disabled Save. A new editor retained HTML as its format.
Dragging moved the dialog by 50 x 20 px; native resizing changed width from 500 to 520 px. Screenshot evidence and local helper are in ignored
`_exports/html-comment-creation-2026-12-14/`. These scoped Desktop checks passed; native Mobile, its keyboard and third-party themes remain unverified. TS-005
remains open for its wider acceptance scope.

### Release scanner API compatibility fixes (2026-12-15)

Removed the reported source uses of `document.createElement`, `instanceOf`, `setWarning`, `caretRangeFromPoint` and `setDynamicTooltip` while retaining
`minAppVersion: 1.8.0`. The standalone player declares its loader in HTML and assigns the fixed YouTube API URL only after a validated handshake. Destructive
buttons use a version-guarded modern API with the native legacy class fallback; DOM checks use owner-window constructors. Caret hit-testing uses the standard
API or Range geometry with line-first distance and Unicode code-point boundaries. Video height remains visible in the localized setting description and updates
on change. The release-review skill now records these compatibility patterns and their required checks.

`npm run check` passed: 67 test files, 667 tests, zero ESLint warnings/errors, formatting, TypeScript and production build. `npm run build:player`, HTML
formatting and `git diff --check` also passed. One combined Simplify review found the trailing-whitespace caret issue; the correction and regression passed
subsequent checks. The UI detector reported no findings.

A Chrome 159 browser harness rendered the production confirmation component and stylesheet with a lightweight Obsidian API shim at 900×800 and 360×800 in
light/dark themes. Captured and inspected screenshots are in ignored `_exports/release-api-review/` (`light-legacy-900.png`, `light-legacy-360.png`,
`dark-modern-900.png`, `dark-modern-360.png`). Browser checks covered safe initial focus and cancellation, foreign-window focus restoration, 90 formatted,
wrapped, Unicode and RTL caret positions with the standard API disabled, trailing whitespace, and execution of the declared script only after a valid handshake.
The browser intercepted the provider response with a local stub; no live YouTube playback acceptance is claimed.

Visual acceptance remains **PARTIAL**: native Obsidian Desktop/Mobile, older WebKit, rendered video-height settings, and native popout toolbar/disclosure
behavior were not exercised. Check the height readout while dragging, destructive actions, focus cancellation and annotation placement in those hosts. No new
window/dialog was introduced; existing movement, resizing and scrolling mechanisms remain in place. The external community scanner was not rerun, and this entry
does not establish release readiness.

### Cross-window scanner follow-up (2026-12-15)

Replaced the two newly reported constructor checks with native DOM checks: XHTML namespace membership for confirmation focus/siblings, and a `details` selector
with the reflected `open` attribute for annotation disclosure ancestors. This avoids the scanner recommending deprecated `instanceOf()` while preserving the
1.8.0 minimum. The release-review skill now covers the conflicting recommendations. A regression covers foreign-realm focus, SVG exclusion and restoration of
both initially inert and non-inert siblings.

`npm run check` passed: 67 files, 668 tests, zero lint warnings/errors, formatting, typecheck and build. Focused source review found no further in-scope issues.
Chrome 159 browser checks passed for foreign-window and adopted-node focus restoration, HTML sibling inert handling, SVG exclusion and native disclosure
opening. The production confirmation component and stylesheet were rendered with the existing lightweight host shim; wide/light and narrow/dark screenshots were
captured and inspected in ignored `_exports/cross-window-review/`. No layout, labels, new windows or dialogs changed. Native Obsidian Desktop/Mobile and
external scanner verification remain outstanding; browser checks do not establish native host acceptance.

### Version 0.2.1 consistency gate (2026-12-15)

Completed the partial 0.2.1 metadata update: manifest and compatibility history now match package.json and both lockfile version entries, retaining the 1.8.0
minimum. `npm run check` now starts with `version:check`; the shared release validator also checks both lockfile entries and still accepts an explicit target.
The dev-release workflow validates/builds source before applying its temporary prerelease manifest override. Release documentation and the review skill require
checking the requested version explicitly rather than accepting matching files with the wrong target.

`node scripts/check-release.mjs 0.2.1` passed. `npm run check` passed: 67 files, 675 tests, lint, formatting, typecheck and production build. Added regressions
cover untagged validation, inconsistent package/manifest/lockfile/compatibility-map values and the wrong requested target. The workflow step order was reviewed
locally; GitHub Actions execution and publication were not performed. No application UI changed.
