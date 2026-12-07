# Remaining work

Only unimplemented requirements belong here. Implemented features awaiting native checks are tracked in [verification](VERIFICATION.md), linked only as
acceptance gates below, not repeated as development work. Existing IDs are retained; no new feature tasks are introduced. Dependencies refer to capability
gates, including completed capabilities.

| ID     | Remaining scope and acceptance                                                                                                                                                                                                                                 | Dependency / gate                                               |
| ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| TS-004 | Annotation inclusion/type controls; fully plain-text TXT; labelled chapter selection replacing raw milliseconds; confirm copy/save/create-only host coverage. Preview/copy/file equality, confinement, no overwrite and unchanged source are mandatory.        | Chapters/view implemented; annotation controls depend on TS-005 |
| TS-005 | Managed callout CRUD, UUID/local author identity, exact anchors and filters. Preserve unrelated callouts, author/time and unknown metadata; show orphan anchors and reject unsafe conflicts. Native reading remains valid.                                     | Parser/view implemented                                         |
| TS-006 | Complete MVP integration, release dry-run and verified installation documentation. All selected P0 criteria and native gates must pass; version/tag/assets agree. No implicit release authorization.                                                           | TS-004/005/010 and verification gates                           |
| TS-007 | Native speaker decoration, document-scoped appearance, filtering/copy/statistics; review status with documented persisted representation and stale-review detection; search. Inline editing and speaker rename already exist; their native checks remain open. | Remaining scope after TS-006                                    |
| TS-008 | Replies/resolution/author filters; optional desktop Git identity. Preserve UUID/original author, no email default; orphan replies visible, cycles rejected, Git failure nonblocking.                                                                           | TS-006, managed annotations                                     |
| TS-009 | SRT/VTT and local prompts; export templates only on demonstrated need. Preserve exact times, diagnose malformed imports; AI output is preview-only and never executed.                                                                                         | TS-006                                                          |
| TS-010 | Finish real provider/popout/lifecycle acceptance in VERIFICATION; implement fixes only for observed failures. Local media remains deferred.                                                                                                                    | View implemented                                                |
| TS-011 | Safe static HTML; Youtnote after actual format verification; optional Media Extended API only if public. No untrusted raw HTML; validate target versions.                                                                                                      | TS-010 for media parts; HTML independent                        |
| TS-012 | Optional AI/RAG/batch/pipeline. Opt-in network, cancellation, protected secrets, preview/explicit writes and offline core.                                                                                                                                     | TS-006                                                          |
| TS-013 | Physical iOS/Android validation and later catalog submission with current policy review. Do not advertise unsupported platforms.                                                                                                                               | TS-006; publication separately authorized                       |
| TS-018 | Reconcile remaining transition/race/grouped-fragment boundaries with current tests; cover missing cases, verify state/icon restoration, resize/font/zoom and host playback. Replay regressions already exist.                                                  | Inline editing/media implemented                                |
| TS-020 | Remaining Unified Workspace scope below; includes outstanding TS-019 production gates.                                                                                                                                                                         | Primitive same-leaf probe and initial transitions implemented   |
| TS-025 | Live mounted-label refresh preserving drafts, focus, scroll, playback and view state. Command refresh limitation must remain documented.                                                                                                                       | English/Russian foundation implemented                          |

## TS-020 — Unified Workspace remainder

1. Semantic reading anchors and native ephemeral position restoration; source updates, rename/delete and failed-save recovery. Validate history,
   dirty/disagreeing buffers, layout restore and safe fallback. Retain drafts on failed save; forced-close recovery needs a storage/privacy decision.
2. Four-choice default policy/migration: Studio for new installs, Markdown, remember-last per document, or Obsidian default. Existing explicit preferences,
   restored layout and explicit navigation take precedence; bounded per-document state prunes deleted/unresolved paths and migrates rename keys.
3. Active/Suspended/Disabled Follow model: no timed resume; highlighting continues while suspended. Reveal and explicit pairs, then optional bidirectional
   Scroll Sync only after public semantic mapping is verified for Source/Live Preview/Reading. Generation guards prevent loops and stale transitions.
4. Remaining player layout/Properties work: retain visible provider controls and minimum viewport; hidden playback stays paused. Properties remains read-only
   cached metadata plus Open Markdown unless native embedding is publicly verified. Do not reimplement completed sizing/hide controls.
5. Playback ownership across sessions, speed restoration, bounded persistence cleanup, mobile and measured performance. Pause prior owner before new playback;
   restoration never autoplays. Measure parse/render independently and resources across 50 switches before optimizing.

## Deferred, conditional work

Additional locales: uk, de, fr, es, pt-BR, zh-CN, zh-TW, ja, ko, it, pl; validate Chinese script/region resolution when implementing them. Local media,
repeat/speed/timestamp extensions and optional supported PDF export remain future scope, not current capability claims.

Automated bug triage (P2): revisit only after public release and adoption make manual handling costly. Candidate GitHub/n8n classification, deduplication,
severity, AI reproduction suggestions and notifications are not implementation commitments. Reuse sanitized diagnostics; no raw stacks, unconsented external AI
transfer, automatic issue closure from one AI decision or unreviewed code changes. No infrastructure is authorized by this entry.

## TS-010 — iOS error 153 follow-up

The HTTPS player bridge is implemented with a manual GitHub Pages deployment workflow; it is not yet a verified iPhone fix. Publish the reviewed page, confirm
its HTTPS Referer and run physical iOS acceptance in [the player guide](YOUTUBE-PLAYER.md). Preserve seek/pause/follow/fragment behavior and ensure disposed
frames/ports/timers stop. Record exact Obsidian/iOS versions. No completion claim before deployment and native verification.
