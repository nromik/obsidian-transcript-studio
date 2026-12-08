# Changelog

All notable user-facing changes to Transcript Studio are documented here.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

Changes collected for the first `0.1.0` release. No release date has been assigned.

### Fixed

- Corrected Follow positioning below pinned video, retried interrupted playback scrolls without adding scroll space around the document.

### Added

- Scroll past the last transcript fragment by half the reading viewport, with space adapting to the container, pinned video and sticky speaker independently of
  Follow.

- Follow now tolerates small scrolls, suspends outside the reading retention zone and resumes after a settled manual return to the active fragment. Temporary
  suspension preserves the enabled preference; the existing Continue following action stays outside document flow.

- Configured HTTPS player bridge for iOS YouTube playback, with a manually deployed GitHub Pages page and retained transcript controls. Deployment and native
  iPhone acceptance remain required. Error 153 now has a distinct diagnostic code.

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

### Changed

- Group side-toolbar actions by playback, video placement, display and editing. After manual scrolling interrupts Follow, offer Continue following while
  playback is active; explicitly disabling Follow does not show the action.

- Chapter timestamps with YouTube media are explicit playback buttons; disclosure clicks fold immediately while title double-click/F2 editing remains.
- Display settings clarify the current-tab scope and keep its toggle aligned with the label above the explanation.
- Inline Cancel retains the last changed edit in the current view's memory and offers explicit restoration on the same unchanged source. A dismiss icon hides
  the suggestion without deleting the draft. Escape retains its discard confirmation; closing the view clears recovery.
- Export confirms clipboard results, shows a disabled Creating state, and reports destination errors beside the fields while retaining inputs and preview.

### Fixed

- Repeated display-scope changes no longer append duplicate timestamp cards and footer actions.
- Recovery actions wrap above the inline textarea without overlapping it on narrow layouts.

### Known limitations

- Export is incomplete: TXT retains Markdown syntax; annotation inclusion/type controls and host-boundary acceptance remain pending.
- Workspace recovery and semantic position synchronization are incomplete.
- Open views/dialogs need reopening after language changes; command names refresh on plugin reload.
- Native Obsidian Desktop/Mobile checks remain pending for several features, including playback, dialog movement/resizing, small-screen scrolling, localization
  and support delivery. See [verification status](development/VERIFICATION.md) and [task details](development/BACKLOG.md).
