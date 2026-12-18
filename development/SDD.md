# Product specification

Status: current implementation baseline, not a release-readiness claim. Transcript Studio 0.1.0 targets Obsidian Desktop first.

One Markdown file is authoritative. Studio views, profiles, diagnostics and exports are derived. No account, backend, transcription service or AI provider is
required. Core reading and editing work offline. Only explicit YouTube playback loads the official provider (on iOS via the configured project-owned HTTPS
player page); explicitly consented reporting opens GitHub in the browser. No automatic telemetry, issue submission or transcript upload is permitted.

## Implemented behavior

- Boolean `transcript-studio: true` opts a note into Studio. Unsupported versions remain readable through native Markdown fallback with selectable diagnostics;
  transformations are gated. Parser recognition alone does not activate ordinary notes.
- Parse flexible timestamps, speaker markers, paragraphs, chapters and unknown Markdown without rewriting input. Source order and exact precision survive.
- Chapter paste supports tolerant time extraction, exact or explicitly previewed nearest matching, adjustable tolerance, merge/replace and explicit sorting.
  Invalid, unmatched or ambiguous entries block apply. Preserve unassigned prefix. Input → Review uses one movable/resizable modal, fixed actions,
  selectable/copyable reports, retained Back input and validated preferences. Pasted text and prepared reports are not persisted.
- Reading, Transcript, Outline and Chapters profiles control grouping, timestamps, speakers and folding. Custom profiles persist locally. Global defaults and
  per-view overrides remain separate; quick controls change only the current view. Source content never changes through display options.
- Inline editing changes only segment text, with explicit Save/Cancel, F2, Cmd/Ctrl+Enter and Escape. Double-click/tap editing preserves single-click playback,
  links and selection. Blur does not save. Stale saves retain the draft. Cancel retains the last changed inline edit in view-local memory; reopening the same
  target against the exact same source offers explicit Restore / dismiss suggestion. Escape retains its dirty-text discard confirmation. Closing the view or
  plugin reload clears recovery; a later changed Cancel replaces it. Dismissing the suggestion only hides it until the next opening. Recovery never writes or
  persists source. Speaker rename targets an explicit marker or all matching markers, never ordinary headings.
- YouTube text click seeks continuously from segment start even with hidden timestamps. Active highlighting and follow are independent; manual scrolling outside
  the reading retention zone suspends following without disabling it. A settled manual return to the central reading area resumes without repositioning. A
  Continue following action floats below the visible video (or at the transcript top when no inline video is visible) after manual scrolling interrupts Follow
  while media is playing and an active segment exists; explicit Follow-off does not show it. Resuming only scrolls, never seeks or starts media. One session
  owns inline or native-popout playback. Height/visibility are per-view; hidden video is disposed and restored paused.
- Explicit and automatic Studio opening switch the current native leaf. Explicit side actions create native splits. Native Markdown is saved before replacement;
  open inline drafts veto switching. Returning to Studio does not autoplay. Full workspace recovery and synchronization are incomplete.
- MD/TXT/JSON, YouTube chapters and Media Extended exports share preview/output formatting and create-only destination guards. The dialog uses a saved snapshot;
  TXT still retains Markdown syntax. Invalid YouTube output carries diagnostics and is not claimed publication-ready. Export never writes source. Copy reports
  success/failure separately from format diagnostics. Create shows a disabled Creating state; destination fields are locked during creation, and path/write
  errors appear next to them with the preview and input values retained.
- Local diagnostics retain bounded sanitized events. Reports support offline copy/new-note export and separately consented GitHub browser handoff.
- English, Russian, German, French, Spanish, Ukrainian, Japanese and Simplified Chinese ship offline with a global language preference and English fallback.
  Mounted labels and commands have refresh limitations.

Native annotation creation uses `%%...%%`, optional author/ISO date prefixes and visible-character `ts:N` ranges. Plain HTML comment creation uses `<!--...-->`
at the selected physical point, without author/date or range metadata; selected text places it immediately after the selection. Click/caret, segment boundaries
and selected text supply physical insertion positions. Native highlights and standard footnotes are supported; old HTML/JSON-managed annotations remain
readable/editable without migration. New multiline native bodies use escaped line breaks on one physical source line; the UI decodes them, while existing
physically multiline comments remain readable. Speech edits rebase native ranges. Expanded inline comments share a visual segment rule while retaining
individual actions and marker/range relationships. An independent Compact layout preference updates shared annotation density immediately without source writes
or remounting content. The annotation browser, filters and compact preview exist; callouts use one native disclosure with shared Hidden/Icons/Compact/Expanded
modes and a compact action menu; native acceptance is recorded separately. The creation dialog shows clean segment context and a live source-placement preview.
Position changes update a temporary transcript marker/range without writing or scrolling. New callouts use plain Markdown with blank-line boundaries and
physical positioning, restricted to segment Start/End; comments and footnotes retain available cursor/range positions.

## Boundaries and contracts

Review status/search, completed plain-text exports, full workspace recovery, local media playback and validated mobile support are not claimed implemented. No
custom Git client, real-time collaboration, AI chat, proprietary source storage or implicit normalization is in scope.

The [format](../docs/TRANSCRIPT-FORMAT.md) defines source grammar. [Architecture](ARCHITECTURE.md) defines ownership and guarded writes;
[decisions](DECISIONS.md) records rationale. Only [backlog](BACKLOG.md) defines remaining delivery scope. [Verification](VERIFICATION.md) records evidence.

The transcript UI adds scroll-past-end space equal to half the viewport height remaining below pinned video and the sticky speaker. It is independent of Follow,
updates with layout, and does not create transcript fragments or modify source. Playback never targets the empty tail.

## Display and timestamp contract

Factory defaults, persisted global settings and validated sparse workspace-view overrides are distinct. Disabling overrides retains inactive values; quick
controls start fresh overrides when global mode was active. Reset one field or all to global; Make global merges only explicit overrides after confirmation.
Restore defaults confirms and preserves sibling overrides. Global refresh retains media and defers text rendering during drafts. Saved profile data remains
compatible, but the current Display settings UI does not provide profile management. Selected legacy profiles seed settings on migration.

Timestamp visibility is independent from Start/Range/Duration, format and chapter/paragraph/segment placement. Paragraph-only placement uses full paragraph
bounds once; combined paragraph/segment placement avoids doubling the first label. Chapter labels remain absolute. Hidden controls retain their values. Time
format supports h/hh, m/mm (total minutes without hours), s/ss and fractional f or SSS tokens, with legacy literals still readable. Fractions truncate; four
through seven f digits append zeros beyond source milliseconds. Invalid/incomplete input retains the last valid setting. Current new defaults use mm:ss, round
brackets and a timer before durations; stored formats survive upgrades. No separate milliseconds toggle controls the new appearance model.

Enclosures: none, round, square, curly, angle or independent custom opening/closing text preserving whitespace as text nodes. Duration markers: native icons, Δ,
D, none or custom text before/after the value. Chapter timestamps never have duration markers. Bold/Italic/Underline default off; a validated six-digit hex
color overrides muted theme text, and explicit empty local color overrides a colored global default. Reset to global removes the local field.

The settings preview starts collapsed per opening, retains disclosure state within that session, shares the real timestamp renderer and stores no inputs.
Minute/hour start/end input accepts milliseconds; invalid/negative/reversed bounds fail, equal bounds are valid. Reset gives 02:51 and 03:25. Cards group Video,
Layout, Timestamps, Speakers and Playback; complex controls stack at narrow widths. Duration marker choices support arrow/Home/End focus.

## Chapter and speaker interaction

Chapter disclosure-marker clicks toggle folding immediately; title clicks toggle after double-click discrimination. Enter/Space on the summary also folds. With
valid YouTube media, the visible chapter timestamp is a separate button that starts playback at the chapter start without folding. Without media it stays a
plain label. Double-click/tap on the title or F2 on the summary edits only the title through existing guarded editing, preserving timestamp spelling, closing
heading markers and line endings. Missing/duplicate/stale chapters block writes; legacy YAML headings route to Chapters. Only the explicit timestamp playback
button seeks media; title and disclosure clicks do not.

Explicit standalone speaker markers alone assign identity across chapter boundaries. Studio renders Minimal/Icon/Label/Avatar/Divider styles with global and
per-view appearance settings. Names and bold names default on; Show speaker name hides the complete presentation, retaining values. The speaker preview starts
collapsed. Speaker name double-click/tap/F2 or Enter/Space opens Cancel/Save/Save for all: current governing marker or every matching marker respectively.
Mentions, H3 headings, code, chapters and metadata remain unchanged; Unicode, whitespace and newline style survive. Errors retain drafts and native undo
applies.

Icon/avatar/dot editing and the speaker context menu open the existing movable/resizable color dialog. Validated individual hex colors persist by speaker name
in global display settings, overriding automatic/single colors. Reset removes the custom color. Targeted label updates do not reparse text or disturb playback.
The sticky speaker header defaults on, with global and per-view settings. Contiguous source-order runs ignore repeated same-speaker markers; folded runs are
excluded. A zero-height sticky host sits below pinned media; incoming headers push it out. Animation-frame/binary-search updates are independent of playback;
Follow reserves header height. Native editor decoration, document-scoped appearance/filtering/copy/statistics remain future work.

## Fragment editing target

TS-018 targets a fixed transient block selection: playing media finishes the block; paused media remains paused. Replay/temporary Loop use reliable segment ends
and the existing session/timer; unknown ends disable fragment controls. Closing clears loop/bounds; originally paused sessions return to their initial position,
originally playing sessions continue at the completed boundary after replay. Save errors retain text, Escape confirms discarding dirty text, Cancel offers
session-local last-edit recovery, and the textarea grows/shrinks with content and panel width. Implementation exists, but the full transition/race/host
acceptance remains open.

## Display scope selector

Display settings start with a native Only this tab toggle and a short immediate-application explanation in the same scroll area as the settings. There is no
separate scope panel or nested scope scrollbar. The toggle remains mounted when settings rerender. Global changes affect views inheriting the changed fields;
retained local overrides are preserved. Switching scope retains inactive overrides and does not copy them into global settings. The side toolbar continues to
change only the current view.

Transcript width is a display setting with global defaults and per-view overrides: Obsidian theme `--file-line-width` (700px fallback), custom 400–1400px in
50px steps (700px default), or full width. The shared text column includes sticky speakers and annotations; media and toolbar remain outside. Width changes
preserve mounted content and adjust the visible segment position. Native visual acceptance remains pending.
