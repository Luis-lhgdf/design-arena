# Design Arena

**One brief. Several design schools. One blind vote.**

[![CI](https://github.com/Luis-lhgdf/design-arena/actions/workflows/ci.yml/badge.svg)](https://github.com/Luis-lhgdf/design-arena/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/Luis-lhgdf/design-arena)](https://github.com/Luis-lhgdf/design-arena/releases)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

[Português](README.pt-BR.md)

![The live arena: one version done, the others still designing](assets/arena-live.png)

Design Arena is an agent skill (Claude Code, Cursor, Codex...) that makes the best-known AI design
skills **compete on the same request**. Each one designs the page in its own subagent, at the same
time. Meanwhile an **arena opens in your browser** and shows each version the moment it is done.
At the end you vote for the most beautiful one **without knowing which skill made which**, then
the names are revealed.

Why: existing "variant" skills generate several takes with **one** method. Here **different
methods** compete, written by different people with different ideas of good design. The results
really differ, and your voting record shows which school fits you.

## See a real example

Request: *"landing page for Coffee, a café with its own roastery, very professional, with coffee
effects"*. The four skills got the same brief and designed at the same time:

| A | B |
|---|---|
| ![Version A](assets/exemplo/a.jpg) | ![Version B](assets/exemplo/b.jpg) |
| **C** | **D** |
| ![Version C](assets/exemplo/c.jpg) | ![Version D](assets/exemplo/d.jpg) |

**[Try it on the project page →](https://luisfonseca.com.br/design-arena)** (in Portuguese). You
see the four full pages on desktop and mobile, pick your favorite blind, then reveal which skill
made each one.

## What happens when you run `/design-arena`

```
 /design-arena  ──►  1. OPENING       logo, who competes, how it works, your record
                     │                (if you did not say what to design, it asks)
                     ▼
                 2. ARENA OPENS     a local page in your browser, one card per letter (A, B, C, D)
                     │
                     ▼
                 3. BRIEF           Claude writes one brief with ALL the copy fixed
                     │              (same words for everyone: the vote is about design only)
                     ▼
                 4. CONTEST         one subagent per skill, in parallel, blind
                     │              each card shows: loading · timer · what it is doing now
                     │              and turns into a preview as soon as that skill finishes
                     ▼
                 5. VOTE            on the arena itself ("Pick" button) or by answering in the chat
                     │
                     ▼
                 6. REVEAL          names appear, the winner is marked, the vote is saved
                                    → then tell your agent what to finish on the chosen version
```

The arena shows the versions **side by side** or **one at a time** (← → keys), on **desktop** or
**mobile**, lets you open each one full screen, and peek at the draft of those still working.

![Reveal after the vote](assets/arena-reveal.png)

## Contenders

| id | Skill | License | Default |
|---|---|---|---|
| `frontend-design` | [Frontend Design](https://github.com/anthropics/skills/tree/main/skills/frontend-design) by Anthropic | Apache-2.0 | ✓ |
| `taste` | [Taste Skill](https://github.com/Leonxlnx/taste-skill) | MIT | ✓ |
| `impeccable` | [Impeccable](https://github.com/pbakaus/impeccable) | Apache-2.0 | ✓ |
| `ui-ux-pro-max` | [UI/UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) | MIT | ✓ |
| `interface-design` | [Interface Design](https://github.com/Dammyjay93/interface-design) | MIT | opt-in |
| `baseline` | The model with no design skill, as a control | n/a | opt-in |

The contenders are **not bundled**: on first use the arena downloads each one from its own
repository (skill folder only), so you always get the authors' latest version under their own
license. To add a contender, append it to
[`skills/design-arena/contenders.json`](skills/design-arena/contenders.json) (see
[CONTRIBUTING.md](CONTRIBUTING.md)).

To pin a contender to a reviewed version instead of its latest, add `"ref": "<tag or commit>"`
to its entry. `arena.mjs install` prints the commit it checked out. See [SECURITY.md](SECURITY.md)
for what the arena trusts.

## Install

```bash
npx skills add Luis-lhgdf/design-arena
```

Works on Windows, macOS and Linux, with Claude Code, Cursor, Codex and the other agents the
[`skills`](https://github.com/vercel-labs/skills) CLI supports. Add `-g` to install it for every
project instead of only the current one.

Requires `git` and Node 18+. Playwright is optional (screenshots and health checks).

## Use

```
/design-arena                                         shows the intro and asks what to design
/design-arena landing page for a specialty coffee subscription
/design-arena --quick pricing page for a B2B invoicing app
/design-arena --only taste,impeccable --baseline portfolio for an architecture studio
```

| Option | What it does |
|---|---|
| *(none)* | every contender marked as default |
| `--quick` | only 2, to save tokens: your two favorites by record |
| `--only a,b` | exactly these |
| `--add x` | the defaults plus `x` |
| `--baseline` | adds the model with no skill, to see what each skill really adds |

## Where things live

Three places, each with one job:

```
design-arena/  (this repository = the skill)
└── skills/design-arena/
    ├── SKILL.md              the script the agent follows (opening → arena → brief → contest → vote)
    ├── contenders.json       who competes (add or bench contenders here)
    ├── templates/brief.md    the brief format every contender gets
    └── scripts/
        ├── arena.mjs         the tool: hello · init · serve · event · wait · shoot · gallery · pick · stats · install · version
        └── arena-page.html   the arena page (the live page and the saved gallery share it)

~/.design-arena/  (on your machine, created on first use)
├── contenders/<id>/          contender skills downloaded from their own repositories
└── history.jsonl             every vote you cast (feeds stats and --quick)

<your project>/design-arena-runs/<date>-<name>/  (one folder per arena)
├── brief.md                  the brief everyone got
├── A/ B/ C/ D/               one page per contender (index.html)
├── gallery.html              offline copy of the arena, names revealed
└── .arena/                   letter draw, progress events, screenshots, server info
```

## Tool commands

The agent runs all of these itself; you only need them to do things by hand.

| Command | What for |
|---|---|
| `arena.mjs hello --lang en` | the opening screen |
| `arena.mjs init <run>` | draws the letters and downloads missing contenders |
| `arena.mjs serve <run>` | opens the live arena (127.0.0.1 only, random key) |
| `arena.mjs event <run> <letter> start\|progress\|done\|failed "text"` | updates a card in the arena |
| `arena.mjs wait <run>` | waits for a vote cast on the arena |
| `arena.mjs pick <run> <letter\|none> "note"` | records the vote from the terminal |
| `arena.mjs gallery <run>` | writes the offline `gallery.html` |
| `arena.mjs stats` | each skill's win rate |
| `arena.mjs install [--all]` | downloads or updates contenders ahead of time |
| `arena.mjs version` | the installed Design Arena version |

## Cost

Each contender does a full design job, so an arena costs roughly the sum of its contenders.
Some skills are heavy (Taste Skill runs a browser-checked build). Use `--quick` or `--only` to
keep it small. Output is static pages only, no app logic, so the tokens go to the design.

## Contributing

New contenders, bug reports and fixes are welcome: see [CONTRIBUTING.md](CONTRIBUTING.md).
Changes are listed in [CHANGELOG.md](CHANGELOG.md). Security issues: see [SECURITY.md](SECURITY.md).

## License

MIT for this repository. Each contender keeps its own license.
