# Native YouTube embed experiment

Status: standalone PoC retained; iOS settings now also allow Pages (default) or experimental Embed for transcript playback. No physical device result from this
implementation yet.

Run command **Native YouTube embed experiment**. Opening explicitly loads YouTube through public `MarkdownRenderer.render()` and a lifecycle-owned Component.
The shared movable/resizable modal retains scrolling; verify drag, resize and control reachability on the device.

1. Before attaching API, play using native controls. Inspect DOM after playback begins (render completion can precede iframe creation).
2. Copy the report: Obsidian API version, user agent, rendered DOM, iframe URL and all attributes. Do not include private note data.
3. Attach IFrame API once. Compare DOM/URL before and after construction and after ready. The experiment sets only the documented `enablejsapi` attribute; the
   SDK may itself navigate or modify the iframe. No URL rewriting or replacement by the plugin is attempted.
4. Require a ready event, then Play, Pause, Seek to 30 s. Read time twice while playing and once paused. Check duration after metadata loads.
5. Set rate to 1.5 and read it back; verify actual speed (some videos restrict rates). Record numeric state events for playing, paused, buffering and ended.
6. If ready never arrives, inspect after 15 seconds and record failure, rather than interpreting zero/undefined getters as success.
7. Close during render/API loading and playback; reopen. Check no continuing audio. Repeat in narrow portrait, landscape and after background/resume.
8. Repeat on each supported Obsidian/iOS version and desktop. Native note embed success alone does not prove this renderer context or API attachment works.

## Assessment and comparison

User device evidence: native Markdown embed works; ordinary iframe fails with Error 153; hosted page returns HTTP 404. These observations do not establish which
native request identity/referrer mechanism succeeds. Parent DOM inspection cannot inspect a cross-origin player's internals or prove HTTP headers; use device
Web Inspector network evidence if available. No private host access or header spoofing is introduced.

MarkdownRenderer, Component and Modal are public Obsidian APIs. DOM iframe discovery is standard browser API, but Obsidian's generated embed structure,
attributes, lazy loading and native WebView handling are undocumented implementation details, without a compatibility guarantee. No private Obsidian API is
invoked. Public rendering stability does not guarantee stable player control across versions.

The official YouTube API supports an existing iframe with JS API enabled. This is a plausible control route, not confirmed iOS compatibility. If SDK attachment
reloads the iframe and reintroduces Error 153, this minimal alternative fails its acceptance criterion. Do not bypass host security.

Native approach avoids project hosting and its availability/deployment failure modes, but depends on host rendering and successful cross-context control. Bridge
provides an explicit HTTPS player context and an owned message protocol, at the cost of hosting/network dependencies; 404 is a deployment failure, not evidence
against its player design. Neither approach has newly confirmed physical-device control evidence. Keep Bridge until all controls, events, lifecycle and version
checks pass. The settings option integrates the same native experiment into transcript playback. No automatic fallback is included.

References: [Obsidian lifecycle](https://docs.obsidian.md/plugins/guides/lifecycle-management),
[YouTube existing iframe API](https://developers.google.com/youtube/iframe_api_reference),
[player parameters](https://developers.google.com/youtube/player_parameters).

## Settings integration

Choose **YouTube player on iPhone / iPad → Pages (GitHub Pages)** or **Embed (experimental)** in plugin settings. The choice persists globally and applies on
the next player creation; reopen the transcript to ensure the old player is disposed. Desktop/Android continue using the direct IFrame API. Existing and invalid
saved settings default to Pages. Embed uses lifecycle-owned Markdown rendering, bounded iframe discovery and a 15-second API-ready timeout. It preserves the
iframe URL and host attributes, adding only `enablejsapi=true` before attaching the official SDK with events only. The SDK can still alter the frame. Verify
both modes after restart, seek/pause/highlighting, close during loading, hide/show, background/resume and no GitHub request in Embed mode. Automated adapter
tests cover default Pages, Embed routing, initial seek/pause, subsequent seek, connection timeout and disposal during discovery. Real native rendering and
device playback remain manual acceptance. No new window is introduced by the settings integration.

Validation (2026-12-07): `npm run check` passed lint, formatting, 411 tests across 40 files, TypeScript and production build. Manual iPhone/iPad playback and
native embed control remain pending; automated mocks do not prove WebView compatibility.

Simplify review: player construction uses explicit hosted/API branches; SDK construction failures clear the pending connection timeout (regression tested).
