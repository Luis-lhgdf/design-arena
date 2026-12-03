# Changelog

All notable changes to this project are documented here.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project
adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html). The version lives in
`skills/design-arena/scripts/arena.mjs` (`VERSION`) and in the git tag (`vX.Y.Z`).

## [Unreleased]

## [0.1.0] - 2026-12-03

First public release.

### Added

- `/design-arena` skill: one brief, several published design skills, each in its own subagent,
  then a blind vote and a reveal.
- Contenders: Frontend Design (Anthropic), Taste Skill, Impeccable and UI/UX Pro Max by default;
  Interface Design and a no-skill `baseline` as opt-ins. Options `--quick`, `--only`, `--add`,
  `--baseline`.
- Contenders are downloaded from their own repositories on first use (sparse, blob-less clone of
  the skill folder only), never bundled.
- Optional `ref` per contender in `contenders.json` to pin a tag, branch or commit; `install`
  prints the commit it checked out.
- `arena.mjs`, a dependency-free helper: `hello`, `init`, `serve`, `event`, `wait`, `shoot`,
  `gallery`, `pick`, `stats`, `install`, `version`.
- Live arena page in the browser (127.0.0.1 only, random key): one card per letter with loader,
  timer and progress, preview as each contender finishes, vote and reveal on the page.
  Contender names are masked until the vote.
- Offline `gallery.html` per run and a local vote history (`~/.design-arena/history.jsonl`) that
  feeds `stats` and `--quick`.
- Design-only rounds (about 15 minutes each); production polish only on the chosen version.
- READMEs in English and Portuguese with a real example (Coffee).
- `CONTRIBUTING.md`, `SECURITY.md`, issue and pull request templates, CI checks.

### Fixed

- Contender install on Windows: Git Bash rewrote sparse-checkout patterns into Windows paths.
- A contender whose `SKILL.md` is missing is reinstalled instead of just pulled.
- A long skill name no longer truncates the "Winner" badge.

[Unreleased]: https://github.com/Luis-lhgdf/design-arena/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/Luis-lhgdf/design-arena/releases/tag/v0.1.0
