# Security Policy

## Supported versions

Only the latest release receives fixes.

## Reporting a vulnerability

Please **do not open a public issue**. Report it privately through
[GitHub Security Advisories](https://github.com/Luis-lhgdf/design-arena/security/advisories/new).
Include what you found, how to reproduce it and what an attacker could do with it. You will get
an answer within 7 days.

## What the arena trusts

Design Arena runs third-party skills, so it helps to know where the trust boundaries are:

- **Contender skills are third-party instructions.** `arena.mjs install` downloads each contender
  from the repository listed in `contenders.json`, and your agent then follows its `SKILL.md`,
  which may tell it to run scripts. Treat a contender like any skill you install by hand. Without
  a `ref`, a contender follows its repository's default branch, so a change there reaches you on
  the next install. Pin a reviewed tag or commit with `"ref"` in `contenders.json` if you need
  stable, reviewed versions. `install` prints the commit it checked out.
- **Git runs without a shell.** Repository URLs, paths and refs are passed to `git` as separate
  arguments; only `https://` repositories are accepted and refs are validated before use.
- **The live arena is local.** `arena.mjs serve` listens on `127.0.0.1` only and every request
  must carry a random key generated for that run and the exact `127.0.0.1:<port>` Host header
  (which keeps DNS-rebinding pages from reaching it).
- **Contenders write only inside their run folder** (`design-arena-runs/<run>/<letter>/`), as
  instructed. This is an instruction to the agent, not a sandbox: your agent's own permission
  settings are what actually enforce it.
- **No data leaves your machine** beyond the git downloads from the contender repositories and
  what your agent itself sends to its model provider. The vote history stays in
  `~/.design-arena/`.
