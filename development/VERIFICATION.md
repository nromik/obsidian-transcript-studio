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

### Video status spacing

Empty inline video status paragraphs no longer reserve space above the player. Loading, playback hints and errors keep their text with no top margin and the
standard small gap below. Playback and status transitions are unchanged. Rendered light/dark and Desktop/Mobile verification remains pending.

### Header toolbar reorganization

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
