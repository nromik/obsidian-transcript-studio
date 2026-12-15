# Changelog

All notable user-facing changes to Transcript Studio are documented here.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

## [0.2.0]

Cumulative changes since the 0.1.0 baseline. Prepared for release; publication date pending.

### Added

- Configurable transcript width using the Obsidian theme default, a custom width from 400 to 1400 px, or full width. Global defaults and per-view overrides
  share the same controls; width changes preserve mounted transcript content.
- Plain HTML comment creation in the Annotation Editor, with literal text and document-style line breaks, delimiter validation and reuse of the last saved
  format. Selected-text placement inserts after the selection without storing a range.

- Scroll past the last transcript fragment by half the reading viewport, with space adapting to the container, pinned video and sticky speaker independently of
  Follow.

- Follow now tolerates small scrolls, suspends outside the reading retention zone and resumes after a settled manual return to the active fragment. Temporary
  suspension preserves the enabled preference; the existing Continue following action stays outside document flow.

- Configured HTTPS player bridge for iOS YouTube playback, with a manually deployed GitHub Pages page and retained transcript controls. Deployment and native
  iPhone acceptance remain required. Error 153 now has a distinct diagnostic code.

### Changed

- Simplified Annotation Editor preview controls: the eye switches editor/preview, and the chevron directly opens or collapses live preview below without a menu.
  The eye is hidden while preview below is open. Stacked controls reclaim text width, and the dialog has less padding below its actions.

- Added an independent Compact layout checkbox for annotation density. Expanded comments share one segment rule, retain individual metadata/actions and link to
  their markers/ranges on hover, focus or mobile tap. Footnotes and native callouts share spacing tokens; density changes do not remount content or modify
  Markdown.

- Callouts use a single native disclosure without the outer Callouts container or duplicate edit button. A shared Compact mode shows a local expandable title;
  Icons and Expanded retain their respective preview/full-content behavior. Edit and confirmed Delete use a compact menu; saved display settings and Markdown
  fold flags are preserved.

- Native comments use Obsidian `%%...%%`, optional author/ISO date prefixes and `ts:N` ranges. Add at a captured click/caret, segment boundary or selection; a
  point inside a word is stored after that word, and speech edits adjust affected ranges. Multiline native bodies use escaped line breaks on one physical
  Markdown line and decode in previews/editors. Existing physically multiline and HTML/JSON-managed annotations remain readable/editable without automatic
  migration.
- Annotation creation now shows clean segment context and a live position preview in both the dialog and transcript. Formats share explicit Start/Cursor/End/
  Selection placement; callout creation is limited to safe Start/End block positions, writes plain Markdown without JSON anchors and reuses blank-line
  boundaries. Editing preserves block separation; deletion retains surrounding paragraphs and whitespace. Legacy metadata remains supported.

- Group side-toolbar actions by playback, video placement, display and editing. After manual scrolling interrupts Follow, offer Continue following while
  playback is active; explicitly disabling Follow does not show the action.

- Chapter timestamps with YouTube media are explicit playback buttons; disclosure clicks fold immediately while title double-click/F2 editing remains.
- Display settings clarify the current-tab scope and keep its toggle aligned with the label above the explanation.
- Inline Cancel retains the last changed edit in the current view's memory and offers explicit restoration on the same unchanged source. A dismiss icon hides
  the suggestion without deleting the draft. Escape retains its discard confirmation; closing the view clears recovery.
- Export confirms clipboard results, shows a disabled Creating state, and reports destination errors beside the fields while retaining inputs and preview.

- Group Studio header actions by chapter navigation, workspace views, import/export and display settings. Import opens a development notice; transcript-file
  import is not implemented.

### Fixed

- Rebuilt Annotation Editor spacing and compact Callout controls against the layout reference. Removed obsolete Setting-row styles, kept preview controls inside
  the content field, restored the Delete label, and confined confirmations to the footer. Fixed hidden Callout options occupying space, missing plain-callout
  context, and save errors disappearing when controls re-enabled. Added Callout field/preview regression coverage and keyboard save protection.

- Fixed doubled multiline annotation spacing caused by Markdown hard breaks combined with `pre-wrap`. Shared preview/Expanded rendering preserves single line
  breaks and paragraph boundaries; anonymous comments align their icon/actions with the first text line instead of a separate header. Tightened annotation-only
  paragraph and callout spacing.

- Corrected Follow positioning below pinned video, retried interrupted playback scrolls without adding scroll space around the document.

- Repeated display-scope changes no longer append duplicate timestamp cards and footer actions.
- Recovery actions wrap above the inline textarea without overlapping it on narrow layouts.
- Empty video-status messages no longer reserve space above the inline player.

### Known limitations

- Export is incomplete: TXT retains Markdown syntax; annotation inclusion/type controls and host-boundary acceptance remain pending.
- Workspace recovery and semantic position synchronization are incomplete.
- Open views/dialogs need reopening after language changes; command names refresh on plugin reload.
- Native Obsidian Desktop/Mobile checks remain pending for several features, including playback, dialog movement/resizing, small-screen scrolling, localization
  and support delivery. See [verification status](development/VERIFICATION.md) and [task details](development/BACKLOG.md).

## [0.1.0]

Initial implementation baseline.

### Added

- Markdown transcript reader with speaker markers, flexible timestamps, inline anchors and diagnostics. Unknown Markdown and source order are preserved;
  malformed documents remain readable with warnings.
- Reading, Transcript, Outline and Chapters views, custom saved profiles, paragraph/segment grouping, sentence joining, chapter navigation and folding.
- Per-note activation through Obsidian Properties, commands and file menus. Studio and native Markdown views switch within the same pane, with explicit actions
  to open a side pane.
- Chapter management with paste preview, tolerant time formats, exact or nearest matching, merge/replace, removal and undo. Chapters use native timestamped
  Markdown H2 headings; legacy YAML chapters remain readable and can be converted through explicit import. The transcript format remains version 1.
- Inline transcript text editing with save and undo, plus speaker renaming. Chapter and text writes reject stale source revisions.
- Synchronized YouTube playback with click-to-seek, active-text highlighting, follow scrolling, fragment playback and play/pause controls. Video can appear
  inline or in a separate window, with pinning, adjustable inline height and a paused controls-only layout.
- Floating transcript toolbar, grouped header actions and overflow menus for narrow panes.
- Global and per-view display settings for timestamps, typography, colors, speaker appearance and sticky speaker headers. Display changes leave source notes
  unchanged.
- Markdown, TXT, JSON and YouTube chapter export previews, Media Extended links, chapter selection and output options. Copy and create-new-note actions use the
  preview result and refuse to overwrite existing files. Export settings and live preview appear side by side with an adjustable divider.
- Movable, resizable dialogs with viewport bounds and scrollable content.
- Bundled English and Russian interfaces, English fallback and a global Auto/English/Русский language preference.
- Local diagnostic logs and support reports with preview, copy/export, optional sanitized diagnostics and a user-confirmed GitHub browser handoff.
- Installation checks, local vault-link tooling, automated tests and CI/release tooling.
