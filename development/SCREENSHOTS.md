# Automated UI screenshots

The runner launches a real installed Obsidian desktop app using Playwright over a loopback-only Chrome DevTools Protocol connection. It creates a new temporary
vault and user data directory per capture. It never attaches to an existing session or accepts a personal vault path. No runtime plugin code is instrumented.
Vitest remains the unit test runner; there was no existing E2E driver. Playwright supplies desktop interaction without downloading another browser or Electron;
Sharp encodes the native screenshot as WebP without resizing or cropping it.

## Dependencies and local execution

Use Node 22+, an installed Obsidian desktop app, and `npm ci --registry=https://registry.npmjs.org/`. macOS uses the default application path. On Linux or other
installations, set `OBSIDIAN_EXECUTABLE` to the actual Obsidian executable (an extracted AppImage is supported). Linux needs a display server or `xvfb-run`. No
Playwright browser install is needed. The script uses a fresh profile, so your normal Obsidian can remain open.

```bash
npm run screenshots
npm run screenshots:readme
npm run screenshots:community
npm run screenshots:readme -- --scenario annotation-editor --theme dark
```

Each npm command builds first. To reuse an existing build, invoke `node scripts/screenshots/run.mjs` with the same options. `--profile readme|community`,
`--theme light|dark`, and `--scenario NAME` select a subset; omitted options run the offline scenarios; the online `meaning-of-life` example requires explicit
selection. Unknown options fail. Run serially to avoid desktop focus contention. Both themes use default Obsidian styling, 16px text, device scale 1, and
English. No installed themes, custom CSS, personal preferences or plugins are copied. App/profile launch behavior can differ by Obsidian version; the manual
Actions workflow pins Obsidian 1.12.4.

## Demo vault and scenarios

`scripts/screenshots/prepare.mjs` copies the built plugin and `demo/Studio.md` to a fresh `Demo` vault. `Reading.md` removes the media frontmatter and local
media embed. `demo.wav` is generated offline: 48 seconds of original synthetic 220 Hz audio (mono PCM, 8 kHz). The original garden-planning text and generated
audio are redistributable under this repository's MIT license. The Markdown contains explicit time ranges, two speakers, two chapters, emphasis, highlighting,
native comments, a footnote and a callout. The local media embed demonstrates the source note's media; it does not claim synchronized plugin playback.

| Scenario              | Expected visible state                                     |
| --------------------- | ---------------------------------------------------------- |
| `reading`             | Transcript segments without a synchronized player          |
| `chapters`            | Open contents, navigation to second chapter, speaker names |
| `annotations`         | Annotation browser with both comments                      |
| `annotation-editor`   | Update annotation dialog, Markdown input and Save changes  |
| `inline-editing`      | Real segment editor and Save control; no source write      |
| `display-settings`    | Display settings modal and Only this tab control           |
| `playback`            | BLOCKED: plugin has no local playback implementation       |
| `active-highlighting` | BLOCKED: depends on real local playback                    |

Playback blocks are included in `report.json` and logged, never rendered as fabricated screenshots. A request for a blocked scenario alone exits unsuccessfully.
The full run succeeds when supported captures pass and lists the agreed blocked scenarios separately. The explicitly selected `meaning-of-life` example is the
online exception described below. Renderer HTTP(S) requests are aborted. Initial installation of npm packages and Obsidian requires network access; Electron's
application updater is disabled through the isolated profile. This is not an OS-level network sandbox.

Every capture gets a fresh vault, opens the note through normal UI, enables the plugin through settings if needed, executes the scenario, checks visible
landmarks, waits for notices/tooltips to disappear and fonts to settle, then captures the viewport. CSS disables animations, transitions and caret blinking;
notices are waited out rather than hidden. Developer tools are never opened.

## Output and publication

| Profile     | Viewport and image size | Format           | Limit |
| ----------- | ----------------------- | ---------------- | ----- |
| `readme`    | 1280 × 720 (16:9)       | WebP, quality 92 | 5 MB  |
| `community` | 1200 × 800 (3:2)        | WebP, quality 92 | 5 MB  |

Each invocation writes `_exports/screenshots/run-<UTC-date-and-time>/readme/` and/or `community/`, for example `run-2026-12-15T17-30-45.123Z/`. The timestamp
includes milliseconds; an existing directory is never reused. Filenames are stable within each profile, for example `chapters-dark.webp` and
`annotation-editor-light.webp`. Size, dimensions and format are validated before writing each image. A generated `README.md` embeds successful screenshots using
relative Markdown image paths. A JSON report records successful captures, blocks and failures. Logs, failure PNGs and DOM snapshots stay in the ignored run
directory; temporary vaults/profiles are removed when a capture finishes.

Review the generated images at full size in both themes before publishing. Manually copy approved WebP files into `assets/screenshots/readme/` or
`assets/screenshots/community/` and update documentation references in a reviewed change. The runner never writes published assets. Existing workspace images
and README references remain intact. Do not copy logs, DOM snapshots or failure captures into published assets.

`.github/workflows/screenshots.yml` is a separate manual workflow. It installs pinned Obsidian, builds the plugin, runs under Xvfb, validates captures and
uploads the run folder even on scenario failure. It does not commit, publish, or participate in release workflows. Inspect `report.json` and diagnostic files
when a capture fails. The workflow itself still needs a hosted Actions execution to establish Linux acceptance.

## Extending and limitations

Add a named async function to `scenarios.mjs`, prepare state using user actions, and wait for meaningful visible landmarks before returning. Each scenario must
stand alone on a freshly opened transcript. Do not inject private app APIs, fake active classes, or mock media into publishable screenshots. Add a blocked entry
when the product cannot display a requested state honestly. Add profile dimensions in `profiles` only when the actual desktop layout is suitable.

This is capture automation, not visual regression comparison or visual approval. Font rasterization and window decoration vary by OS and Obsidian version;
reproducibility is strongest on the pinned CI platform. Desktop captures and viewport sizing establish no native mobile behavior. Native mobile automation,
GIFs, videos and automatic publication are out of scope. Playback positions cannot yet be captured offline. Speaker identity is visible alongside chapter
navigation; a dedicated speaker-navigation feature is not claimed. Annotation editor movement/resizing are existing product behavior, not acceptance proven by a
static capture. New dialogs are not introduced by this tooling.

## Verification recorded

On 2026-12-15, the single-command full run succeeded in real Obsidian 1.12.4 on macOS: 24 supported captures (six scenarios × two themes × two profiles), zero
scenario failures, and eight profile/theme playback-block records. Every output passed WebP, dimension and 5 MB validation. Rendered captures were visually
inspected in both themes and profiles. `npm run check` passed 678 tests across 68 files, lint, formatting, typecheck and build. The workflow YAML was parsed; a
hosted Linux Actions run remains unverified. No native mobile, playback, or dialog movement/resizing acceptance is claimed by these screenshots.

## Meaning of Life example

The user-provided Lex Fridman / Lee Cronin excerpt is preserved in `scripts/screenshots/demo/Meaning.md`, with four clearly attributed `@Reviewer` demo
comments. These comments are illustrative notes, not quotations from the speakers. This supplied excerpt is separate from the original MIT garden demo content.

This is an **online scenario**, run only when explicitly selected. It hides both sidebars, uses the real player at 200px height, clicks a transcript segment,
waits for decoded YouTube video frames, pauses through the plugin toolbar, at the first decoded frame around 00:05 for both themes. It waits for the plugin
loading status and YouTube buffering spinner to clear. It verifies the synchronized active segment, loaded visible player images and two demo comments inside
the viewport. It never substitutes a thumbnail or a fake player if playback fails. The full transcript and all four comments remain available by scrolling. No
video is stretched or screenshot cropped to fit.

Generate two screenshots (light and dark, 1280 × 720 WebP):

```bash
npm run screenshots:readme -- --scenario meaning-of-life
```

Use `screenshots:community` instead for 1200 × 800. Each generated gallery embeds the resulting images. Network access is limited to HTTPS YouTube/player,
video-delivery, thumbnail and associated Google asset domains. YouTube availability, network failures, consent requirements, ads or bot challenges can prevent
capture; a failed run retains diagnostics and does not publish an image without video. Online UI and assets can change independently of this repository. The
default `npm run screenshots` remains offline and excludes this scenario. Both themes use the same note, comments and playback target (00:05); fractional pause
timing can vary with network and host scheduling.
