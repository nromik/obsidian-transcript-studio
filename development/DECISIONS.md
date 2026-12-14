# Architectural decisions

This is the current decision register. Historical ADR IDs remain stable references; superseded prescriptions are not requirements.

| ADR  | Current decision and rationale                                                                                                                                                                                                                            |
| ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0001 | Markdown is authoritative; portable pure TypeScript and derived views prevent lock-in and duplicate content.                                                                                                                                              |
| 0002 | Boolean opt-in, public Properties APIs and native Markdown access remain. Companion-by-default was superseded by 0012.                                                                                                                                    |
| 0003 | Guard all writes against revision, dirty buffers, conflicts and stale lifecycle/path; never silently merge or overwrite.                                                                                                                                  |
| 0004 | Tolerant chapter input is separate from canonical storage. Preview normalization and nearest matches; one session-only revision-guarded undo avoids a history framework.                                                                                  |
| 0005 | Preserve entered chapter labels. Legacy YAML labels remain readable; current H2 headings carry labels without a parallel new YAML structure.                                                                                                              |
| 0006 | H2 chapter authority and minimal heading patches remain. Its v2 migration provisions were superseded by 0008.                                                                                                                                             |
| 0007 | One Input → Review chapter modal with fixed actions; validated preferences persist, pasted content and reports do not.                                                                                                                                    |
| 0008 | Single pre-release format v1; absent version means 1. No v1→v2 migration command. Legacy YAML is read-only fallback except explicit import/clear.                                                                                                         |
| 0009 | Unsupported/malformed documents remain readable with selectable diagnostics; unsafe transformations stay blocked.                                                                                                                                         |
| 0010 | YouTube playback is P0 after the view, an explicit exception to the original no-network scheduling. Official API only; no referrer spoofing or embedding bypass.                                                                                          |
| 0011 | Advance inline segment editing independently of full proofreading. Exact revision/source spans avoid persistent IDs; shared guards and native transactions preserve undo. Explicit closure may discard a draft; forced-close recovery remains unresolved. |
| 0012 | Same-leaf transitions with save barrier and draft veto replace companion defaults. Native explicit splits remain. Semantic context, pairs, history and recovery are incomplete.                                                                           |
| 0013 | Typed English keys, native Intl and fallback avoid a runtime i18n dependency. Russian and a persisted selector extend the initial English-only foundation; mounted-label refresh is incomplete.                                                           |

## Invariants

Use public host APIs, lifecycle-managed components and scoped CSS. No private prototype patches, raw untrusted HTML, eval, Node/Electron in portable core,
speculative abstraction or extra dependency. Never derive persistent segment identity from mutable text or timestamps alone. Unknown source and precision
survive. Local author identity is self-asserted, not authentication; blame is not original authorship. Preserve original author and never default to email.

All dialogs reuse existing movement, keyboard movement, resizing, viewport bounds and scrollable content; native windows retain host movement/resizing.

## Future workspace constraints

Semantic resume uses revision/spans then unambiguous contextual matches; approximate reading placement may use a surviving source-order neighbor, never
approximate write anchors. Do not add IDs to Markdown. Separate document, view, playback and global preferences. Disagreeing native buffers block writes.
Explicit pair links alone govern reuse; Scroll Sync is independent from Follow and never seeks media. Origin/generation guards prevent echo; coalesce manual
scroll per frame. Continuous sync must not repeatedly unfold chapters. Reading View semantic mapping requires a public-API spike; expose reduced support if
unavailable. Forced-close draft storage requires a privacy/retention decision before implementation. No drafts or transcript copies belong in plugin settings.

## Hosted iOS YouTube playback (2026-12-06)

User approved a project-owned HTTPS player hosted on this repository's GitHub Pages to address missing Referer in iOS WebView while retaining transcript
control. The page uses the official API, without spoofing or bypass, and is loaded only on explicit playback. A private MessageChannel carries only bounded
playback commands/state, the video ID and localized title; source notes remain local. Desktop/Android retain their direct integration. Deployment runs on
relevant main changes and supports manual dispatch; full iOS support still requires physical-device lifecycle acceptance. See
[deployment and boundary](YOUTUBE-PLAYER.md). This extends ADR 0010's playback exception.

On 2026-12-07 the user chose to remove experimental native Embed and its standalone PoC. Keep the hosted bridge as the iOS playback path, avoiding two
implementations and a user-facing experimental mode. Obsolete saved mode values are ignored; transcript files are unaffected.

## Accidental inline Cancel recovery (2026-12-08)

F18 user decision: Escape keeps the existing yes/no discard confirmation for dirty text. Cancel closes without a popup and retains only the last changed inline
edit in the current view's memory. Reopening the exact file/source/target offers Restore and a dismiss icon; dismissing only hides the offer until next opening,
preserving recovery; no automatic restoration or source write. This applies to segment text, chapter titles and speaker markers through the shared inline
editor. A later changed Cancel replaces the slot; successful Save, explicit discard, view closure or reload clears it. Source changes prevent offering an old
draft against shifted or unrelated anchors. No drafts enter plugin settings, workspace serialization, Markdown or disk. This extends ADR 0011 for accidental
cancellation only; forced-close and restart recovery remain unresolved.

## Native comment positioning (2026-12-10)

User decision: new comments use only Obsidian %% envelopes with optional ts:N, author and ISO creation-date prefix fields. Metadata is recognized only at the
start, with -- marking literal text. Native physical position is authoritative: explicit range, preceding highlight, then point. Do not create highlights for
ordinary selected ranges. No new UUID, authorId, quote/context, segment time, scope or version metadata is persisted. Standard footnotes remain supported.

Read/edit compatibility for prior HTML/JSON-managed annotations remains; no implicit migration or document-wide rewrite. Creation preferences default to no
author/date; edits preserve creation time. ts:N counts rendered Unicode code points with collapsed whitespace, not UTF-16 units or grapheme clusters. Invalid or
unsupported mappings remain points; source writes must never guess. Native transcript edits rebase affected lengths while retaining comment bodies.
