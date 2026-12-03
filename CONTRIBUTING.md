# Contributing

Thanks for helping. Issues and pull requests are welcome, in English or Portuguese.

## Ways to help

- **Add a contender**: a published design skill that should compete (see below).
- **Report a bug**: use the bug template and include your OS, agent (Claude Code, Cursor, Codex...)
  and Node version, plus the exact error text.
- **Improve the arena page or the helper** (`skills/design-arena/scripts/`).
- **Share a run**: screenshots of an arena where the results surprised you help tune the brief.

## Project layout

```
skills/design-arena/
├── SKILL.md              what the agent follows, step by step
├── contenders.json       who competes
├── templates/brief.md    the brief every contender gets
└── scripts/
    ├── arena.mjs         the helper (no dependencies, Node 18+)
    └── arena-page.html   the live arena and the offline gallery
```

## Adding a contender

1. The skill must be public, have a `SKILL.md`, and have an open source license.
2. Append an entry to `skills/design-arena/contenders.json`:

   ```json
   {
     "id": "short-id",
     "name": "Display Name",
     "repo": "https://github.com/owner/repo",
     "skillPath": "path/to/folder-with-SKILL.md",
     "license": "MIT",
     "school": "One line on what makes its approach different",
     "ref": "v1.2.0",
     "enabled": false
   }
   ```

   - `id`: lowercase letters, digits and dashes.
   - `ref` (optional): a tag, branch or commit to pin. Without it the arena follows the default
     branch of the repository.
   - New contenders start with `"enabled": false` (opt-in with `--add short-id`). Becoming a default
     is decided after a few real arenas.
3. Check that it installs: `node skills/design-arena/scripts/arena.mjs install short-id`.
4. Run one arena with it (`/design-arena --only short-id,frontend-design ...`) and attach a
   screenshot to the pull request.
5. Add a row to the Contenders table in both `README.md` and `README.pt-BR.md`.

## Changing the code

- `arena.mjs` stays dependency-free: Node built-ins only. Playwright is optional and loaded only by
  `shoot`.
- It must work on Windows, macOS and Linux: run external programs with `execFileSync`/`spawn`
  (no shell), build paths with `path.join`.
- The live server listens on `127.0.0.1` only and requires its random key. Keep it that way.
- Keep the vote blind: nothing shown before the vote may reveal which skill is behind a letter.
- Run the checks before opening a pull request:

  ```bash
  node .github/scripts/check.mjs
  ```

## Pull requests

- One topic per pull request, with a short description of what changed and why.
- Add a line under `## [Unreleased]` in `CHANGELOG.md`.
- UI changes: include a screenshot of the arena page.

## Releases

Maintainers: move the `Unreleased` entries under a new version in `CHANGELOG.md`, update
`VERSION` in `arena.mjs`, then tag `vX.Y.Z` and push the tag. The release workflow publishes the
GitHub Release with the changelog notes.

## Code of conduct

Be respectful and assume good intent. Harassment or personal attacks are not tolerated; the
maintainer may remove comments or block accounts that cross that line.
