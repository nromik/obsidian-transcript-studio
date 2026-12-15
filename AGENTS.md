# Agent instructions — Transcript Studio

Read `development/SDD.md`, `development/ARCHITECTURE.md`, `docs/TRANSCRIPT-FORMAT.md`, `development/CONTRIBUTING.md` for relevant tasks. Roadmap and task IDs
are in `development/ROADMAP.md` and `development/BACKLOG.md`. Do not read unrelated docs repeatedly.

- One source Markdown file; views and exports are derived. Never rewrite original data implicitly.
- Work on one task at a time; check prerequisites and existing implementation. No speculative scaffold or extra dependency. Native Obsidian API first, pure
  TypeScript core.
- Select and load only relevant skills using [Development skills](development/DEVELOPMENT-SKILLS.md). Use its manual fallback when a skill is unavailable; never
  claim unavailable tools ran.
- Preserve unknown Markdown, timestamps, user edits and backward compatibility with existing transcript files whenever possible; guard file writes. Core stays
  offline; explicit YouTube playback and consented report browser handoff are the documented exceptions. No private APIs, raw untrusted HTML, unsafe eval or
  secrets.
- Add focused tests, run `npm run check` and report actual results. Manual Obsidian smoke is separate. Never mark task done with untested mandatory criteria. No
  auto-push/release.
- Keep AGENTS concise; put durable decisions in development/DECISIONS.md and specific acceptance in development/BACKLOG.md.

English is the canonical source language. Never hardcode user-facing strings: use the typed `t()` function and include English keys for every feature. Missing
translations must fall back to English. Internal identifiers and storage formats remain language-independent. Avoid unnecessary i18n dependencies.

## UI/UX Quality Gate

Use the `visual-ui-review` skill for all changes affecting user-facing interfaces, including layout, styling, dialogs, popovers, toolbars, icons, responsive
behavior and interaction states. Keep verification proportional to the scope of the change.

For every user-facing change:

1. Before implementation, review existing patterns and apply relevant UX/UI skills. Prefer native Obsidian components and existing styling over unnecessary new
   components or controls.
2. Review hierarchy, consistency, accessibility, discoverability and interaction states.
3. New windows/dialogs must support moving and resizing through existing modal-layout mechanisms, with reachable controls and scrolling on small screens.
4. Render the actual modified component in a real application or appropriate test environment. Capture and inspect screenshots of affected states; check
   light/dark themes, narrow layouts and mobile behavior where applicable, including window/dialog movement, resizing and scrolling.
5. Compare the result against the requirements and reference design when provided. Fix identified visual defects and repeat verification.
6. Report visual verification separately from automated checks.

For visual recovery against a reference mockup, follow the mandatory
[reference-driven visual recovery workflow](development/CONTRIBUTING.md#reference-driven-visual-recovery), including the Annotation Editor requirements.

Lint, type checks, unit tests and builds do not constitute visual acceptance. Mark UI work fully verified only after inspecting the rendered interface;
explicitly report unavailable runtime/visual checks. Never claim visual verification without actual evidence or claim untested states passed.

## Dependency registry

Always pass `--registry=https://registry.npmjs.org/` to npm install/update/ci commands (environment configuration can override `.npmrc`). Use
`https://registry.npmjs.org/` for npm modules. Keep `.npmrc` and every `package-lock.json` resolved tarball URL on that registry; never commit private mirror
URLs or registry credentials.

## Documentation maintenance

Keep documentation consistent with the implementation. Follow `CONTRIBUTING.md` for documentation updates and `development/RELEASE.md` for release preparation.

## Release validation

Before preparing or publishing a release, use the `obsidian-release-review` skill.

Do not publish a release with unresolved blocking findings or incomplete required checks.
