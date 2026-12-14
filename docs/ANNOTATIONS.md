# Annotations (implementation preview)

Annotations are stored in the transcript Markdown. The current implementation is under verification; native Obsidian Desktop/Mobile acceptance is not complete.
Use a disposable transcript copy when evaluating the new interactions.

## Read and display

Open the Annotations toolbar menu to choose Hidden, Icons (Markers), Compact or Expanded. Format filters are independent. Quick changes affect the current tab
through existing display overrides; Display settings also supports global defaults. Display changes never write Markdown. Ordinary callouts without Transcript
Studio metadata remain visible in Hidden mode.

Comments use a shared icon, footnotes use superscript numbers, and managed callouts retain their native Markdown presentation when expanded. Comments with one
resolved text target are grouped with a count. Precise text targets have a dotted underline; ambiguous rendered mappings retain a segment marker. In Markers
mode, a marker opens a preview: Desktop uses a movable/resizable popover; mobile and older hosts use the shared movable/resizable dialog. Escape or the close
button dismisses it; desktop outside clicks also dismiss it. The compact preview shows note content with a close icon and a pencil action for each note; its
empty top strip supports dragging and keyboard movement. Marker hover previews show a bounded plain-text excerpt with the available author and localized
creation date. Open and expanded comments retain the full Markdown body and show the same optional metadata separately from that body. Hovering a displayed date
reveals its saved value; tapping the date toggles between localized and saved forms. Comments without metadata add no empty metadata row or separator. Expanded
notes can be opened/collapsed separately.

## Add and edit

Right-click speech to choose At cursor, Start of segment, End of segment or Selected text. The selection option is enabled only when a usable selection exists;
At cursor requires a safely mapped click/caret and snaps a position inside a word to the end of that word. Positions are captured before opening the
menu/editor. Toolbar actions expose the same placements. The Add annotation command uses the selected range, a captured caret, or the segment end when neither
is available.

New comments use `%%Comment%%`; selected text uses `%%ts:N Comment%%` at its actual source position, without automatically inserting native highlights. An
existing immediately preceding `==highlight==` also supplies a range. Optional author and ISO creation-date settings live in plugin settings and default off.
The default author name is local, self-asserted text. New multiline comments encode editor line breaks as `\n` and backslashes as `\\`, keeping the complete
inline comment on one physical Markdown line. The preview and editor decode that storage spelling; existing physically multiline comments remain readable.
Editing a comment preserves its existing creation date.

Creation offers native comments, HTML comments, inline footnotes and plain Markdown callouts without JSON metadata. HTML comments use `<!--Comment-->` and
retain literal text and physical line breaks with the document's line endings. They store no author/date or `ts:N` range metadata; selected-text placement
inserts the comment immediately after the selection as a physical point. Text containing `--` is rejected. The last saved format is reused on the next creation.
Callouts are limited to Start/End of segment because their Markdown is block-level; blank lines separate adjacent blocks without duplicating existing
separators. Deletion preserves surrounding whitespace and speech paragraphs; comments and footnotes retain every available point/range position. The compact
editor shows one line of transcript context, time and speaker, followed by format and placement icons. Changing format or position updates a temporary
marker/highlight in the transcript without writing Markdown or scrolling. Callout type and optional title share one row; the type menu includes native
icons/colors and preserves existing custom types. Existing HTML comments and managed callouts remain editable with their original envelope and metadata; there
is no automatic migration.

Two icon controls sit vertically at the right edge of the content field. The eye replaces the editor with Markdown preview; the pencil returns to editing. The
chevron opens live preview below directly, without a menu. While the lower preview is open, only the upward chevron is shown; collapsing it restores both
controls. Each editor opens with preview off. Older saved layout preferences remain readable but do not change these direct actions. Returning from Replace
retains selection and scroll. Save uses the existing source-revision/dirty-editor guards; failure retains the draft and its error. Delete stays on the left,
Cancel/Save on the right. Delete and dirty dismissal confirm within the same action area; Enter and Cmd/Ctrl+Enter cannot accept a destructive confirmation.
Format changes retain entered text.

Use the pencil in a preview or Edit annotation in an expanded note to edit/delete. Standard footnote references edit their shared definition; deleting one
reference retains the definition and other references. The editor shows ordinary multiline text rather than storage escapes or metadata. Speech edits preserve
comment bodies and rebase native `ts:N` ranges. Unsupported source/render mappings remain points or disable precise creation, rather than binding to another
occurrence.

## Browse and playback

Browse annotations in the toolbar menu or command palette opens a searchable, movable/resizable dialog. Search includes the note, attached text and speaker;
format filtering is independent. Results sort by time. Go to text navigates the transcript without seeking; the time button starts playback separately. Orphan
warnings retain notes whose text was removed or became ambiguous. Resolve source conflicts explicitly; duplicate legacy annotation UUIDs block destructive
operations.

Annotation editing pauses automatic following through the existing Follow mechanism without stopping playback. Closing the editor restores its previous
following pause state. Native playback, scrolling, keyboard/touch and dialog acceptance remain unverified.

Metadata and recovery rules are documented in [Transcript format](TRANSCRIPT-FORMAT.md). No separate annotation database, account, network service or transcript
upload is introduced.

## Callout display

Callouts share the annotation display setting: Hidden removes them from the derived view; Icons (stored as `markers`, retaining existing preferences) uses the
existing click preview; Compact shows the native type icon and title with available time/author/date and expands each block locally; Expanded opens its Markdown
content immediately. Inline comments and footnotes keep their icon/marker behavior in Compact. The saved callout type, title and `+`/`-` fold flags never change
when switching display modes or toggling an individual block.

Callouts render as one native Obsidian callout, without an outer Callouts disclosure or duplicate edit button. The ellipsis menu provides Edit annotation and
confirmed Delete annotation. It appears on hover/focus on desktop and stays available on touch/mobile. Long titles truncate within the available row; full title
text remains in the native title tooltip. Native Desktop/Mobile, theme and narrow-panel visual acceptance remains pending.

## Annotation density and expanded comments

Compact layout is an independent checkbox in the annotation toolbar menu and Display settings. It uses the existing global/view override and saved-profile
mechanisms, defaults off and does not change visibility modes. Toggling density updates CSS immediately without remounting annotations, resetting local callout
disclosure or writing Markdown. Shared density tokens reduce spacing for comments, footnotes and native callouts while retaining touch targets.

Expanded inline comments for the same segment share one purple rule and sort by anchor position. Each keeps its own marker, optional author/date, content,
pencil action and confirmed deletion. Footnotes retain their reference number without a card; callouts retain their native surface and single disclosure. There
is no repeated Comments header or hidden expanded card in Icons/Compact modes. Existing click/hover previews remain in use for markers.

Hovering or keyboard focus links only the individual expanded row, marker and mapped range, without scrolling. On mobile, tap a row or its marker to select that
relationship; tap another to change it or the same one to clear it. Editing, deletion and links retain their independent actions. Visual grouping does not merge
stored annotations or modify anchors.

## Multiline text and spacing

Annotation Markdown uses the same rendering helper in Expanded, click popovers and editor preview. Single newlines become line breaks within a paragraph; blank
lines remain Markdown paragraph boundaries. Renderer formatting newlines following an existing `<br>` do not add another visual break. Lists, tasks, links and
code retain the renderer's structure. Plain-text hover tooltips preserve bounded line and paragraph breaks as well.

Anonymous Expanded comments place the comment icon, body and actions on one grid row rather than reserving a metadata header. Author/date headers appear only
when metadata exists. Both densities use 1.4 line-height and zero first/last paragraph margins; paragraph gaps are 6px normally and 4px in Compact layout. These
rules are scoped to annotation Markdown and do not restyle the rest of Obsidian. Native comparison evidence is linked from Verification.
