---
name: design-arena
description: >-
  Runs the same design brief through several of the best-known AI design skills at once
  (Anthropic's frontend-design, Taste Skill, Impeccable, UI/UX Pro Max, and any others listed in
  contenders.json), each in its own isolated subagent, then shows the results side by side in a
  blind gallery so the user picks the most beautiful one. Use when the user invokes /design-arena,
  asks for a "design arena" or "design battle", or wants several competing design directions for a
  page or screen from different design skills to choose from. Focus is visual quality only: the
  output is static pages, not working features.
argument-hint: "[--quick | --only id,id | --add id,id | --baseline] <what to design>"
---

# Design Arena

One brief, several design schools, one blind vote. Every contender is a different published design
skill running in its own subagent, so the user compares genuinely different approaches instead of
variations of one taste.

`<arena>` below means the folder that contains this SKILL.md. Run helper commands as
`node "<arena>/scripts/arena.mjs" ...` with the absolute path.

## Options (parse them from the user's message)

- default: every contender with `"enabled": true` in `contenders.json`.
- `--quick`: only 2 contenders, to save tokens: the two with the best win rate in
  `node "<arena>/scripts/arena.mjs" stats`, or `frontend-design,impeccable` when there is no history.
- `--only a,b`: exactly these contender ids. `--add x`: enabled ones plus `x`.
- `--baseline`: also add the `baseline` contender (the model with no design skill), as a control.

## 1. Write the brief

Create the run folder `design-arena-runs/<YYYYMMDD-HHMM>-<short-slug>/` in the current working
directory and write `brief.md` there from `<arena>/templates/brief.md`.

- Fill every field from the request. Where the user gave little, make confident, specific choices
  (realistic product name, real-sounding copy, concrete numbers) instead of asking. Ask one question
  only when you cannot tell what the product or page even is.
- Write ALL the copy in the brief. Every contender must lay out the same words, so the vote is
  about design and not about who wrote a better headline.
- Never put any aesthetic direction in the brief that the user did not ask for. Style is what the
  contenders compete on; record user-pinned style under "Pinned by the user" only.
- Copy language: the user's language unless they ask otherwise.

## 2. Set up the arena

```bash
node "<arena>/scripts/arena.mjs" init "<run>" [--only ...] [--add ...]
```

On first use, `init` downloads the contender skills it needs into `~/.design-arena/contenders`
(needs `git`; progress is printed on stderr, the result on stdout). If a download fails, tell the
user, or rerun with `--only` on the contenders that are installed. `init` shuffles the contenders onto letters A, B, C... and prints, for each letter,
its contender `id`, `skillDir` and `outDir`. Keep this mapping to yourself: never tell the user
which skill is behind which letter before they vote.

## 3. Run the contenders in parallel

Launch one subagent per letter, **all in a single message** so they run at the same time
(Agent tool, `general-purpose` type, run in the background, wait for all of them). If the agent
you run in has no subagents, run the contenders one after another yourself, each in a fresh context
if possible, and follow the same prompt.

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

Make it the best work this skill can produce. When done, reply in at most 5 lines: the design
direction you chose, and anything that did not work (missing tool, failed script, blocked image).
```

Prompt for the `baseline` contender: the same text without the skill paragraph, replaced by
"Use your own judgment as a senior product designer; no design skill is loaded."

Do not read the contenders' HTML yourself; their short reports and the checks below are enough.
This keeps the orchestrator cheap however big the contenders' work gets.

## 4. Check and build the gallery

```bash
node "<arena>/scripts/arena.mjs" shoot "<run>"     # screenshots + health checks, skipped without Playwright
node "<arena>/scripts/arena.mjs" gallery "<run>"
```

If a variant is missing or the health check says it is empty or broken, resume or relaunch that
one contender once with the problem stated. If it still fails, keep it in the gallery marked as
failed rather than holding up the others.

Show the user `<run>/gallery.html`: open it, or send it with whatever file/preview tool you have,
or give its absolute path. It shows letters only, side by side, desktop and mobile, plus a
one-at-a-time mode.

## 5. Vote

Ask which letter they like best (a multiple-choice question when your harness has one), plus an
optional note on why. Accept "none" too. Then:

```bash
node "<arena>/scripts/arena.mjs" pick "<run>" <LETTER> "<note>"
node "<arena>/scripts/arena.mjs" gallery "<run>"   # regenerates with names revealed and the winner marked
```

Tell the user which skill was behind each letter, and the winning skill's id.

## 6. What next (offer, do not do unprompted)

- **Polish the winner**: one subagent, same winning skill, refining `<run>/<LETTER>/index.html` in
  place with the user's note. Keep identity, tighten craft.
- **Remix**: a new round where every contender gets the brief plus the user's note on what they
  liked (for example "B's typography, D's colors") as pinned direction.
- **Go on with the winner**: build the next pages or the real implementation using only the
  winning skill.

`node "<arena>/scripts/arena.mjs" stats` shows each skill's win rate across all arenas; use it to
suggest a `--quick` field to frequent users.
