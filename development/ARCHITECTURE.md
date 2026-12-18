# Architecture

Use a single npm package and feature folders, not enterprise layering copied from Java/C#. Start with `src/main.ts` (composition root) and `src/core/time.ts`.
Add folders only when implementing a task.

Pure modules must not import Obsidian, DOM, filesystem, Node or network. UI orchestrates pure logic and host adapters. Host writes are centralized in
`src/source-write.ts`. Dependencies flow UI → features → core; no cycles. No DI framework, global event bus, repository abstractions, one-interface-per-class,
generic use-case factory, React or state library by default. Introduce small interface only for an actual external boundary, test seam or second implementation.
Keep a single view session, plain immutable snapshots where appropriate, explicit refresh. Use native Component lifecycle and registered events. Avoid shared
mutable global state. Keep source and derived projections separate. Prefer functions over classes except host lifecycle/stateful resources. Record architectural
decisions in [DECISIONS](DECISIONS.md). No private Obsidian APIs.

Write transaction: get latest editor content or vault snapshot → parse → compute minimal patches → check source revision and conflict markers → apply in one
transaction (open editor) or supported atomic vault process → reparse → update view. Never write via stale cached text. If another editor has dirty content,
defer to native editor or block. No silent merge or overwrite. Preserve unknown data and newline style; frontmatter changes may reserialize YAML via host API,
disclose if formatting changes. Chapter operations change only recognized heading lines; all other body spans must remain unchanged.

Properties integration uses public MetadataCache events and processFrontMatter commands. Same-leaf transitions and explicit native splits are described below.
Local tooling uses native Node scripts and .env; no runtime network dependency.

Chapter import separates pure preview/source-envelope patching in `src/chapters/chapters.ts` from the native modal/host YAML boundary. Applying uses public
Vault.process with source and editor checks (ADR 0003).

TranscriptView consumes the pure `src/views/projection.ts` projection. Manual folding is session-local; saved profiles use plugin data.json and the bound file
path is stored in workspace state. Each render owns a native child Component. Controls remain mounted across profile changes; renderer content is replaced with
revision guards. Display changes never write source; explicit inline text edits use the shared guarded host boundary (ADR 0011).

Format v1 chapters are parsed H2 source blocks in the existing transcript parser. One Chapter model feeds preview and view projection; YAML chapters are
read-only legacy fallback. All heading mutations use the same pure source patch planner and guarded native Vault.process boundary (ADR 0006).

Chapter management keeps form/review state inside its native Modal. The plugin owns validated dialog preferences in data.json and supplies them through small
callbacks; command and view entry points reuse one open method. Prepared source snapshots remain transient. Copy/report presentation is independent of chapter
planning (ADR 0007).

YouTube playback (ADR 0010) retains per-segment timing in paragraph projection. TranscriptView owns a lifecycle-managed VideoSession outside the rerendered
transcript body; profile changes reuse the player, while note/video changes dispose it. The official IFrame API loads only after a text playback action. Pure
media timing and URL validation live in `src/media/timing.ts`; player polling updates active DOM classes without rerendering Markdown. Manual transcript
scrolling gates automatic movement until 400 ms of quiet. The enabled Follow preference and session-only suspension are independent: active-fragment geometry
outside 10–90% suspends, and a completed manual return to 20–80% resumes without scrolling. Long fragments spanning the reading center remain readable.
Selection and editable controls block automation; playback changes alone cannot resume suspension. Continue following explicitly reveals the active fragment.
Host compatibility verification is pending in TS-010.

VideoSession owns one YoutubePlayer, mounted inline or in a native VideoView created with public Workspace.openPopoutLeaf. Per-view placement lives in workspace
state. Switching placement captures playback/audio state, disposes the old player, and starts a replacement in the chosen document. Generation checks reject
late window opens and callbacks. Both source-view and popout closure release the player; plugin unload stops playback and clears callbacks while leaving native
leaves and their layout to Obsidian. Audio controls belong to the native YouTube player; its volume/mute state is captured through the official API when
transferring placement.

Inline segment editing (ADR 0011) uses existing projection source offsets. `src/proofreading/segment-edit.ts` plans pure body-only replacements and reparses to
protect transcript structure. `src/proofreading/inline-editor.ts` owns the transient editor UI; drafts defer TranscriptView rerenders and pause follow
scrolling. `src/views/segment-actions.ts` separates delayed single-click playback from double-click/tap editing and registers disposal of pending actions.

`src/source-write.ts` now centralizes chapter/text source writes and open-buffer checks. Text edits use a minimal native editor transaction plus public save
when a clean Markdown editor is open, otherwise guarded Vault.process. The plugin checks captured revision/path/session and keeps one guarded text undo record.
No draft, duplicate transcript or review metadata is persisted. Each TranscriptView keeps one canceled inline edit in memory, keyed by file identity, exact
source snapshot and edit target. Cancel replaces the slot only for changed text; reopening offers explicit restoration. Dismiss hides the offer without clearing
the slot. Save, matching Escape discard or view closure clears recovery; it is never serialized to workspace/plugin data.

TranscriptView owns floating icon controls in a narrow side gutter. A shared scroll viewport holds the embedded media and rendered body; CSS sticky implements
Pin without moving the iframe. Follow/Highlight/Pin persist with per-view workspace state, independent of source. Inline editing gates scrolling without
changing Follow. CSS centers the toolbar in the stable contentEl independently of the scroll viewport, with bounded height and internal scrolling. A view-local
transient reason distinguishes manual-scroll interruption from explicit Follow-off. A native resume action floats in a zero-height sticky host before the media
host, positioned at the visible video edge and clamped inside the viewport. A lifecycle-managed ResizeObserver tracks media/viewport/button sizes; scroll
updates the edge for unpinned video. Hiding the action precedes revealing the active segment; the final scroll position suppresses layout-generated scroll.
Playback, highlighting and persisted state formats are unchanged. VideoSession reports automatic embedded restoration on popout closure or failed opening,
preserving playback state and the view's Pin choice.

The final Play/Pause action uses VideoSession and the official player playVideo/pauseVideo methods, with playback-state callbacks updating the toolbar. It adds
no polling timer or separate playback state in TranscriptView. Playback segment transitions clear stale edit selection without changing an open editor.

TS-020 initial unified-workspace slice: explicit and automatic opening now use same-leaf native setViewState transitions, with native side splits only for
explicit side actions. A per-leaf transition guard and weak per-file context retain native mode and Studio view state. Save native Markdown before replacement;
open inline editors veto replacement until Save/Cancel. Errors retain the editor or offer native fallback. This replaces companion-by-default opening from ADR
0002 for this slice; semantic context and forced-close recovery remain pending in TS-020.

TS-021: `views/header-actions.ts` creates only plugin-owned native header actions with theme-based group boundaries, responsive secondary-action menus, keyboard
access and lifecycle cleanup. `views/command-tooltip.ts` reads optional custom shortcuts through the public vault adapter on hover/focus. Vertical actions are
declarative and consume existing playback/view/display state. Quick display toggles write existing per-view overrides, never global defaults.

TS-023: TranscriptView stores video height/visibility in its workspace state and applies inline height via CSS. VideoSession.hide releases the provider using
its existing generation guard, captures position/audio and clears fragment intent. show remounts initialized sessions paused; explicit play/toggle reveals and
resumes. Hidden placement changes do not mount players. No new media adapter or settings store.

Timestamp appearance uses pure types/defaults and input validation in views/timestamp-appearance.ts, the existing numeric formatter in projection.ts, and one
host DOM renderer in views/timestamp-renderer.ts. Transcript parts retain their original timing plus derived display bounds for paragraph duration/range. Real
timestamp labels and the transient settings preview share that renderer; chapter callers request absolute presentation. New appearance preferences flow through
the existing display settings reader, global updates and partial local overrides. No source writes or new settings store are involved.

Internationalization lives in `src/i18n` (ADR 0013). English is the canonical source; keys and interpolation parameters are derived from its dictionary. All
plugin-owned user-facing text uses typed `t()`, including validation errors and reports. The pure translator uses native Intl plural rules and falls back to
English with English plural rules when a translation is missing. No runtime dependency is added. Shared option labels resolve at render time.

`main.ts` initializes the locale through the public Obsidian `getLanguage()` adapter before registering UI. Its availability guard retains Obsidian 1.8.0
compatibility (the API is documented since 1.8.7). Locale changes update future translation calls immediately; mounted labels and command names have the refresh
limitations documented below. The global interface-language setting selects Auto or one of the eight bundled languages. English, Russian, German, French,
Spanish, Ukrainian, Japanese and Simplified Chinese are bundled production dictionaries; see CONTRIBUTING.md for language selection and refresh limitations.
Pseudolocalization is test-only. Source content, internal IDs and storage formats stay language-independent. New features must add English keys and use `t()`;
never hardcode user-facing strings or translate user-owned content.

Centralized local diagnostics lives in `src/diagnostics/diagnostics.ts`, owned by the plugin and passed into feature host boundaries. It keeps at most 100
sanitized in-memory event groups, with stable error families and bounded notification cleanup. Pure parsing and source-write guards remain authoritative; no
global host interception or network transport is installed. See ../docs/DIAGNOSTICS.md for privacy, recovery, Retry and lifecycle contracts and outstanding
native host verification.

Explicit bug/feature reporting uses the pure `support/report.ts` builder, a small callback-based delivery module and one native movable modal. Entry points
share the same preview and opt-in diagnostics. Only user-confirmed GitHub browser navigation leaves the plugin; the build may target a separate public feedback
repository. Stack collection stores numeric bundle locations only. See ../docs/DIAGNOSTICS.md.

## Speaker and timestamp operations

`src/speakers/rename.ts` plans marker-only rename patches; host orchestration uses the existing guarded write boundary. Flexible timestamp input is a reader
extension, not permission to normalize source.

## Diagnostics and reporting boundaries

The plugin owns `src/diagnostics/diagnostics.ts`, a portable TypeScript module with no host, filesystem, network or DOM dependencies. It installs no global
error listeners. Feature boundaries report errors locally; pure parser diagnostics retain their existing source-aware presentation.

Codes identify error families, never localized exception messages. Recovery is owned by callers: existing view transitions fall back to Markdown, media
placement can return inline, failed source writes retain drafts and revision guards, and failed settings writes do not poison the write queue. `run` contains
synchronous throws and asynchronous rejections for operations that can return no result. Source writes retain rejection semantics to prevent a caller from
treating failure as success.

### Bounded storage and privacy

A capped in-memory ring retains at most 100 event groups. Matching code/component occurrences within 30 seconds of the previous occurrence update a bounded
count and timestamp without another notice. After that quiet interval a new group is appended, evicting the oldest group when full. There is no log persistence,
console dumping or telemetry. Explicit report delivery is documented in the [user guide](../docs/DIAGNOSTICS.md#reports-and-github-handoff). Existing opt-in
media playback is unchanged; diagnostics makes no network requests.

Events contain only timestamp, code, fixed severity/category/component, count and a sanitized environment snapshot. Environment fields are plugin/Obsidian
numeric versions, desktop/mobile platform, fixed OS, known locale or `other`, reading/transcript display mode and youtube/none provider. Arbitrary properties
are discarded. Messages, raw stacks, causes and exception objects are never retained or serialized. Only up to ten numeric bundle line/column locations may
survive stack sanitization; these are opt-in for reports. No Markdown, filenames, speaker names, vault paths, media URLs, credentials or raw user agent are
collected. Snapshots copy both event and environment objects.

### UI and lifecycle

Significant errors show localized generic notices. Markdown validation uses warnings and existing review surfaces. Retry on render failures repeats derived
rendering only; source writes and exports are never automatically repeated. Existing Save/Preview actions remain available after failures. No new window or
dialog is introduced by diagnostics itself; reporting uses the shared movable modal described in the
[user guide](../docs/DIAGNOSTICS.md#reports-and-github-handoff); existing modal movement, resizing and scrolling are preserved. Plugin unload clears events,
hides notices, removes Retry/report callbacks and prevents late reports/retries. Notification cleanup storage is also bounded to 100 entries.
Environment/notification adapter failures cannot escape the reporting boundary.

Reports use the pure support/report.ts builder, callback-based transport and native ReportModal. Diagnostics snapshots are captured on opening. The builder
revalidates sanitized numeric bundle locations; report descriptions are user-owned text. The report and log viewer reuse movable/resizable modal layout,
viewport bounds and scrolling. User-facing sharing and privacy rules are owned by [Diagnostics](../docs/DIAGNOSTICS.md).

## Host compatibility audit

Based on the 2026-12-06 source/build audit; reassess when APIs or dependencies change. Workspace rendering uses registered ItemViews, public deferred-leaf
loading and MarkdownRenderer.render with a lifecycle Component. Editor writes use MarkdownView.editor offsets/transactions followed by public save; there is no
CodeMirror editor extension or direct runtime import. Settings use public Setting controls and plugin data. Popout cross-document rendering, dirty-buffer and
concurrent-file behavior require host checks; API availability is not runtime acceptance.

Retain **`minAppVersion: "1.8.0"`**. The highest mandatory API introduction identified is **1.7.2**, an early-access release; **1.7.4** is the corresponding
public-release candidate. These are theoretical compatibility bounds, not verified runtime minima. Lowering the existing minimum before Desktop and Mobile
verification would extend the support promise without evidence. No mandatory API newer than 1.8.0 was identified.

`manifest.json` declares plugin 0.1.0 / Obsidian 1.8.0, and `versions.json` maps 0.1.0 to 1.8.0. They agree and remain unchanged. Any future minimum change must
keep the release map consistent while preserving published historical mappings.

### Critical API dependencies

| API                            | Introduction | Effect                                                                                                                                           |
| ------------------------------ | ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| WorkspaceLeaf.loadIfDeferred   | 1.7.2        | Mandatory, unguarded in main.ts and media/video-session.ts; older hosts fail on view opening paths.                                              |
| getLanguage                    | 1.8.7        | Optional: typeof guard in i18n/obsidian.ts falls back to English. CommonJS bundling permits a missing export property. Does not raise the floor. |
| FileManager.processFrontMatter | 1.4.4        | Activation writes; below the floor.                                                                                                              |
| Vault.createFolder             | 1.4.0        | Export folder creation; below the floor.                                                                                                         |
| UI component setDisabled       | 1.2.3        | Settings controls; below the floor.                                                                                                              |
| Vault.process                  | 1.1.0        | Guarded source updates; below the floor.                                                                                                         |
| Workspace.openPopoutLeaf       | 0.15.4       | Desktop media window; mobile UI restricts window placement.                                                                                      |

### Runtime dependencies

package.json has development dependencies only. Obsidian and CodeMirror/Lezer are externalized; no Node/Electron runtime import is needed by the source.
Node >=22 is a build-tool requirement, not a host requirement. Browser bundle targets ES2022; esbuild does not polyfill browser APIs. Native Intl, clipboard,
DOM observers, pointer handling and iframe capabilities need verification on old mobile OS/WebView combinations. Installing a newer Obsidian app alone cannot
establish a universal mobile OS floor.

### Audit evidence

The audit resolved source member references, including inherited members and DOM augmentations, against the installed official `obsidian.d.ts` using the
TypeScript compiler, then compared critical introductions with the official changelog. Type-only interfaces impose no runtime requirement. Declaration
availability alone cannot prove historical host behavior, and unannotated members provide no explicit introduction version. The exhaustive member inventory is
intentionally omitted from this maintained summary.

- [Official API declarations](https://github.com/obsidianmd/obsidian-api/blob/master/obsidian.d.ts)
- [Official API changelog](https://github.com/obsidianmd/obsidian-api/blob/master/CHANGELOG.md): selective, so absence is not introduction evidence; confirms
  deferred leaves in 1.7.2, public availability in 1.7.4, and `getLanguage()` in 1.8.7.
- [1.7.2 release notes](https://obsidian.md/changelog/2024-09-19-desktop-v1.7.2/)
- [1.8.7 release notes](https://obsidian.md/changelog/2025-02-18-desktop-v1.8.7/)

Runtime results and remaining checks belong to [VERIFICATION](VERIFICATION.md); user-facing version/platform policy belongs to
[Compatibility](../docs/COMPATIBILITY.md).

## Parser source contract

The pure parser returns raw frontmatter and contiguous source blocks using UTF-16 offsets (end exclusive). It does not decode YAML; host integration should
supply semantic metadata through public Obsidian APIs. Segment body spans retain whitespace; paragraph numbers advance after a blank separator or speaker
boundary. Diagnostics preserve malformed source and do not authorize automatic corrections.

The iOS YouTube adapter uses a [hosted HTTPS page](YOUTUBE-PLAYER.md) and private MessageChannel to retain the session's playback contract while providing
YouTube a web Referer. The host adapter validates remote snapshots and the page validates playback commands. Desktop/Android keep the direct API path. The page
is a separate static build, with no Obsidian runtime dependency or transcript data. Pages publication and initial playback were reported successful by the user;
lifecycle and platform regression verification remain pending.

Scroll past end is a UI-only `::after` block on the transcript body. Its CSS variable is half the scroll viewport's client height after subtracting pinned
inline media and sticky speaker height. Existing resize/layout events and sticky speaker layout callbacks update it with an unchanged-value guard; they never
assign scrollTop. It is independent of Follow and is absent from projection, timing, editing and source persistence.

## Native annotation storage

The pure annotation reader supports native %% headers and legacy JSON anchors. Native ranges and DOM selection/caret capture share a conservative visible-text
source map; positions and derived text stay transient. The writer inserts native comments, plain HTML comments and footnotes at an explicit source offset,
without generating UUID or quote/context metadata. Plugin settings hold only opt-in author/date defaults. The existing source-write boundary still owns
revision/dirty-buffer protection. HTML bodies retain literal text and physical line breaks with no native prefix metadata; selected-text placement retains only
the insertion point after the selection. Native comment bodies encode backslashes and line breaks at the writer boundary and decode once at the reader boundary,
keeping new native comments on one physical line while accepting old physical line breaks. Speech editing rebases preserved native range tokens between
unchanged comment envelopes, with source structure checks after patching. Legacy anchor validation and guarded edits remain separate; there is no automatic
migration or alternate annotation store. Creation placement is a shared source-offset model used by the menu, editor preview and writer. The dialog derives
bounded visible-text excerpts and transient DOM markers from that model; cleanup unwraps only its own highlights and never writes or scrolls the source view.
Callout creation writes plain Markdown without JSON metadata, restricts insertion to segment Start/End, reuses blank-line boundaries, reparses the result and
rejects segment time/speaker changes. Legacy envelopes remain supported. Plain callouts use physical position for context and participate in annotation
projection; whitespace-only derived blocks do not produce chunks.

Callout rendering delegates Markdown to the host renderer and promotes its native callout element without an outer annotation disclosure. Its single title
controls view-local collapse state; a derived copy omits the saved fold flag, while source stays untouched. Shared `annotationMode` validation accepts `compact`
alongside existing values without changing defaults or migrating preferences. Icons reuse the annotation preview; Compact keeps ordinary comment/footnote
markers. Shared pencil/trash icon buttons route callout and expanded-note editing to AnnotationEditor and deletion through captured-source guards and the local
editor confirmation. Theme colors/icons come from the renderer's native callout attributes and Obsidian CSS variables.

Expanded comments use `expanded-view.ts` for visual segment grouping and anchor-position ordering, while source identities, source spans and guarded actions
remain independent. Footnote numbering still comes from the document-wide reference map. Bidirectional pointer/focus/touch highlighting uses note-local DOM
references; it does not scroll or mutate source. Icons/Compact continue to use the existing preview without constructing hidden expanded cards.
`annotationCompactLayout` is a validated boolean display preference, independent of annotation visibility and defaulting false. A density-only change updates
the body class and view state without remounting content or changing playback following. Existing profile and global/view override plumbing persists it.

`annotations/markdown.ts` delegates parsing to Obsidian MarkdownRenderer, then normalizes residual prose soft-break text nodes to DOM line breaks. It skips
code/math and block structure and avoids duplicate native `<br>` breaks; no Markdown is rewritten or reparsed by a custom grammar. Expanded, click preview,
editor preview and callouts share this path. Annotation-only CSS uses normal whitespace and scoped paragraph density, while anonymous expanded rows omit the
metadata header and use one icon/body/action grid row. Plain-text hover shortening preserves bounded newlines.

Annotation destructive confirmations share `annotations/confirmation.ts` and replace actions within AnnotationEditor's footer. Delete from transcript menus
opens the editor with that local confirmation; no annotation delete/discard action creates a second host Modal. The confirmation stays in the editor's scrolling
region, makes the replaced actions inert and restores focus on cancellation. Source deletion still uses the captured note and guarded writer.
