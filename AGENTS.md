# Agent instructions — Transcript Studio

Read `development/SDD.md`, `development/ARCHITECTURE.md`, `docs/TRANSCRIPT-FORMAT.md`, `development/CONTRIBUTING.md` for relevant tasks. Roadmap and task IDs
are in `development/ROADMAP.md` and `development/BACKLOG.md`. Do not read unrelated docs repeatedly.

- One source Markdown file; views and exports are derived. Never rewrite original data implicitly.
- Work on one task at a time; check prerequisites and existing implementation. No speculative scaffold or extra dependency. Native Obsidian API first, pure
  TypeScript core.
- Use Drillme/Grill-me for unresolved material decisions, Ponytail for minimal complete code, Simplify for review. Use installed skills when available;
  otherwise apply the manual protocol in `development/CONTRIBUTING.md`. Never claim unavailable tools ran.
- Preserve unknown Markdown, timestamps, user edits and backward compatibility with existing transcript files whenever possible; guard file writes. Core stays
  offline; explicit YouTube playback and consented report browser handoff are the documented exceptions. No private APIs, raw untrusted HTML, unsafe eval or
  secrets.
- Add focused tests, run `npm run check` and report actual results. Manual Obsidian smoke is separate. Never mark task done with untested mandatory criteria. No
  auto-push/release.
- Keep AGENTS concise; put durable decisions in development/DECISIONS.md and specific acceptance in development/BACKLOG.md.
- Every new window or dialog must support moving and resizing. Reuse existing modal-layout mechanisms; keep controls reachable and content scrollable on small
  screens. Verify this before completion.

English is the canonical source language. Never hardcode user-facing strings: use the typed `t()` function and include English keys for every feature. Missing
translations must fall back to English. Internal identifiers and storage formats remain language-independent. Avoid unnecessary i18n dependencies.

## Documentation maintenance

Keep documentation consistent with the implementation. Follow `CONTRIBUTING.md` for documentation updates and `development/RELEASE.md` for release preparation.
