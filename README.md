![Transcript Studio — Where media meets Markdown.](https://raw.githubusercontent.com/nromik/obsidian-transcript-studio/main/assets/branding/banner.webp)

# Transcript Studio

An interactive Obsidian workspace for exploring, navigating and editing synchronized transcripts.

_Turn passive recordings into active knowledge — while keeping your data in Markdown._

## Development status

In active development. Core transcript views, chapter tools, inline editing and display profiles are implemented. Playback, exports, localization and
diagnostics have automated coverage but still require native Obsidian checks. Mobile support is not verified. Workspace recovery and semantic position
synchronization remain incomplete. See [verification status](development/VERIFICATION.md) before trying this build with important notes.

## Overview

Transcript Studio brings media playback and timestamped transcripts together inside Obsidian. Read, listen, navigate and correct text in a single workspace,
while keeping the original Markdown note available in the native editor.

**Light theme**

![Transcript Studio workspace in the light theme](https://raw.githubusercontent.com/nromik/obsidian-transcript-studio/main/assets/screenshots/meaning-of-life-light.webp)

**Dark theme**

![Transcript Studio workspace in the dark theme](https://raw.githubusercontent.com/nromik/obsidian-transcript-studio/main/assets/screenshots/meaning-of-life-dark.webp)

Both theme variants are shown explicitly for Markdown renderer compatibility; screenshots do not switch automatically with the reader's theme.

## Why Transcript Studio?

- **Knowledge first.** Work with the information contained in recordings.
- **Markdown first.** Your transcripts remain regular Markdown documents.
- **Interactive transcripts.** Navigate recordings directly through text.
- **Flexible workspace.** Adapt the interface to your workflow.
- **Data ownership.** Read and edit your transcripts even without the plugin.

## Features

### Synchronized playback

- YouTube playback alongside transcripts, with an optional separate video window
- Active segment highlighting and timestamp navigation
- Playback following with automatic scrolling
- Controls for video visibility, size and pinning

### Transcript organization

- Timestamped segments and speaker markers
- Import chapters from a pasted list
- Chapter navigation and folding
- Structured Markdown documents that remain readable without the plugin

### Editing and workspace

- Inline transcript text editing and native Markdown editor access
- Reading, Transcript, Outline and Chapters display profiles
- Configurable timestamps, speakers and paragraph grouping
- Saved local profiles and theme-aware presentation
- Bundled English and Russian interface languages

Native comment creation/editing is available as an implementation preview: plain `%%...%%`, optional author/date prefixes and `ts:N` ranges, with legacy
annotation reading retained. See [annotations](docs/ANNOTATIONS.md) for positioning and current limits. Export previews for Markdown, TXT, JSON, YouTube
chapters and Media Extended links are implemented but incomplete: TXT retains Markdown syntax, and annotation controls and native-host acceptance remain
pending. See the [roadmap](development/ROADMAP.md).

## Feature demonstrations

<!-- Add verified recordings at assets/demos/playback.gif, navigation.gif, annotations.gif and workspace.gif.
The annotations demonstration must wait for managed annotation implementation and verification. -->

## Use cases

| Use case                      | Workflow                                       |
| ----------------------------- | ---------------------------------------------- |
| Personal knowledge management | Integrate recordings into your knowledge base  |
| Learning and education        | Review lectures and create notes               |
| Language learning             | Read and listen simultaneously                 |
| Research                      | Explore interviews and analyze statements      |
| Podcasts and interviews       | Navigate conversations and correct transcripts |
| Meetings                      | Review discussions and capture insights        |

## Installation

Transcript Studio can be installed directly from GitHub using BRAT or manually.

### Install via BRAT (recommended)

[BRAT](https://github.com/TfTHacker/obsidian42-brat) allows you to install and automatically update plugins directly from GitHub.

1. Open **Settings → Community plugins** in Obsidian.
2. Turn off Restricted Mode if necessary.
3. Search for **BRAT**, install it, and enable it.
4. Open BRAT settings and click **Add Beta Plugin**.
5. Enter the Transcript Studio GitHub repository URL: https://github.com/nromik/obsidian-transcript-studio.
6. Select the latest version and click **Add Plugin**.
7. Enable **Transcript Studio** under Community plugins if it is not already enabled.

BRAT can automatically keep Transcript Studio up to date.

### Manual installation

1. Open the [Releases](../../releases) page.
2. Download the following files from the latest release:
   - `main.js`
   - `manifest.json`
   - `styles.css`
3. Create a folder named `transcript-studio` inside your vault's `.obsidian/plugins/` directory.
4. Copy the downloaded files into this folder.
5. Reload Obsidian.
6. Open **Settings → Community plugins** and enable **Transcript Studio**.

Note: Manual installations require manual updates. To update the plugin, replace the existing files with those from the latest release and reload Obsidian.

## Quick start

1. Install and enable Transcript Studio.
2. Create a note using the simple example below, or open [the structured example](examples/structured-transcript.md).
3. Set the note's `transcript-studio` Property to boolean `true` to enable Studio.
4. Optionally add a YouTube URL in the `video` Property.
5. Run **Transcript Studio: Open transcript view** and explore the transcript.

Media is optional: reading, organizing and editing work without a recording. Playback currently supports YouTube; local-file playback is not offered.

### Everyday controls

With YouTube media, click a chapter timestamp to play from its start. The disclosure marker folds immediately; title clicks fold, and double-click/F2 renames.
The side toolbar groups playback, video placement, display and editing actions. The transcript provides half a reading viewport of space after its last
fragment, including with Follow disabled. Small manual scrolls keep Follow enabled. Scrolling away suspends it without changing the saved preference; returning
the active fragment to the central reading area resumes it after scrolling settles. **Continue following** returns to the active fragment without seeking or
changing playback. Explicitly turning Follow off does not show the prompt. Display settings use **Only this tab** for local changes; with it off, changes affect
views inheriting global settings. Side-toolbar display controls stay local.

Cancel keeps the last changed inline edit in the current tab's memory. Reopen the same fragment on unchanged source and choose **Restore** to recover it, then
Save to write it. The suggestion's × only hides the offer. Escape retains its discard confirmation. Closing the tab or reloading clears recovery. Export reports
clipboard success/failure, creation progress and destination errors without overwriting existing files or changing the source.

## Transcript format

Transcript Studio uses Markdown as its underlying document format:

### Simple transcript

```markdown
---
transcript-studio: true
video: https://youtu.be/VIDEO_ID
---

(00:00) What makes life meaningful? (00:05) Finding purpose in everyday things. (00:10) Like finally finding that missing sock.
```

### Structured transcript

Replace `VIDEO_ID` with a real YouTube video ID, or remove the optional `video` line.

```markdown
----
transcript: true
media: https://www.youtube.com/watch?v=VIDEO_ID
---

## Introduction

[speaker: Alex] (00:00) What makes life meaningful?

[speaker: Sarah] (00:05) Finding purpose in everyday things. (00:10) Like finally finding that missing sock. %% Remember this example. %%

## Finding meaning

[speaker: Alex] (00:15) Perhaps meaning is something we create.

> **Note:** Meaning can come from small things.
```

Timestamped H2 headings create chapters. Speaker markers apply to subsequent segments. Obsidian comments and blockquotes are ordinary Markdown, not managed
annotations. See the [format reference](docs/TRANSCRIPT-FORMAT.md) for advanced syntax and compatibility.

## What Transcript Studio is not

Transcript Studio focuses on working with existing transcripts. Automatic speech recognition and transcription generation are not its primary purpose. Prepare
transcripts with external tools, then work with them inside Obsidian.

## Video tutorials

[YouTube playlist](https://studio.youtube.com/playlist/PLVMjZ9fBdyF0/videos)

<!-- Overview: assets/tutorials/overview; Getting started: assets/tutorials/getting-started;
Transcript formats: assets/tutorials/transcript-formats; Editing and annotations: assets/tutorials/editing-and-annotations.
Add real video URLs and a YouTube playlist only after publication. -->

## Documentation

User documentation:

- [Transcript format, speakers and chapters](docs/TRANSCRIPT-FORMAT.md)
- [Annotations implementation preview](docs/ANNOTATIONS.md)
- [Compatibility and platform limitations](docs/COMPATIBILITY.md)
- [Diagnostics, recovery and bug reports](docs/DIAGNOSTICS.md)

Development:

- [Contribution policy](CONTRIBUTING.md) and [development guide](development/CONTRIBUTING.md)
- [Adding translations](development/CONTRIBUTING.md#localization)
- [Architecture](development/ARCHITECTURE.md) and [decisions](development/DECISIONS.md)
- [Roadmap](development/ROADMAP.md), [backlog](development/BACKLOG.md) and [verification](development/VERIFICATION.md)
- [Release preparation](development/RELEASE.md)
- [Brand assets](assets/branding/README.md)
- [Automated UI screenshots](development/SCREENSHOTS.md)

## Privacy and data ownership

Transcripts stay as Markdown files in your Obsidian vault. Core transcript work requires no backend or account. YouTube playback loads the external provider
only after an explicit playback action. On desktop and Android, the official YouTube IFrame API script runs in the Obsidian window and creates the video iframe.
This script is remote executable code in the plugin's host context; isolating it remains an unresolved security risk. iOS uses the sandboxed hosted player
described below. Diagnostics stay local; reporting provides a preview and explicit opt-in for diagnostic details. See
[diagnostics and bug reporting](docs/DIAGNOSTICS.md) for data handling.

## Contributing and support

Feature requests, ideas and bug reports are welcome through GitHub Issues. See [CONTRIBUTING.md](CONTRIBUTING.md), [SUPPORT.md](SUPPORT.md) and
[SECURITY.md](SECURITY.md) for contribution, support and private security reporting guidance.

See [CHANGELOG.md](CHANGELOG.md) for release history and [LICENSE](LICENSE) for license information.

## Roadmap

See the [roadmap](development/ROADMAP.md) for remaining annotation acceptance, export work, workspace recovery and mobile validation.

## Support the project

Star the repository on GitHub, suggest features, report reproducible bugs or contribute improvements. See [support](SUPPORT.md) for reporting guidance.

<!-- Add sponsorship links only after the maintainer supplies valid URLs. -->

## License

[MIT License](LICENSE)

### iOS YouTube playback

The iOS player uses a project-owned HTTPS page on GitHub Pages to address YouTube error 153 while retaining transcript controls. The page must be deployed
separately; the implementation alone does not establish iPhone support. During explicit playback, the page receives the video ID and playback commands, without
transcript text. See [deployment and verification](development/YOUTUBE-PLAYER.md).
