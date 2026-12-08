# Development skills

Read this routing guide first; load only the SKILL.md files relevant to the task. Do not preload every skill or all of its references. Repository requirements
and the user's scope remain authoritative. Skills do not authorize unrelated redesigns, dependencies or data changes.

| Task or stage                                                            | Skill                                                                                             | When to skip                                                                        |
| ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| Resolve unclear requirements or material design/architecture tradeoffs   | `grill-me` (or installed Drillme); `grill-with-docs` when the interview must record ADRs/glossary | Requirements are clear or an existing decision/default resolves the choice          |
| Design, evaluate or improve UI/UX                                        | `impeccable`                                                                                      | Backend/core-only work, tooling, or ordinary documentation edits                    |
| Review UI source against web accessibility and interaction guidelines    | `web-design-guidelines`                                                                           | No UI source changes or review; design direction alone does not need this checklist |
| Interactively verify or debug a running web/Electron UI                  | `playwright-interactive`                                                                          | No running UI to inspect, or required runtime/tools are unavailable                 |
| Write, fix, refactor or review code; choose dependencies                 | `ponytail`                                                                                        | Work contains no code or implementation decisions                                   |
| Review implemented code for clarity, reuse and unnecessary complexity    | `ce-simplify-code` (Simplify)                                                                     | No code changed; do not run a broad unrelated cleanup                               |
| Diagnose runtime state/control flow that source or logs cannot establish | `debugging-code`                                                                                  | Source-obvious bugs, compile errors or failures already pinpointed by tests/logs    |
| Rename or change declarations and IDE-resolved usages across the project | `refactoring-code`                                                                                | Local logic, prose, configuration or file-only moves                                |
| Find or install an explicitly needed skill                               | `find-skills` / `skill-installer`                                                                 | Existing capabilities suffice; no package search is needed                          |

## Typical workflows

- Clear code task: Ponytail during implementation, then Simplify on the changed code, followed by the required checks.
- Unresolved material decision: Grill-me first; record the outcome in DECISIONS.md or BACKLOG.md, then load implementation skills as needed.
- UI task: Impeccable for the relevant design stage, Ponytail for implementation, Simplify for code review, then visual and automated verification; use
  Playwright Interactive when the running web/Electron surface is accessible.
- Design review only: Impeccable; report findings without making unrequested changes. No code skills are needed until implementation is requested.
- Documentation-only task: follow the documentation policy; do not load design or code skills merely because they are mentioned in the text.

## Impeccable in this project

Use `impeccable` for design assessment as well as UI creation and refinement: hierarchy, spacing, typography, theme compatibility, UX copy, accessibility,
responsive behavior and interaction states. Select the relevant playbook: `critique` for UX evaluation, `audit` for technical UI quality, `shape` for planning,
`polish` for finishing an existing interface, or the specific refinement matching the request. Read only references required by that workflow.

Transcript Studio is primarily an Operate/Read interface. Preserve native Obsidian patterns, theme variables, established components and the requested scope.
All user-facing strings use typed `t()` keys with English fallback. New windows/dialogs must reuse movable/resizable layout mechanisms, keep controls reachable
and preserve scrolling on small screens. Check the rendered result in relevant themes and viewport sizes; report unavailable host checks explicitly. Do not
create design-system documents, enable hooks or redesign unrelated surfaces just to adopt the skill.

## Web Design Guidelines in this project

Use `web-design-guidelines` for a focused review of UI source: semantic controls, accessible names, keyboard/focus behavior, forms, motion and other applicable
web interaction rules. Read its bundled `references/command.md` before each review; the installed skill uses a pinned snapshot and does not require fetching
rules from the network. Report actionable findings with file and line references.

Choose Impeccable for design direction and visual/UX assessment, Web Design Guidelines for source compliance, and Playwright Interactive for runtime evidence.
Load both review skills only when the task needs both perspectives; do not repeat a checklist already covered without a specific unresolved concern. Apply web
rules in the context of native Obsidian components and project constraints; framework-specific advice applies only where that framework is used. Source review
alone does not establish rendered accessibility or native host acceptance.

## Playwright Interactive in this project

Use `playwright-interactive` for iterative functional and visual QA of a running web or Electron surface, including the hosted player and an accessible Obsidian
Desktop test instance. Keep a persistent session for repeated checks. Define the behaviors to verify, exercise controls with normal user input, inspect relevant
states and viewport sizes, and capture evidence for the claims being made. For new dialogs, verify moving, resizing, scrolling and control reachability.
Impeccable guides design assessment; Playwright Interactive exercises and inspects the running interface.

The skill requires `js_repl`, Playwright and a supported runtime. Check availability before starting; installation of the skill alone does not provide these.
Use a dedicated test vault and the project's loopback-only debugging setup from [the development guide](CONTRIBUTING.md#debugging). Obsidian is an external
host: do not install Electron into this plugin repository to launch it, or add test dependencies automatically just to adopt the skill. Keep setup isolated from
the plugin's runtime dependencies. Do not change global agent configuration as part of routine UI verification.

Browser previews and emulation do not establish native Obsidian Desktop/Mobile acceptance. Report the runtime actually tested, evidence and any remaining host
checks. If the required tools are unavailable, use available verification methods and explicitly record the limitation.

## Availability and verification

Skills are installed per developer, outside this repository; do not commit copied skill packages or machine-specific paths. Load each selected skill once per
session and follow its applicable reference-loading rules. Install missing skills only with user authorization.

If a skill is unavailable, follow the manual protocols in [the development guide](CONTRIBUTING.md#agent-workflow): focused decisions, smallest complete
implementation, design review against the UI criteria above, and code review for reuse, readability and unnecessary complexity. State that the review was
manual. Never claim an unavailable skill or tool ran.

Skill review does not replace focused tests, `npm run check`, or manual Obsidian verification. Record actual results and outstanding checks separately.
