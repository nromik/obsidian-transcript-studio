# Obsidian compatibility

## Supported version policy

Transcript Studio 0.2.3 declares **Obsidian 1.8.0 or later** as its minimum. This is the declared support boundary, not a claim that every eligible host has
been tested. Native runtime compatibility at 1.8.0 remains unverified. The
[verification record](../development/VERIFICATION.md#obsidian-compatibility-runtime-checks) contains observed results and remaining checks.

## Platforms and limitations

- Desktop is the primary target. Some scenarios were checked on macOS with Obsidian 1.15.1; full Windows/macOS/Linux acceptance remains open.
- Mobile installation is eligible, but iOS/Android support has not passed physical-device acceptance. OS and WebView versions can affect behavior independently
  of the Obsidian version. Separate video windows are desktop-only.
- YouTube is the implemented media provider. Network availability, embedding restrictions and autoplay rules can prevent playback. Local media playback is not
  implemented. Inline playback checks do not establish complete popout/multiwindow support.
- Auto language uses the Obsidian language API when available (1.8.7+); older hosts fall back to English. Settings can also select English, Russian, German,
  French, Spanish, Ukrainian, Japanese or Simplified Chinese. Traditional Chinese and other languages use English.
- Native Markdown rendering, clipboard, editor undo/concurrent edits, workspace restoration and all movable/resizable dialogs still have outstanding host
  checks.

Core reading and editing require no account or backend. Explicit YouTube playback uses the provider network and, on iOS, a separately deployed project-owned
HTTPS page on GitHub Pages; report sharing follows the [diagnostics and consent rules](DIAGNOSTICS.md).

Technical API bounds, runtime dependencies and audit sources are maintained in [Architecture](../development/ARCHITECTURE.md#host-compatibility-audit). Lowering
the declared minimum requires actual compatibility evidence.
