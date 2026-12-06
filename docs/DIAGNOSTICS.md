# Diagnostics and bug reports

## Recovering from errors

Significant errors show a notice. Use Retry when offered for a rendering failure; it retries the view, never a source edit or export automatically. If a save
fails, retain or copy the draft before closing the editor. Resolve concurrent edits in native Markdown before retrying a guarded write. You can return to native
Markdown when Studio cannot interpret a document. Media failures do not require changing the transcript.

Open Settings → Support & Diagnostics to inspect or copy local logs and system information, or clear diagnostic logs. Logs are held in memory, capped at 100
groups, with repeated errors grouped together. They are cleared on plugin unload; no log file or telemetry is created.

## Error codes

| Code           | Category    | Severity | Meaning                                |
| -------------- | ----------- | -------- | -------------------------------------- |
| TS-APP-000     | application | info     | Informational event                    |
| TS-APP-001     | application | error    | Operation failed                       |
| TS-APP-002     | application | critical | Unrecoverable component failure        |
| TS-MD-001      | markdown    | warning  | Markdown validation or planning failed |
| TS-SERVICE-001 | external    | error    | Media provider unavailable             |

Codes identify error families and stay the same across interface languages. Include the code and what you were doing in a report.

## Reports and GitHub handoff

Significant error notices, Settings → Support & Diagnostics and the Report an issue command open the same native report modal. Request a feature uses the same
builder and delivery actions. The report contains the user's problem description, reproduction steps, expected/actual behavior and a sanitized system snapshot.
Diagnostics are captured when opening the dialog so the preview remains stable. Recent diagnostic events and sanitized stack locations are independently
optional and initially off. Stack-only selection includes the latest event; enabling events includes at most 100 groups.

Every change updates a readonly full Markdown preview. Copy report copies exactly that text, offline. Export report creates a new
`transcript-studio-report-<uuid>.md` note at the vault root, without replacing any source or existing report. Export is an explicit user-requested disk write.
Draft reports are not otherwise persisted. The user can cancel without transmitting anything. Existing native modal movement, keyboard movement, resizing,
viewport limits and scrolling are reused for the report and log viewer.

## Privacy and network behavior

No note/transcript content, filenames, speaker names, source paths, media URLs, raw exception messages, credentials or user agent are collected automatically.
Only whitelisted diagnostics are serialized. Stack collection retains at most ten numeric line/column locations in this plugin's bundle, with paths, function
names and exception text removed immediately. Raw stacks are never retained. Stack locations may be absent, especially on hosts with different stack formats.
The builder validates these locations again before export. Diagnostic logs and current system information can be viewed/copied through settings; Clear
diagnostic logs also clears sanitized stack locations and active error notices.

User-entered descriptions are included verbatim (apart from surrounding whitespace) in the visible preview; users must remove private information they enter
themselves. No hidden attachments exist. The dialog displays the destination repository and warns that GitHub issues may be public. Opening GitHub requires
explicit review consent followed by Continue to GitHub. Only that action hands an HTTPS GitHub New Issue URL to the host browser. The plugin performs no HTTP
request, API call, authentication, automatic telemetry or issue submission. Browser login and final submission remain on GitHub. Status text says only that
opening was requested, never that an issue was submitted. The browser may retain URLs in history, including the prefilled report. Copy/export and report
preparation need no internet; GitHub itself needs browser connectivity. No GitHub credentials or tokens are stored by the plugin.

A conservative 2,000-character limit is applied to the complete percent-encoded URL. If exceeded, the full report is copied first and GitHub is opened without a
body; the user is told to paste and submit. If copying fails, the issue is not opened. Delivery failures retain the modal and preview for retry or another
action. This limit is a compatibility policy, not a claim about a GitHub service limit.

## Verification status

Native Desktop/Mobile acceptance remains incomplete. See the [verification matrix](../development/VERIFICATION.md#outstanding-acceptance-matrix). Developer
contracts are in [Architecture](../development/ARCHITECTURE.md#diagnostics-and-reporting-boundaries).
