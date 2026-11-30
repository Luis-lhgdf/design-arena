---
name: design-arena
description: >-
  Runs the same design brief through several of the best-known AI design skills at once
  (Anthropic's frontend-design, Taste Skill, Impeccable, UI/UX Pro Max, and any others listed in
  contenders.json), each in its own isolated subagent, while a live arena page in the browser shows
  each version as it finishes, then lets the user vote blind for the most beautiful one. Use when
  the user invokes /design-arena, asks for a "design arena" or "design battle", or wants several
  competing design directions for a page or screen from different design skills to choose from.
  Focus is visual quality only: the output is static pages, not working features.
argument-hint: "[--quick | --only id,id | --add id,id | --baseline] <what to design>"
---

# Design Arena

One brief, several design schools, one blind vote. Every contender is a different published design
skill running in its own subagent, so the user compares genuinely different approaches instead of
variations of one taste.

`<arena>` below means the folder that contains this SKILL.md. Run helper commands as
`node "<arena>/scripts/arena.mjs" ...` with the absolute path. Talk to the user in their language.

## 0. Opening

Always start here, before anything else:

```bash
node "<arena>/scripts/arena.mjs" hello --lang <pt|en>
```

Paste its output to the user **verbatim inside a ```text code block** (it is the logo, the
contenders, how it works and their record), then one line under it, in the user's language:
**Design Arena** · several design skills compete on the same brief, and you vote blind.

- If the request already says what to design ("/design-arena landing page for a coffee
  subscription"), go straight to step 1 after the opening.
- If it does not (just `/design-arena`, "what is this?"), ask. In Claude Code use
  `AskUserQuestion` with two questions, in the user's language:
  1. "What are we designing?" (header "Surface"): Landing page · App screen / dashboard ·
     Pricing page · Company site / portfolio. The user describes the product in "Other" or in
     the notes.
  2. "How many skills compete?" (header "Field"): All default ones (Recommended) ·
     Quick, only 2 (`--quick`) · Default + no-skill baseline (`--baseline`) · Let me pick.

  Say in one line that the arena opens in the browser and shows each version as it finishes.
  If the answer still does not say what the product is, ask for it in one sentence. Without a
  question tool (Codex, Cursor...), show the same options numbered and wait.

## Options (parse them from the user's message)

- default: every contender with `"enabled": true` in `contenders.json`.
- `--quick`: only 2 contenders, to save tokens: the two with the best win rate in
  `node "<arena>/scripts/arena.mjs" stats`, or `frontend-design,impeccable` when there is no history.
- `--only a,b`: exactly these contender ids. `--add x`: enabled ones plus `x`.
- `--baseline`: also add the `baseline` contender (the model with no design skill), as a control.

## 1. Open the arena (before writing the brief)

The page must be on screen while the work happens, so open it first.

```bash
node "<arena>/scripts/arena.mjs" init "<run>" [--only ...] [--add ...]
```

`<run>` is `design-arena-runs/<YYYYMMDD-HHMM>-<short-slug>/` in the current working directory.
On first use `init` downloads the contender skills into `~/.design-arena/contenders` (needs `git`;
progress on stderr, result on stdout). If a download fails, tell the user, or rerun with `--only`
on the installed ones. `init` shuffles the contenders onto letters A, B, C... and prints, per
letter, its `id`, `skillDir` and `outDir`. **Keep this mapping to yourself**: never tell the user
which skill is behind which letter before the vote.

Then start the live page **in the background** (Bash `run_in_background`) and leave it running:

```bash
node "<arena>/scripts/arena.mjs" serve "<run>"
```

It opens the browser by itself and prints `{"url": ...}` (read it from the task output and give the
user the link in one line, in case the browser did not open). The page shows the steps (brief →
designing → vote → reveal), one card per letter with a loader, a timer and the latest progress
line, and each preview as soon as that contender finishes. It listens on 127.0.0.1 only, with a
random key. If it was closed, running `serve` again reopens it (or starts a new one).

## 2. Write the brief

Write `<run>/brief.md` from `<arena>/templates/brief.md`. The page picks it up by itself.

- Fill every field from the request. Where the user gave little, make confident, specific choices
  (realistic product name, real-sounding copy, concrete numbers) instead of asking.
- Write ALL the copy in the brief. Every contender must lay out the same words, so the vote is
  about design and not about who wrote a better headline.
- Never put any aesthetic direction in the brief that the user did not ask for. Style is what the
  contenders compete on; record user-pinned style under "Pinned by the user" only.
- Copy language: the user's language unless they ask otherwise.

## 3. Run the contenders in parallel

```bash
node "<arena>/scripts/arena.mjs" event "<run>" all start
```

Then launch one subagent per letter, **all in a single message** so they run at the same time
(Agent tool, `general-purpose` type, run in the background). If your agent has no subagents, run
the contenders one after another yourself, each in a fresh context if possible, with the same prompt.

Prompt for a skill contender (fill the placeholders):

```text
You are contender <LETTER> in a design competition. Several designers get the same brief; the user
will pick the most beautiful, most professional result, judged blind.

Your design method is the skill in <skillDir>. Read <skillDir>/SKILL.md now, in full, and follow
it as your governing design instructions, including the reference files it tells you to read and
the scripts it tells you to run. Wherever it mentions ${CLAUDE_SKILL_DIR}, <skill>, "this folder"
or the skill base directory, that is <skillDir>. Do not load or imitate any other design skill.

The brief is <run>/brief.md. Follow its content and its "Rules of the arena" exactly. Where the
skill and the arena rules disagree on deliverable format, the arena rules win: one static
index.html (plus local assets) in <outDir>. Work only inside <outDir>: run commands from there and
put any scratch or config files the skill creates there. Do not open the other contenders' folders.

This round is judged on design only. Follow the skill's design method fully, but skip its
production steps (repeated QA or consistency passes, audits, screenshot sweeps at many widths,
share images, credits pages, docs): one quick look at 1440px and 390px is enough. Aim for about
15 minutes. Polish for production comes later, only on the version the user picks.

The user watches a live page. Report progress with this command, 3 to 6 times while you work
(after reading the skill, after choosing a direction, after the first full draft, after polishing):
  node "<arena>/scripts/arena.mjs" event "<run>" <LETTER> progress "<short line, in <language>>"
Describe the design work ("direção: editorial quente, serifa grande", "hero pronta, montando os
planos"). Never name your skill, its author or its tools in these lines: the vote is blind.
As your very last step run:
  node "<arena>/scripts/arena.mjs" event "<run>" <LETTER> done
or, if you could not produce a page, `... <LETTER> failed "<why, one line>"`.

Make it the best work this skill can produce. When done, reply in at most 5 lines: the design
direction you chose, and anything that did not work (missing tool, failed script, blocked image).
```

Prompt for the `baseline` contender: the same text without the skill paragraph, replaced by
"Use your own judgment as a senior product designer; no design skill is loaded."

While they run, tell the user in one line that they can watch the arena. As each subagent
finishes, mark it yourself too (harmless if it already did), so a forgotten event never leaves a
card spinning: `event "<run>" <LETTER> done` (or `failed "<why>"`), and say one short line in the
chat ("C pronta, 2 de 4"). Do not read the contenders' HTML; their reports and the checks are enough.

## 4. Check, then open the vote

When all are finished:

```bash
node "<arena>/scripts/arena.mjs" shoot "<run>"     # screenshots + health checks, skipped without Playwright
```

If a variant is missing or the health check says it is empty or broken, relaunch that one
contender once with the problem stated (`event ... <LETTER> start` first, so its card spins again).
If it still fails, mark it `failed` rather than holding up the others.

The page switches to the vote by itself. Tell the user to vote there (button "Escolher", with an
optional note) **or** reply in the chat with the letter, and start the vote watcher in the background:

```bash
node "<arena>/scripts/arena.mjs" wait "<run>"
```

- Vote on the page: `wait` exits and prints the reveal. Relay it.
- Vote in the chat (a letter, or "none"): run
  `node "<arena>/scripts/arena.mjs" pick "<run>" <LETTER|none> "<note>"`; the page reveals itself.

Either way `gallery.html` is written in the run folder (an offline copy of the arena with the
names revealed) and the result is logged in `~/.design-arena/history.jsonl`. Tell the user which
skill was behind each letter and the winning skill's id.

## 5. After the vote

This is where production work starts, and only on the chosen version: the checks, fixes and
details the arena round skipped. Ask in one line what they want to finish in it. Do the adjustments with the
winning skill only (one subagent refining `<run>/<LETTER>/index.html` in place, keeping its
identity), and only when they ask. If they liked pieces of several versions, a new round with
their note as pinned direction is possible, but do not push it.

`node "<arena>/scripts/arena.mjs" stats` shows each skill's win rate across all arenas; use it to
suggest a `--quick` field to frequent users.
