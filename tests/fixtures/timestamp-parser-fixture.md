# Transcript Studio — Timestamp Test Fixture

Test document. Activate Transcript Studio using the existing mechanism. Use a recording at least two hours long to check media bounds.

## 00:00 Basic formats

[speaker: Speaker 1]

0:00 T01 — start of recording.
0:05 T02 — short minute format.
00:05.001 T03 — 5001 ms.
00:05.01 T04 — 5010 ms.
00:05.1 T05 — 5100 ms.
00:05.12 T06 — 5120 ms.
00:05.123 T07 — 5123 ms.
00:06,1 T08 — 6100 ms.
00:06,12 T09 — 6120 ms.
00:06,123 T10 — 6123 ms.
00:00:07 T11 — full format.
0:00:08.1 T12 — hours and one fractional digit.
00:00:09.12 T13 — two fractional digits.
00:00:10.123 T14 — three fractional digits.

## Brackets

[00:11] T15 — square brackets.
(00:12.1) T16 — round brackets.
{00:13.12} T17 — curly brackets.
<00:14.123> T18 — angle brackets.
[00:00:15,250] T19 — full format in brackets.
(0:16) T20 — short format.
{0:17} T21 — short format.
<0:18> T22 — short format.

## Ranges and duration

[speaker: Speaker 2]

[00:20 - 00:25] T23 — end 25 s, duration 5 s.
(00:26 – 00:30) T24 — end 30 s.
{00:31 — 00:35} T25 — end 35 s.
00:36 --> 00:40 T26 — subtitle separator.
<00:41 → 00:45> T27 — arrow.
[00:46 + 00:04.5] T28 — end 50.5 s, duration 4500 ms.
(00:51 + 00:02) T29 — end 53 s.
{00:54 + 00:03} T30 — end 57 s.
<00:58 + 00:01> T31 — end 59 s.
01:00 - 01:05 T32 — range without brackets.
01:06 + 00:03 T33 — duration without brackets.
[01:10.1 - 01:12.123] T34 — duration 2023 ms.

## 01:15 Markdown context

- 01:15 T35 — list item.
- [01:16] T36 — list item with brackets.

01:17 T37 — multiline segment.
Text continues without a new timestamp.

We meet at 09:00. This is an ordinary time.
Aspect ratio 16:9, version 1.2.3.
125 participants attended the conference.
5 reasons to learn Markdown.
`01:18` — inline code, not a timestamp.
[[01:19]] — WikiLink, not a timestamp.
[01:20](https://example.com) — link, not a timestamp.
![01:21](image.png) — image, not a timestamp.
<!-- 01:22 comment, not a timestamp -->

```text
01:23 Code, not a timestamp.
[01:24] Code, not a timestamp.
```

01:25 T38 — recovery after excluded blocks.
01:25 T39 — repeated time, allowed.
01:25.001 T40 — next instant.

## Ambiguity and error checks

01:30 T41 — valid anchor.
07:30 A01 — suspicious outlier; do not delete automatically.
01:35 T42 — valid subsequent anchor.
[01:34] A02 — explicit out-of-order timestamp.
01:40 T43 — sequence recovery.
[01:41) E01 — mismatched brackets.
01:60 E02 — invalid seconds.
1:60:00 E03 — invalid minutes.
01:42.1234 E04 — too many fractional digits.
-01:43 E05 — negative time.
01: E06 — incomplete input.
[01:50 - 01:45] E07 — end before start.
[01:51 + -00:05] E08 — negative duration.
[01:52 + 00:00] A03 — zero duration; warning, do not delete.
[01:53 - 02:00] A04 — overlap with the next segment.
01:55 T44 — next segment.
02:01 T45 — recovery after errors.

## Long recordings

59:59.999 T46 — 3599999 ms.
60:00 T47 — 3600000 ms.
1:00:00 T48 — equivalent to the previous timestamp.
75:30 T49 — 4530000 ms.
01:15:30 T50 — equivalent to the previous timestamp.
01:59:59 T51 — last valid segment for two-hour media.
02:00:01 A05 — outside media bounds for a duration of exactly two hours.

