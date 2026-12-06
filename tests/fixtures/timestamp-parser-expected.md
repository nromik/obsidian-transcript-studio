# Expected behavior of the Timestamp Test Fixture

T01–T51 are recognized segment timestamps; timed headings create separate chapters. A01–A05 are diagnostics, and E01–E08 are errors or incomplete input. Preserve the original Markdown. This is a draft contract, not evidence from running the plugin.

- Accept MM:SS or HH:MM:SS, including accumulated minutes. Seconds must be 00–59; minutes in three-component times must be 00–59. Accept 1–3 fractional digits with a dot or comma, padding to three digits on the right.
- Do not recognize standalone numbers. Accept [], (), {}, <> or no brackets; pairs must match. Exclude links, WikiLinks, images, code, comments and YAML.
- A range specifies the end; a plus specifies duration. Infer a plain timestamp's end from the next usable start or media duration. Explicit ends take priority; do not fill gaps automatically.
- Check order in the source document without sorting Markdown. Equal starts are allowed. A01 is ambiguous: chronology does not prove which timestamp is wrong. A02 remains an explicit candidate. Invalid and ambiguous intervals must not break synchronization of other segments.
- A03: warn about zero duration. A04: warn about overlap without automatically trimming it. A05: check only when media duration is known (exactly 7200000 ms for this test).
- E06: do not show an intrusive error while typing. Other E cases: do not create a seekable interval from an invalid value.
- Check Flexible and Explicit (square brackets only) separately; the full T set targets Flexible.
- Also check empty documents, documents without timestamps, timed YAML frontmatter, CRLF, undo/redo, missing media, display switching without source changes, precision preservation, editing and Follow Mode.
- The exact Transcript Studio activation format is unspecified here; use the plugin's existing mechanism. Range syntax and duration via + are proposed as a new contract.
