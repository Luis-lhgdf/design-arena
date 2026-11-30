# Design Arena

**One brief. Several design schools. One blind vote.**

[Português](README.pt-BR.md)

Design Arena is an agent skill that runs the same design request through several of the most
popular AI design skills at once, each in its own isolated subagent, and shows you the results
side by side without telling you which skill made which. You pick the most beautiful one, then
the names are revealed.

Existing "variant" skills generate several takes with one method. Design Arena makes different
methods compete, because each skill was written by different people with a different idea of
good design, so the results really differ.

## Contenders

| id | Skill | License | Default |
|---|---|---|---|
| `frontend-design` | [Frontend Design](https://github.com/anthropics/skills/tree/main/skills/frontend-design) by Anthropic | Apache-2.0 | ✓ |
| `taste` | [Taste Skill](https://github.com/Leonxlnx/taste-skill) | MIT | ✓ |
| `impeccable` | [Impeccable](https://github.com/pbakaus/impeccable) | Apache-2.0 | ✓ |
| `ui-ux-pro-max` | [UI/UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) | MIT | ✓ |
| `interface-design` | [Interface Design](https://github.com/Dammyjay93/interface-design) | MIT | opt-in |
| `baseline` | The model with no design skill, as a control | n/a | opt-in |

The contenders are **not bundled**: on first use the arena downloads each one from its own repository
(skill folder only), so you always get the authors' latest version under their own license.
To add a contender, append it to
[`skills/design-arena/contenders.json`](skills/design-arena/contenders.json).

## Install

```bash
npx skills add Luis-lhgdf/design-arena
```

Works on Windows, macOS and Linux, with Claude Code, Cursor, Codex and the other agents the
[`skills`](https://github.com/vercel-labs/skills) CLI supports. Add `-g` to install it for every
project instead of only the current one.

Requires `git` and Node 18+. Playwright is optional (screenshots and health checks). The contender
skills download automatically the first time you run an arena; to fetch or update them ahead of
time, run `node <skill folder>/scripts/arena.mjs install` (`--all` includes the opt-in ones).

## Use

In Claude Code:

```
/design-arena landing page for a specialty coffee subscription
/design-arena --quick pricing page for a B2B invoicing app
/design-arena --only taste,impeccable --baseline portfolio for an architecture studio
```

1. Claude writes one brief with **all the copy fixed**, so every contender lays out the same words
   and the vote is about design only.
2. The contenders run in parallel, each loading only its own skill.
3. You get `gallery.html`: variants A, B, C, D side by side, desktop and mobile, or one at a time.
4. You vote. The names are revealed and the result is logged.
5. Optional: polish the winner, remix ("B's typography with D's colors"), or keep building with the
   winning skill.

`node <skill folder>/scripts/arena.mjs stats` shows each skill's win rate over your
arenas; `--quick` uses it to field your two favorites.

## Cost

Each contender does a full design job, so an arena costs roughly the sum of its contenders.
Some skills are heavy (Taste Skill runs a browser-checked build). Use `--quick` or `--only` to
keep it small. Output is static pages only, no app logic, so the tokens go to the design.

## Layout

```
skills/design-arena/
├── SKILL.md                    orchestration instructions for the agent
├── contenders.json             who competes
├── templates/brief.md          the shared brief format
└── scripts/
    └── arena.mjs               init · shoot · gallery · pick · stats · install
```

## License

MIT for this repository. Each contender keeps its own license.
