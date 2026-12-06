# Transcript Markdown v1

One Markdown file is the source of truth. Reading, display settings and exports never normalize or rewrite it. See [the sample](../examples/transcript.md).

## Activation and metadata

Only boolean `transcript-studio: true` opts a note into Studio. Timestamp parsing is separate from activation and does not opt ordinary notes into Studio.

Optional YAML properties include `type: transcript`, `transcript-format-version: 1`, `video`, `language` and `status`. Unknown keys are preserved; video is
optional. The supported format version is numeric `1`; an absent version means `1`. Unsupported values block transformations but retain a read-only native
Markdown fallback with diagnostics. `format-version` remains legacy parser metadata. No automatic conversion or v1-to-v2 migration exists.

## Segments and speakers

The canonical range line is `[HH:MM:SS.mmm-HH:MM:SS.mmm]` at column zero: hours have at least two digits, minutes/seconds are 00–59, and milliseconds have three
digits. Times must fit the safe integer range. The reader also accepts the flexible syntax below.

A timestamp can share a line with its text or occupy a line of its own. In the latter case, its body begins on the next line. Text continues until the next
timestamp, recognized speaker marker, chapter, ordinary unindented heading or callout block, or the end of the file. Multiline Markdown and unknown blocks are
preserved. A segment whose body contains only whitespace produces an `empty-body` warning.

Only standalone `[speaker: Name]` markers set the current speaker. Unicode names and whitespace around the colon/name are supported; empty names are not. The
marker is case-sensitive (`speaker`, not `Speaker`) and must occupy its own line, with up to three leading spaces and optional trailing spaces/tabs. Speakers
continue across headings and chapters; text before the first marker has no speaker. H1–H6 headings, including `### Speaker 1`, never assign a speaker.
`[speaker: Alice] 00:05 Text` contains a recognized timestamp but does not assign Alice: the speaker marker is not standalone.

### Accepted timestamp forms

The same time syntax works without brackets or inside any of four matching pairs. These examples all mean 5 seconds:

| Enclosure | Start only | Explicit end    | Start plus duration |
| --------- | ---------- | --------------- | ------------------- |
| None      | `00:05`    | `00:05-00:10`   | `00:05+00:10`       |
| Square    | `[00:05]`  | `[00:05-00:10]` | `[00:05+00:10]`     |
| Round     | `(00:05)`  | `(00:05-00:10)` | `(00:05+00:10)`     |
| Curly     | `{00:05}`  | `{00:05-00:10}` | `{00:05+00:10}`     |
| Angle     | `<00:05>`  | `<00:05-00:10>` | `<00:05+00:10>`     |

For ranges and durations, one matching pair encloses the whole expression. The first digit must immediately follow the opening bracket; mismatched brackets such
as `[00:05)` are not accepted. Do not wrap the two operands separately.

| Time spelling                      | Meaning                                                      |
| ---------------------------------- | ------------------------------------------------------------ |
| `0:05`, `00:05`                    | 5 seconds; the first component may have any number of digits |
| `125:30`                           | 125 minutes, 30 seconds; two-component minutes may exceed 59 |
| `1:02:35`, `01:02:35`              | 1 hour, 2 minutes, 35 seconds                                |
| `00:05.1`, `00:05.12`, `00:05.123` | 5.100, 5.120 and 5.123 seconds                               |
| `00:05,123`                        | Comma fractions are also accepted                            |

Seconds always have two digits in 00–59. In three-component times, minutes also have two digits in 00–59; hours may have any number of digits. Fractions have
1–3 digits and pad right to milliseconds. Negative times, `00:60`, `01:60:00`, `00:05.1234`, bare seconds (`5`) and unit forms (`5s`) are not transcript
anchors. The last two forms are supported only by the separate chapter-paste importer below.

All range separators are equivalent: `-`, `–`, `—`, `→`, `-->`. Spaces or tabs around the separator are optional, e.g. `[00:05 → 00:10]`. A `+` operand is a
duration, not an end: `[00:05 + 00:10]` starts at 5 seconds and ends at 15 seconds. Both operands use the colon-time syntax. Invalid or missing operands do not
produce a segment from a valid-looking prefix.

### Where timestamps are recognized

- Bare timestamps work at line/block start, after ordinary quote/list prefixes, or after a semicolon. Examples: `00:05 Text`, `- 00:05 Text`, `1. 00:05 Text`,
  `> 00:05 Text`, `**00:05** Text`, and `00:05 First; 00:10 Second`. Up to two `*` or `_` emphasis markers are accepted before a bare anchor.
- A bare time in ordinary prose, such as `Meet at 09:00`, is not an anchor. Enclosed times may follow prose: `Text [00:05] Next`.
- Multiple anchors on one line create separate segments: `[00:05] First. (00:10) Second. {00:15} Third.`
- Code fences (backticks or tildes, including quoted fences), indented code (four spaces or a tab), inline code, YAML, Markdown links/images/reference links,
  WikiLinks/embeds, escaped markup and HTML tags/autolinks are excluded. HTML and Obsidian comments are opaque too.
- All Obsidian callout blocks starting with `> [!type]` and their following quoted lines remain ordinary Markdown, without parsing their timestamps. Ordinary
  blockquotes may contain anchors.
- Valid H2 chapter anchors create chapters instead of segments. Other unindented ATX headings remain Markdown and end a pending segment.

### Paragraph grouping and whitespace

In paragraph mode, consecutive segments with the same paragraph number and speaker form a group. A blank line at the end of a segment body before the next
boundary starts a new paragraph; a line containing only spaces/tabs counts as blank. A standalone speaker marker or a recognized chapter also starts a new
paragraph, even if the speaker name repeats. Preserved non-transcript blocks interrupt view grouping.

A single newline between timestamped segments does not split their group. Spaces alone do not create groups, and a blank line inside one segment body does not
split that segment. For example, the first two segments below share a group; the third starts another:

```markdown
[speaker: Alice] [00:05] First sentence. [00:10] Second sentence.

[00:15] New paragraph.
```

With Join sentences enabled, prose segment boundaries within a group render as one space. With it disabled, they render as line breaks. Internal body line
breaks, explicit Markdown hard breaks and block syntax are preserved. Segment mode displays segments individually. These are derived display choices: source
spacing, timestamps and speaker markers remain unchanged.

### End times and diagnostics

Explicit ends are retained, including reversed intervals with a diagnostic. Missing ends use the next strictly later start in source order, then an optional
known media duration. Otherwise `endMs` equals `startMs` and `endKnown` is false: the end is unknown, not a measured zero-duration interval.

Equal starts are permitted. Order, overlap, zero-duration, local-peak and optional media-bound warnings never sort or rewrite source. Timestamp spans identify
the exact original token; body/source spans use UTF-16 offsets and preserve LF/CRLF. Flexible input does not change the canonical writer format.

The parser also reports reversed/explicit zero-duration ranges, out-of-order segments, overlaps, local timestamp peaks, media-bound violations (only when a
valid duration is supplied), unclosed frontmatter, Git conflict markers, and duplicate/out-of-order chapters. Equal segment starts alone do not generate a
duplicate warning. Frontmatter must start with `---` on the first line and closes with a standalone `---` or `...`; an unclosed block consumes the rest as
frontmatter with a diagnostic. Warnings preserve source order and never authorize automatic correction.

## Chapters

Canonical chapters are `## HH:MM:SS.mmm Title` headings outside frontmatter, fences and quotes. The reader also accepts flexible start-only times and the four
enclosure pairs above, e.g. `## 1:15 Topic`, `## [01:15] Topic` and `## {01:15} Topic`. A title is required; the complete timestamp token must be valid, without
a range or duration. Up to three leading spaces are accepted. Space-separated closing heading hashes are removed from the parsed title. H2 without a valid
timestamp/title pair remains ordinary Markdown. A chapter extends to the next chapter heading; any prefix stays outside chapters. Display precision never
changes source timestamps.

YAML `chapters` and `chapter-labels` are legacy fallback only when no Markdown chapters exist. Explicit import incorporates legacy labels when merging, removes
both legacy keys and writes canonical H2 headings with format version 1. Clear removes recognized chapter headings and owned legacy keys. Other source text and
segment timestamps are retained; new chapter structures are never written to YAML.

### Pasted chapter lists

Import uses the first time on each line; range ends do not define chapter ends. Supported examples include `0:04 Intro`, `[00:04] Intro`,
`## (00:04–00:12) Intro`, `4s Intro`, `4 Intro` and `Intro [00:04]`. Decimal dot/comma and fractional seconds are accepted. Preview reports normalization and
nearest matches before an explicit write.

The chapter decisions and versioning rationale are recorded in [DECISIONS](../development/DECISIONS.md) (ADR 0004–0008).

## Export links

Exports may omit metadata, speakers or ranges, merge paragraphs, emit headings or turn times into links. They never alter source.

- Media Extended: `#t=98.123` for a start; `#t=98.123,105.55` for an explicit bounded clip.
- YouTube: `?t=98s` or `&t=98s`.

Provider URLs are validated; `javascript:` and `data:` URLs are rejected. See [remaining export work](../development/BACKLOG.md) for incomplete features.

## Planned managed annotation extension

TS-005 remains open. Ordinary callouts are not automatically managed annotations. The proposed contract uses a single-line comment inside a quoted block:

```markdown
> <!-- ts-annotation: {"id":"uuid","authorId":"local-id","displayName":"Name","createdAt":"ISO-8601","startMs":6700,"endMs":10380} -->
```

Optional fields are `replyTo`, `editedAt` and `status`. The implementation must validate JSON values and reject or safely encode comment delimiters. Visible
callout titles/bodies must remain readable without the plugin. Anchors are independent of physical placement; duplicate timestamp ambiguity must be surfaced. No
metadata wrappers are added around transcript segments. This contract does not imply implemented CRUD, reply handling or complete validation.

Source preservation and revision guards are defined in [Architecture](../development/ARCHITECTURE.md); outstanding checks are tracked in
[Verification](../development/VERIFICATION.md).
