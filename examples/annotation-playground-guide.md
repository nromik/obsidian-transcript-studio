# Annotation Playground guide

Copy [annotation-playground.md](annotation-playground.md) into a disposable Obsidian vault with Transcript Studio enabled. Open the note with the existing
Transcript Studio action. No video or network connection is required. Switch to native Markdown source/reading mode to inspect hidden comments and footnotes.
The example is test content only; it adds no production command, setting or annotation persistence.

| Range       | Scenario                                                                 |
| ----------- | ------------------------------------------------------------------------ |
| 00:00–00:08 | Unannotated baseline                                                     |
| 00:08–00:16 | Word target, short Obsidian comment                                      |
| 00:16–00:24 | Phrase target, HTML comment                                              |
| 00:24–00:34 | Whole segment, multiline Obsidian comment                                |
| 00:34–00:44 | Three comments on one phrase: Obsidian, HTML and ordinary footnote       |
| 00:44–00:54 | Ordinary and inline footnotes                                            |
| 00:54–01:08 | Long inline footnote                                                     |
| 01:08–01:20 | Long multiline HTML comment                                              |
| 01:20–01:28 | Unannotated middle segment                                               |
| 01:28–01:38 | Note callout, segment target                                             |
| 01:38–01:48 | Question and warning callouts, same phrase, multiline and paragraph body |
| 01:48–01:58 | Success callout, word target                                             |
| 01:58–02:10 | Collapsed tip callout, long comment                                      |
| 02:10–02:20 | Unannotated final segment                                                |

Targets are described in the sample text and callout titles; they are not machine-managed annotation anchors. Managed annotation CRUD remains future work
(TS-005). Hidden comments are intentionally invisible in reading mode. Callouts remain ordinary Markdown; their ranges do not create transcript segments.
Footnote rendering/navigation depends on the existing host renderer; this fixture does not implement a new annotation presentation.

For subsequent UX checks, compare native Markdown and Studio, segment and paragraph grouping, timestamp visibility, selection and existing inline editing.
Inspect light/dark themes and narrow panes; expand/collapse the tip and inspect long-content scrolling. Verify all 14 timed segments remain in source order and
that hidden comment content never becomes speech. Use a disposable copy for editing: the existing editor can save transcript changes.

Verification: fixture prepared against Transcript Markdown v1. Native Obsidian rendering, footnote navigation and Desktop/Mobile visual acceptance have not
been verified for this sample. No windows or dialogs are introduced.
