---
transcript-studio: true
transcript-format-version: 1
language: en
---

# Annotation Playground

## 00:00 Baseline and hidden comments

[speaker: Alex]

[00:00:00.000-00:00:08.000]
This opening segment has no annotations. Compare its spacing and selection with the annotated segments below.

[00:00:08.000-00:00:16.000]
The word precision%%Word comment: verify this term.%% needs a second listen.

[00:00:16.000-00:00:24.000]
We should review the phrase shared understanding<!-- Phrase comment: “shared understanding” refers to the whole phrase. --> before continuing.

[00:00:24.000-00:00:34.000]
This entire segment needs a factual review.
%%Segment comment: check the claim across this complete segment.
Second line: compare the speaker's wording with the source.
Third line: retain these line breaks when reviewing raw Markdown.%%

[00:00:34.000-00:00:44.000]
The proposed deadline%%Comment one: confirm the date.%%<!-- Comment two: ask the owner. -->[^deadline] has several independent comments on the same phrase.

## 00:44 Footnotes and long comments

[speaker: Morgan]

[00:00:44.000-00:00:54.000]
An ordinary footnote follows this claim[^claim], while an inline footnote follows this word^[Short inline comment.].

[00:00:54.000-00:01:08.000]
A longer inline note belongs to this phrase^[Review whether this wording is clear to a reader who has not attended the meeting. The intended scope includes the preparation, the handoff and the follow-up. Compare wrapping, reference discoverability and the return to the transcript after reading the note.]. The sentence continues after it.

[00:01:08.000-00:01:20.000]
This segment carries a long hidden comment.
<!-- Segment review: this is deliberately long enough to exercise wrapping in the native source editor. Check whether readers can still identify the start and end of the spoken segment, select its text and move between adjacent timestamps without confusing commentary with speech.
A separate paragraph of review context stays on another source line.
Final action: verify the terminology with the speaker before publication. -->

[00:01:20.000-00:01:28.000]
This middle segment has no annotations and provides a clean comparison between dense sections.

## 01:28 Callout review scenarios

[speaker: Alex]

[00:01:28.000-00:01:38.000]
The following note callout comments on this entire segment by its explicit range.

> [!note] Segment comment · 01:28–01:38
> Short review note for the complete segment.

[00:01:38.000-00:01:48.000]
The phrase release candidate is the target of two visible review comments.

> [!question] Phrase comment · 01:38–01:48 · “release candidate”
> Does this mean the internal build or the public release?

> [!warning] Second comment · 01:38–01:48 · “release candidate”
> Keep this wording provisional until the release owner confirms the scope.
> This second line tests multiline callout layout.
>
> This additional paragraph tests vertical spacing and reading continuity.

[00:01:48.000-00:01:58.000]
The word approved has a positive review comment below.

> [!success] Word comment · 01:48–01:58 · “approved”
> Confirmed against the meeting notes.

[00:01:58.000-00:02:10.000]
A longer review is available in the collapsed callout following this segment.

> [!tip]- Long comment · 01:58–02:10
> Consider splitting the explanation into two sentences. The first should state the decision and the second should identify the next action and its owner. This deliberately long paragraph provides enough text to inspect wrapping in a narrow pane and compare light and dark themes.
>
> Preserve the speaker's intent and avoid silently turning a suggestion into a commitment.

[00:02:10.000-00:02:20.000]
This final segment has no annotations. The transcript ends with ordinary speech rather than a review control.

# Footnote definitions

[^deadline]: Third comment on “proposed deadline”: confirm the timezone as well as the date.

[^claim]: Review the supporting evidence.

    This second paragraph exercises a multiline footnote with additional context. Keep the reference readable and verify navigation back to the claim in native Obsidian reading mode.
