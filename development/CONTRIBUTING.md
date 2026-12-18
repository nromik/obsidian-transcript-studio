# Development guide

Use the root [contribution policy](../CONTRIBUTING.md). Read only sections relevant to the current task.

## Local development

Use Node 22+ and `npm ci`. Always pass `--registry=https://registry.npmjs.org/` on install/update/ci commands because environment configuration can override
`.npmrc`. Install and update modules from `https://registry.npmjs.org/`, as configured in `.npmrc`. Keep lockfile tarball URLs on that registry; do not commit
private mirror URLs or authentication settings. Keep the repository outside a disposable Obsidian Desktop test vault. Create that vault through Obsidian's vault
switcher, then copy `.env.example` to `.env` and set `OBSIDIAN_VAULT_PATH` to the vault directory (spaces are supported). Set `OBSIDIAN_DEBUG_PORT`,
default 9222. The link scripts read `.env`; no personal paths belong in Git.

Run `npm run build`, then `npm run vault:link`. Enable Transcript Studio in Community plugins. Linking twice is safe. Existing directories or other links cause
a conflict: manually move your old installation and preserve its data before retrying. `npm run vault:unlink` removes only this project's link. Never delete a
plugin directory to resolve a conflict automatically. Because the entire repository is linked, Obsidian settings live in the repository's ignored `data.json`;
use only a test vault.

Install [Hot Reload](https://github.com/pjeby/hot-reload) manually from its release assets into `.obsidian/plugins/hot-reload/` and enable it. The repository's
`.hotreload` opts in to watching. Use a current release: older releases have known symlink watching issues. Run `npm run dev`; esbuild watches TypeScript and
emits inline source maps. Hot Reload reloads on build output changes. Production `npm run build` minifies and omits source maps. `npm run test:watch` watches
tests. `npm run lint:fix` applies ESLint fixes and formats supported files; `npm run check` runs the full gate.

Successful `npm run build` and `npm run dev` rebuilds also copy `main.js`, `manifest.json` and `styles.css` into ignored `dist/`, while keeping root outputs for
the existing vault link and release scripts. For standalone CSS or manifest edits, rerun `npm run build` to refresh the copy. Serve `dist/` using the
[local development server guide](help/obsidian-local-dev-server.md).

## Debugging

Developer Tools: Cmd+Option+I on macOS, Ctrl+Shift+I on Windows/Linux. Open Sources, find `src/main.ts`, set a breakpoint and invoke a command. Inline
development maps map bundled code back to TypeScript.

For VS Code or Cursor, quit all Obsidian processes first and launch the executable with
`--remote-debugging-address=127.0.0.1 --remote-debugging-port=<OBSIDIAN_DEBUG_PORT>`. Read the port from your `.env` and substitute it; these are Chromium
arguments, not environment interpolation. On macOS use the executable inside `Obsidian.app/Contents/MacOS/Obsidian`; on Windows use `Obsidian.exe`; on Linux use
the installed executable or AppImage. Executable locations depend on installation. Never use `0.0.0.0`, port forwarding or a publicly exposed debugging
endpoint. Confirm the socket binds only loopback using `lsof -nP -iTCP:<port>` (macOS/Linux) or `Get-NetTCPConnection` (PowerShell). Stop the debugging instance
if it binds otherwise. Choose **Attach to Obsidian (local)** in the editor debugger and enter the `.env` port when prompted. Use **Watch plugin** task or
`npm run dev` before attaching. No editor extension is required by this configuration.

```bash
npm run build
export OBSIDIAN_VAULT_PATH=/you-path/best-transcripts-vault
npm run vault:link
npm run dev
```

## Platform notes and troubleshooting

macOS/Linux use a directory symlink; Windows uses a directory junction, usually without Developer Mode. Use a local filesystem; network/cloud drives can delay
file watching. If reload fails, check Hot Reload is enabled, `.hotreload` exists, build output changes and the plugin is enabled. Try the Hot Reload command
manually. If linking fails, check permissions and the vault path; never run scripts as administrator just to overwrite a conflict. If breakpoints remain
unbound, rebuild in dev mode, reload, check the debug port and select the correct Obsidian target. Disable the plugin before unlinking. Stop the watcher and
debugging instance when finished.

## TypeScript and JavaScript style

TypeScript for application and tests; `.mjs` for Node build/release tooling. No plain JS business logic. strict, exactOptionalPropertyTypes,
noUncheckedIndexedAccess, noImplicitOverride, noUnusedLocals/Parameters. Avoid `any`, unsafe assertions and non-null assertions; use `unknown` and validation at
boundaries. No disable of lint to hide issues. Prefer inference for locals, explicit types on public contracts. `const` by default, `let` only when needed,
never `var`. Use `import type` for types. ES modules in source, esbuild CommonJS output for Obsidian. Use async/await; await or deliberately handle promises, no
silent catch. Prefer pure functions, early return, named parameters when multiple flags, discriminated unions for states, readonly where appropriate. No enums
unless needed; string unions usually enough. No generic utility for one caller. Names: kebab-case files, camelCase variables/functions, PascalCase
types/classes, descriptive units (`startMs`). No giant functions; split by responsibility, not arbitrary line limits. Comments explain why, invariants, external
limitations; do not narrate obvious code. English identifiers. English is the canonical UI language; all user-facing strings use typed `t()` keys from
`src/i18n/locales/en.ts`. English documentation for public README; internal docs may be English/Russian. Prettier: 2 spaces, single quotes, semicolon, trailing
commas, width 100 for code. Markdown prose wraps at 160 columns; tables, code blocks and indivisible URLs may exceed this width. Preserve existing line breaks
in transcript examples. ESLint and tsc are mandatory. Prefer existing Obsidian UI, CSS variables, native DOM and lifecycle. No inline HTML from input; use
textContent/MarkdownRenderer. Scope CSS to `.transcript-studio`. Do not bundle Obsidian/CodeMirror runtime. Dependency additions need justification. Never
optimize without evidence; never remove validation/tests for fewer lines. No broad refactor mixed into features. Keep changes small and testable. Avoid unused
scaffolding and speculative abstractions.

## Agent workflow

1. Read AGENTS.md, SDD, relevant format/architecture/style docs and current task only. Inspect existing code before planning. Select only relevant skills using
   [Development skills](DEVELOPMENT-SKILLS.md); use Impeccable for UI/UX design and evaluation.
2. If requirements unclear or material alternatives conflict, invoke installed Drillme/Grill-me skill if available; otherwise use the focused decision protocol
   described here. Open a focused decision session, one question at a time, inspect repository first. Do not ask already answered questions. Save material
   decisions to DECISIONS.md or BACKLOG.md, resume implementation only when resolved. Trivial decisions can use documented defaults; no endless interview.
3. Apply Ponytail before and during implementation: smallest complete solution, reuse host/platform/existing code, delete dead code, no speculative
   architecture. Use installed skill if available, otherwise follow the minimal-change principles in this section. Do not sacrifice security, correctness, UX or
   tests.
4. Implement one task with acceptance tests. Never invent completion. Keep feature scope small, run check.
5. Use Simplify after implementation: review for reuse, unnecessary branches, duplicate logic, unnecessary allocations/abstractions, readability. If native
   `/simplify` exists invoke it in the appropriate agent session; otherwise review manually against the criteria in this step. Review any proposed changes
   before applying; rerun tests. Do not optimize speculatively.
6. Update task status, note actual commands/results, manual tests outstanding, blockers and decisions. Commit only when user/workflow requests. No automatic
   push/release unless explicitly asked.

Skill names vary across agents. This repository does not ship `.agents/skills/` or `.claude/skills/` fallbacks. Use installed skills when available; otherwise
apply the protocols above manually and report that accurately. Do not install packages or execute remote scripts without authorization. Skills never override
repository data-preservation rules.

## Reference-driven visual recovery

When correcting the Annotation Editor or another interface against a supplied reference mockup, do not begin with another CSS change. First inspect the current
implementation and compare the actual rendered component with the reference. The reference defines the required visual layout; existing implementation is not
evidence that the layout is correct.

Use this cycle:

1. Inspect the current implementation, existing components and project test environment.
2. Render the actual component in the existing environment.
3. Capture and inspect a screenshot.
4. Compare the screenshot with the reference mockup.
5. Identify visual differences and their causes, including DOM structure, the CSS cascade, inherited Obsidian styles and legacy `Setting` layout.
6. Implement targeted corrections using existing components and native Obsidian patterns.
7. Render the component again and capture the affected states.
8. Repeat visual comparison and correction until the requested layout is verified.

For the Annotation Editor, pay particular attention to window compactness, element placement, alignment, spacing, icon sizes, visual hierarchy, native Obsidian
styling, unnecessary rows and layout stability when switching formats. Preserve moving, resizing, scrolling and control reachability, including small viewports.
Apply the existing UI/UX quality gate for relevant themes and responsive states.

Use Playwright for visual verification when available. Reuse the project's existing components and test environment; keep the task limited to visual recovery
and do not add features. A successful build, lint run or unit test does not establish visual correctness.

Do not finish visual recovery before performing the available rendered checks and comparing the result with the reference. If the actual UI cannot run,
explicitly report that limitation and do not claim visual verification. If the reference is unavailable, report that comparison remains blocked rather than
assuming the current implementation is correct. Record the runtime, screenshot evidence, differences addressed and outstanding checks.

## Localization

English (`src/i18n/locales/en.ts`) defines the canonical keys and interpolation contract. Russian (`ru.ts`), German (`de.ts`), French (`fr.ts`), Spanish
(`es.ts`), Ukrainian (`uk.ts`), Japanese (`ja.ts`) and Simplified Chinese (`zh-CN.ts`) ship offline in the same build. Choose Auto or a language by its native
name in plugin settings. Auto uses the public Obsidian language API. Supported regional tags resolve to their base language. Chinese without a region, Hans
script, CN and SG resolve to Simplified Chinese; Hant script and TW/HK/MO without Hans fall back to English. Unsupported languages and older hosts without that
API use English. Preferences are global and persisted in plugin data; transcripts and timecode syntax are never translated.

Language changes immediately update settings and future translation calls, including newly opened menus and notices. Existing views, tooltips, dialogs and
players retain mounted labels until reopened. Command names require plugin reload. Save edits before reopening; switching the preference itself does not
rerender documents, touch Markdown, stop playback or change playback position, scroll, drafts or display settings. This implementation does not yet satisfy full
live relabeling of mounted UI.

To contribute a language:

1. Copy the English dictionary to a new file in `src/i18n/locales`; export a complete object with `satisfies Locale`.
2. Translate every value in context, preserving parameter names and format examples. Keep product names, syntax and shortcuts intact.
3. Supply all native Intl plural categories, including `other`, for plural messages.
4. Register the BCP 47 locale in `resolveLocale`, the dictionary registry and `languageNames`; the settings dropdown and persisted-value validation share this
   list. Display its native name.
5. Extend the dictionary validation test in `tests/i18n.test.ts`; run `npm run check` for key, parameter, plural, lint, type and build checks.
6. Check desktop and mobile Obsidian, narrow panels, CJK fonts where applicable, tooltips, commands, player controls and movable/resizable dialogs.
7. Submit a GitHub pull request with changed keys, context and verification. For a correction, a GitHub issue with the key, current wording and suggestion is
   also welcome. Do not include private transcript content.

Automated coverage checks every canonical key, interpolation parameter and native plural category in every bundled non-English dictionary. Native Desktop/Mobile
acceptance and live mounted-label updates remain pending; no native UI check is claimed by dictionary tests. No new windows, dialogs, dependencies, external
services or file formats are introduced.
