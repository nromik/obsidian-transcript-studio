# Changelog

All notable user-facing changes to Transcript Studio are documented here, following [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

## [0.2.3]

### Added

- Offline German, French, Spanish, Ukrainian, Japanese and Simplified Chinese interface languages. Auto follows the Obsidian language; Traditional Chinese and
  unsupported languages stay on English.

## [0.2.2]

### Changed

- Document installation from the Obsidian community plugin directory, and state Obsidian 1.8.0 as the minimum.
- Describe comments and notes, and correct the structured transcript example so activation, video, chapters and speakers match the format.
- State that a separate video window is desktop-only, and that tutorial videos are not published yet.

## [0.2.1]

- Replace CSS features flagged by the older Obsidian scanner and remove `:has()` selectors while retaining annotation, display-settings and sticky-speaker
  behavior. Wrapped active text keeps its highlight with simpler line-edge decoration.
- Make dependency installation portable to public source reviewers, expose searchable settings on Obsidian 1.13+ with the legacy fallback, and fix remaining
  preview styling and DOM-helper scanner findings.
- Fix release validation errors, older-iOS regex compatibility and cross-window DOM/timer handling; preserve native workspace leaves while stopping playback on
  plugin unload.
- Update vulnerable development tooling and the Vitest Obsidian mock boundary; add provenance attestations before stable and development release publication.
- Document the unresolved direct YouTube API script trust boundary without changing playback architecture.

## [0.2.0]

Cumulative changes since 0.1.0. Prepared for release; publication date pending.

### Added

- Transcript width controls: theme default, custom 400–1400 px, or full width, with global defaults and per-view overrides.
- Plain HTML comment creation with delimiter validation, preserved text and line endings, and reuse of the last saved annotation format.
- Extra scrolling space after the last fragment, adapting to the viewport, pinned video and sticky speaker.
- Hosted HTTPS YouTube player bridge for iOS and a distinct error 153 diagnostic. Deployment and native iPhone acceptance remain required.

### Changed

- Native Obsidian comments support optional author/date metadata and selected-text ranges. Existing annotation formats remain readable and editable without
  automatic migration.
- Annotation creation shows segment context and a live placement preview. Comments and footnotes support Start, Cursor, End and Selection; block callouts use
  Start or End. Editing and deletion preserve surrounding Markdown.
- Annotation Editor previews use direct editor/preview and expand/collapse controls in a more compact layout.
- An independent Compact layout option controls annotation density. Callouts use native disclosure and a shared edit/delete menu.
- Follow tolerates small scrolls, pauses when scrolling away and resumes on return. Continue following appears after manual interruption while playback is
  active.
- Group toolbar and header actions by task. Hide Import from Studio and Markdown headers and overflow menus until transcript-file import is implemented.
- Chapter timestamps seek playback independently of folding; chapter titles retain double-click/F2 editing.
- Display settings clarify the current-tab scope. Inline Cancel offers recovery of the last edit while its source remains unchanged.
- Export reports copy/create results and retains inputs and preview after errors.

### Fixed

- Annotation Editor spacing, hidden Callout options, preview controls, Delete labeling, save-error visibility and keyboard save protection.
- Doubled multiline annotation spacing and misaligned comment actions; preserved line breaks, paragraphs and annotation-only spacing.
- Follow positioning below pinned video and interrupted playback scrolling.
- Duplicate display-setting cards, overlapping inline recovery actions and empty video-status spacing.

### Known limitations

- Export remains incomplete: TXT retains Markdown syntax; annotation controls and host-boundary acceptance are pending.
- Workspace recovery and semantic position synchronization remain incomplete.
- Open views/dialogs need reopening after language changes; command names refresh on plugin reload.
- Native Desktop/Mobile acceptance remains pending for several features, including playback, dialogs, narrow layouts, localization and support delivery. See
  [verification status](development/VERIFICATION.md) and [remaining tasks](development/BACKLOG.md).

## [0.1.0]

Initial implementation baseline.

### Added

- Markdown transcript reader with speakers, flexible timestamps, chapters and diagnostics, preserving unknown Markdown and source order.
- Reading, Transcript, Outline and Chapters views; saved profiles, grouping, sentence joining, navigation and folding.
- Per-note activation through Properties, commands and file menus, with same-pane and side-pane Markdown/Studio switching.
- Chapter management with preview, matching, merge/replace, removal, undo and explicit conversion of legacy YAML chapters to Markdown headings.
- Inline text editing, undo and speaker renaming with stale-source checks.
- Synchronized YouTube playback, seeking, highlighting, Follow and fragment playback, with inline/separate video, pinning and adjustable height.
- Floating toolbar, narrow-pane overflow and global/per-view display settings for timestamps, typography, colors and speakers.
- Markdown, TXT, JSON and YouTube chapter export previews, Media Extended links, clipboard copy and create-new-note actions that refuse overwrites.
- Movable, resizable dialogs; English/Russian interfaces with English fallback; local diagnostics and consented support-report delivery.
- Installation checks, vault-link tooling, automated tests and CI/release tooling.
