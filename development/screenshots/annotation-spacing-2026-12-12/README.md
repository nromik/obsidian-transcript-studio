# Annotation spacing comparison

Captured and inspected in native Obsidian Desktop 1.12.4 on macOS, in an isolated temporary profile/vault with the bundled plugin and default theme. The same
[fixture](fixture.txt) was used throughout. Its SHA-256 remained `e804ab5bc992b591930f892c2548536a8afe00b5b80f48d7d7986f1d42dc8a31` after mode/density changes
and editor opening/closing.

The **before** screenshots use an isolated reconstruction of the immediately preceding annotation renderer/CSS, since that working-tree implementation was
uncommitted: direct native rendering, the original separate anonymous header, `pre-wrap`, and preceding density tokens. They are not screenshots of a released
version. The **after** screenshots use the production bundle from this change. No screenshot pixels were edited or generated.

| Density        | Before                             | After                            |
| -------------- | ---------------------------------- | -------------------------------- |
| Normal, Light  | [Before](before-light-normal.png)  | [After](after-light-normal.png)  |
| Compact, Light | [Before](before-light-compact.png) | [After](after-light-compact.png) |

Additional inspected states:

- [Normal, Dark](after-dark-normal.png)
- [Compact, Dark](after-dark-compact.png)
- [Narrow Desktop viewport, Dark](after-dark-narrow.png)
- [Editor with Markdown preview](after-editor-preview.png)
- [Click popover preview](after-popover-preview.png)

Native DOM checks confirmed three text lines render as one `p` containing two `br` elements in Expanded, editor preview and click popover. The blank-line sample
retains two paragraphs. Anonymous rows have no metadata header. Links, emphasis, lists and task controls remain present; independent comment groups and footnote
numbering remain visible. The three-line Compact row decreased from about 124.5 CSS pixels to 56.7; current Normal is 63 CSS pixels.

The 420px narrow capture is the Desktop renderer with a constrained viewport, **not native Mobile**. Physical iOS/Android rendering, keyboard and touch
interaction remain unverified. Theme selection used Obsidian's native theme classes in the isolated test instance. Source contents were never saved/edited
during these display checks. The loopback-only debugging instance was stopped after capture.
