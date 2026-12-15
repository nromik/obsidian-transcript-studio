# Hosted YouTube player

The iOS IFrame API integration uses a project-owned HTTPS page so YouTube receives a real web-page Referer. The plugin's desktop and Android paths still use its
direct official IFrame API integration. This is not referrer spoofing and does not bypass embedding restrictions. Playback remains an explicit user action.

## Deployment

1. Enable GitHub Pages with **GitHub Actions** as the source in this repository's Settings → Pages.
2. Review and commit the implementation through the normal project workflow. No automatic push or release is required by this feature.
3. The **Deploy YouTube player** workflow runs on relevant `main` changes and also supports manual dispatch. It checks the plugin, builds the static page and
   publishes protocol v1 under `/player/v1/` and the legacy `/player/` alias. This workflow replaces the repository's Pages site; do not use it over an existing
   site without incorporating that site's files into the artifact.
4. Verify `https://nromik.github.io/obsidian-transcript-studio/player/v1/` serves the page and its adjacent `player.js` and `player.css` over HTTPS.
5. Build/install the plugin and test explicit playback on a physical iPhone. A page opened alone is intentionally blank: it requires the plugin handshake.

`npm run build:player` creates the deployable `player-dist/` directory without publishing. The default plugin build points iOS to the GitHub Pages URL above. To
use a different host, set `YOUTUBE_PLAYER_URL` in the build process environment; it must be an HTTPS URL without credentials, query or fragment. An empty value
retains the old direct integration for investigation. The build does not automatically load `.env` for this setting.

No page is deployed by building the plugin. Until deployment succeeds, the iOS path reports that the hosted player could not load; this is not a completed
mobile playback fix. The host must permit framing and must not suppress Referer on requests to YouTube. The page ships an explicit referrer policy and CSP.

## Boundary and lifecycle

The page receives a video ID, starting position, autoplay preference and localized frame title after a private MessageChannel handshake. The parent pins the
HTTPS target origin; the child verifies the parent window and a random per-frame token in its URL fragment before accepting the transferred port. Commands and
snapshots are validated. No transcript text, note paths, account credentials or plugin settings are sent. GitHub Pages can observe ordinary page requests and IP
addresses; YouTube receives ordinary playback requests. Neither service is contacted by this feature before a playback action.

The child loads the official YouTube IFrame API in its HTTPS context and reports ready/state/error/autoplay-blocked events and bounded time/audio snapshots. The
existing session retains ownership, pending seeks, pause, volume/mute, highlighting, following and placement transfer. Disposing removes the outer frame, closes
the port and clears parent timers; the child clears timers and destroys the player on disposal/pagehide. Loading has bounded timeouts. No additional window or
dialog is introduced; the existing resizable media host contains the responsive page.

## Verification still required

- Successful Pages deployment, real HTTPS Referer reaching YouTube, physical iPhone/iOS version recorded, error 153 absent on an embeddable test video.
- Native Play gesture when autoplay is blocked; click-to-seek, pause/resume, highlight/follow, fragment replay, audio state, placement transfer, close/unload.
- Rotation/small viewport, native fullscreen, background/resume and interrupted network. Reloading the frame after pagehide requires reopening playback.
- Desktop and Android direct-path smoke. Unit tests mock the provider and cannot establish iOS WebView compatibility.

## Protocol compatibility and deployment verification

The handshake identifier `transcript-studio-player-v1` defines protocol major 1; plugin release numbers do not create new bridge versions. Compatible changes
update v1 in place. The legacy `/player/` alias remains available to previously built plugins. A future incompatible major must add a separate build while
retaining the v1 files and legacy alias in every Pages artifact; Pages deployments replace the whole site. The workflow serializes Pages publication and checks
all six legacy/versioned HTML, JavaScript and CSS URLs after deployment with bounded retries. A missing or incompatible handshake cannot reach ready and uses
the existing 15-second load failure path.

Physical-device acceptance remains open for note switching, reopening, background/foreground, screen lock/unlock and interrupted connectivity. The reported
successful iPhone playback does not establish these lifecycle cases or Desktop/Android regression acceptance.

## Failure recovery and security review

Offline hosting, Pages errors (including 404) and missing readiness reach a bounded 15-second failure path; cross-origin iframe restrictions prevent reliable
HTTP status diagnosis. Hosted playback failures and YouTube API errors offer Retry and Open in YouTube without changing the transcript. Retry destroys the
previous frame and channel before creating another player. There is no automatic replay or transcript write. After readiness, validated snapshots renew a
15-second connection watchdog. Hidden documents defer failure; visibility changes grant a fresh timeout so suspended WebViews can resume. A page discarded by
iOS may require Retry. Network failure inside YouTube may appear as buffering before an API error.

Source review: the parent targets the configured HTTPS origin; the child authenticates the parent Window and fragment token, rather than assuming a single
Obsidian origin across platforms. Only the authenticated parent can transfer the private port. Commands and snapshots are allowlisted and bounded. The sandbox
permits scripts, provider origin access and presentation, with no top navigation or popup permission. CSP limits scripts/frames/connections to self and the
documented YouTube hosts; no arbitrary HTML or executable commands cross the port. The random token is in a fragment, not an HTTP request. No analytics, backend
or new dependency was added. This is a source audit, not a browser penetration or physical-device test.

The experimental Embed setting and standalone native embed PoC have been removed. iOS uses the hosted player; obsolete saved `iosYoutubePlayer` values are
ignored. Desktop/Android retain the direct API path. No note migration is needed.

## Direct-player security boundary

Desktop and Android load `https://www.youtube.com/iframe_api` into the owning Obsidian document only after explicit playback. The API script executes in the
host document; the video iframe alone does not isolate that script from the plugin context. This is a confirmed remote-code trust boundary, not an obfuscated
bundle match or proof of malicious behavior. The README discloses it. The release-fix scope explicitly retains this architecture; isolation remains unresolved
and no security approval is claimed. Moving every platform to the existing sandboxed HTTPS player would add a hosting dependency to desktop/Android playback and
requires separate cross-platform playback acceptance. Keep the source and bundle scanner finding visible until that work is verified.
