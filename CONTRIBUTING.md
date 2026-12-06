# Contributing to Transcript Studio

Thanks for your interest in improving Transcript Studio! Bug reports, documentation, translations, tests, and code contributions are welcome.

## Before starting

Search existing issues and pull requests to avoid duplicate work. For substantial features, architecture changes, new dependencies, or changes to the transcript
format, open an issue first to discuss the approach. Agreement on a proposal does not guarantee that a pull request will be merged.

For support or bug reports, see [SUPPORT.md](SUPPORT.md). For security vulnerabilities, follow [SECURITY.md](SECURITY.md) instead of opening a public issue.

See the [development guide](development/CONTRIBUTING.md) for setup, style, localization and AI workflow, and the [backlog](development/BACKLOG.md) before
selecting work.

## Development workflow

1. Fork the repository on GitHub.
2. Clone your fork locally and create a focused branch from the current default branch.
3. Check `package.json`, the lockfile, and any development documentation for the required Node.js version, package manager, and available scripts.
4. Install dependencies using the project's documented package manager and lockfile.
5. Implement your changes and run the relevant build, type checks, lint checks, and tests provided by the project.
6. Test the plugin in a dedicated Obsidian development vault using non-sensitive sample data. Do not use your primary vault for destructive tests.
7. Push the branch to your fork and open a pull request against the original repository's default branch.

## Contribution guidelines

- Follow the existing architecture, design documentation, and coding conventions. Consult `AGENTS.md` if present.
- Keep changes small and focused. Avoid unrelated formatting changes, refactoring, and unnecessary dependencies.
- Prefer native Obsidian APIs and theme-aware UI components where appropriate.
- Preserve existing Markdown transcript content, timestamp formats, and settings. Discuss breaking changes and migration strategies before implementation.
- Keep mobile and desktop behavior in mind. Clearly identify platforms that were not tested.
- Add or update regression tests for bug fixes and tests for new behavior where practical.
- Keep localization resources consistent with changes where applicable.
- Do not add telemetry, external data transfers, or new permissions without explicit discussion. Never commit credentials, private transcripts, or personal
  diagnostic data.

## Documentation maintenance

- Document actual implementation; do not describe planned functionality as implemented. Link to existing documentation instead of duplicating it.
- Update [README.md](README.md) and relevant user documentation when functionality, configuration, installation, or supported formats change.
- Update this guide when development workflows or requirements change, [SECURITY.md](SECURITY.md) when security policies or vulnerability reporting procedures
  change, and [SUPPORT.md](SUPPORT.md) when support channels or reporting procedures change.
- Add a concise entry under `Unreleased` in [CHANGELOG.md](CHANGELOG.md) for notable user-facing changes. Internal refactoring without user-visible impact does
  not need an entry.
- The prohibition on committing credentials, private transcripts, or personal diagnostic data also applies to public documentation.

## AI-assisted contributions

AI-assisted contributions are welcome. Contributors are responsible for understanding, reviewing, and testing all submitted code, including generated code.
Disclose substantial AI assistance in the pull request when it is relevant to review. Do not submit unreviewed generated changes or share sensitive project or
user data with AI services.

## Pull requests

Explain what changed, why it is needed, and how it was tested. Link related issues and include screenshots or recordings for UI changes when useful. State known
limitations, compatibility impacts, and any tests that could not be run.

Keep each pull request focused on one logical change. Address review feedback in the same pull request. The maintainer may request changes, decline a proposal,
or close a pull request based on project scope, quality, or maintenance cost.

Submit only work you have the right to contribute. Contributions are subject to the repository's applicable license. Preserve required third-party license
notices and attribution.

Please keep discussions respectful and constructive.
