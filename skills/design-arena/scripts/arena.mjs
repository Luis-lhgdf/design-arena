#!/usr/bin/env node
// Design Arena helper. No dependencies (Playwright is optional, for `shoot`).
//
//   arena.mjs init    <runDir> [--only id,id] [--add id,id] [--count N]
//   arena.mjs gallery <runDir> [--reveal]
//   arena.mjs shoot   <runDir>
//   arena.mjs pick    <runDir> <letter> [note...]
//   arena.mjs stats
//   arena.mjs install [--all | id ...]   (init also installs missing contenders on its own)
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SKILL_DIR = path.resolve(HERE, '..');
const ARENA_HOME = process.env.DESIGN_ARENA_HOME || path.join(os.homedir(), '.design-arena');
const HISTORY = path.join(ARENA_HOME, 'history.jsonl');
const LETTERS = 'ABCDEFGH';

const [cmd, ...rest] = process.argv.slice(2);
const flags = {};
const pos = [];
for (let i = 0; i < rest.length; i++) {
  const a = rest[i];
  if (a.startsWith('--')) {
    const k = a.slice(2);
    const next = rest[i + 1];
    if (next !== undefined && !next.startsWith('--')) { flags[k] = next; i++; } else flags[k] = true;
  } else pos.push(a);
}

const die = (msg) => { console.error(msg); process.exit(1); };
const readJSON = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const meta = (run) => path.join(run, '.arena', 'arena.json');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function contenders() {
  return readJSON(path.join(SKILL_DIR, 'contenders.json')).contenders;
}

function skillDirOf(c) {
  return c.builtin ? null : path.join(ARENA_HOME, 'contenders', c.id, c.skillPath);
}

function isInstalled(c) {
  return c.builtin || fs.existsSync(path.join(skillDirOf(c), 'SKILL.md'));
}

// ---------------------------------------------------------------- install
// Downloads (or updates) contender skills from their own repositories. Only the skill folder is
// checked out (sparse, blob-less clone), so each one stays small. Runs git directly (no shell), so
// it behaves the same on Windows, macOS and Linux.
function install(ids) {
  const all = contenders().filter((c) => !c.builtin);
  const list = ids === 'all' ? all : ids.length ? all.filter((c) => ids.includes(c.id)) : all.filter((c) => c.enabled);
  const git = (args, opts = {}) => execFileSync('git', args, { stdio: ['ignore', 'ignore', 'inherit'], ...opts });
  try { execFileSync('git', ['--version'], { stdio: 'ignore' }); } catch { die('git is required: https://git-scm.com/downloads'); }

  let failed = 0;
  for (const c of list) {
    const dir = path.join(ARENA_HOME, 'contenders', c.id);
    try {
      if (isInstalled(c) && fs.existsSync(path.join(dir, '.git'))) {
        console.error(`↻ updating ${c.id}`);
        try { git(['-C', dir, 'pull', '-q', '--depth', '1']); } catch { console.error(`  (could not update ${c.id}, keeping the installed copy)`); }
      } else {
        console.error(`↓ installing ${c.id} from ${c.repo}`);
        fs.rmSync(dir, { recursive: true, force: true });
        fs.mkdirSync(path.dirname(dir), { recursive: true });
        git(['clone', '-q', '--depth', '1', '--filter=blob:none', '--sparse', c.repo, dir]);
        git(['-C', dir, 'sparse-checkout', 'set', '--no-cone', `/${c.skillPath}/`, '/LICENSE*', '/README*']);
      }
    } catch (e) {
      console.error(`  ✗ ${c.id}: ${e.message.split('\n')[0]}`);
    }
    if (isInstalled(c)) console.error(`  ✓ ${c.id}`);
    else { failed++; console.error(`  ✗ ${c.id}: SKILL.md not found at ${c.skillPath} (fix skillPath in contenders.json)`); }
  }
  return failed;
}

function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ---------------------------------------------------------------- init
function init(run) {
  if (!run) die('usage: arena.mjs init <runDir> [--only ids] [--add ids] [--count N]');
  const all = contenders();
  const byId = Object.fromEntries(all.map((c) => [c.id, c]));
  const split = (v) => (typeof v === 'string' ? v.split(',').map((s) => s.trim()).filter(Boolean) : []);
  let picked = flags.only ? split(flags.only) : all.filter((c) => c.enabled).map((c) => c.id);
  for (const id of split(flags.add)) if (!picked.includes(id)) picked.push(id);
  const unknown = picked.filter((id) => !byId[id]);
  if (unknown.length) die(`unknown contender(s): ${unknown.join(', ')}. Known: ${all.map((c) => c.id).join(', ')}`);
  if (flags.count) picked = picked.slice(0, Number(flags.count));
  if (picked.length < 2) die('an arena needs at least 2 contenders');
  if (picked.length > LETTERS.length) die(`at most ${LETTERS.length} contenders`);

  const missing = picked.filter((id) => !isInstalled(byId[id]));
  if (missing.length) {
    // First run: fetch the contenders this arena needs. Progress goes to stderr; stdout stays JSON.
    install(missing);
    const still = missing.filter((id) => !isInstalled(byId[id]));
    if (still.length) die(`could not install: ${still.join(', ')} (see messages above)`);
  }

  fs.mkdirSync(path.join(run, '.arena'), { recursive: true });
  const variants = shuffle([...picked]).map((id, i) => {
    const letter = LETTERS[i];
    const dir = path.resolve(run, letter);
    fs.mkdirSync(dir, { recursive: true });
    return { letter, id, name: byId[id].name, skillDir: skillDirOf(byId[id]), outDir: dir };
  });
  const data = { created: new Date().toISOString(), run: path.resolve(run), variants };
  fs.writeFileSync(meta(run), JSON.stringify(data, null, 2));
  // The orchestrator needs the mapping to brief each subagent; the user only ever sees letters.
  console.log(JSON.stringify(variants.map(({ letter, id, skillDir, outDir }) => ({ letter, id, skillDir, outDir })), null, 2));
}

// ---------------------------------------------------------------- gallery
function gallery(run) {
  if (!run) die('usage: arena.mjs gallery <runDir> [--reveal]');
  const m = readJSON(meta(run));
  const reveal = !!flags.reveal || !!m.winner;
  const briefPath = path.join(run, 'brief.md');
  const brief = fs.existsSync(briefPath) ? fs.readFileSync(briefPath, 'utf8') : '';
  const title = (brief.match(/^#\s+(.+)$/m) || [, path.basename(path.resolve(run))])[1];
  const health = fs.existsSync(path.join(run, '.arena', 'health.json')) ? readJSON(path.join(run, '.arena', 'health.json')) : {};

  const cards = m.variants.map((v) => {
    const ok = fs.existsSync(path.join(v.outDir, 'index.html'));
    const h = health[v.letter];
    const warn = !ok ? 'No index.html was produced' : h && h.problems && h.problems.length ? h.problems.join(' · ') : '';
    return { letter: v.letter, src: `${v.letter}/index.html`, ok, warn, name: reveal ? v.name : '', winner: m.winner === v.letter };
  });

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Design Arena · ${esc(title)}</title>
<style>
  :root{--bg:#0e0e10;--panel:#17171a;--line:#2a2a2f;--text:#ededed;--muted:#8d8d95;--accent:#e8e2d4;--win:#d9b45a;--bad:#e0705a}
  *{box-sizing:border-box}
  body{margin:0;background:var(--bg);color:var(--text);font:14px/1.5 ui-sans-serif,-apple-system,"Segoe UI",Inter,sans-serif;-webkit-font-smoothing:antialiased}
  header{position:sticky;top:0;z-index:5;display:flex;gap:16px;align-items:center;justify-content:space-between;padding:14px 24px;background:rgba(14,14,16,.88);backdrop-filter:blur(12px);border-bottom:1px solid var(--line)}
  .brand{display:flex;gap:12px;align-items:baseline;min-width:0}
  .brand b{letter-spacing:.14em;font-size:11px;text-transform:uppercase;color:var(--muted);white-space:nowrap}
  .brand span{font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .controls{display:flex;gap:8px;flex-wrap:wrap}
  .seg{display:inline-flex;border:1px solid var(--line);border-radius:8px;overflow:hidden}
  .seg button{background:none;border:0;color:var(--muted);padding:6px 12px;font:inherit;cursor:pointer}
  .seg button[aria-pressed=true]{background:var(--panel);color:var(--text)}
  main{padding:24px}
  .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,520px),1fr));gap:24px}
  .grid.mobile{grid-template-columns:repeat(auto-fill,minmax(260px,1fr))}
  .card{background:var(--panel);border:1px solid var(--line);border-radius:12px;overflow:hidden;display:flex;flex-direction:column}
  .card.winner{border-color:var(--win);box-shadow:0 0 0 1px var(--win)}
  .frame{position:relative;overflow:hidden;background:#fff}
  .frame iframe{position:absolute;top:0;left:0;border:0;transform-origin:0 0;background:#fff}
  .meta{display:flex;align-items:center;gap:12px;padding:12px 14px;border-top:1px solid var(--line)}
  .letter{font:600 22px/1 ui-serif,Georgia,serif;width:28px}
  .name{color:var(--muted);flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .badge{color:var(--win);font-size:12px;letter-spacing:.08em;text-transform:uppercase}
  .warn{padding:8px 14px;color:var(--bad);font-size:12px;border-top:1px solid var(--line)}
  .actions{display:flex;gap:6px}
  .actions a,.actions button{color:var(--text);background:none;border:1px solid var(--line);border-radius:7px;padding:5px 10px;font:inherit;font-size:12px;cursor:pointer;text-decoration:none}
  .actions button.pick{background:var(--accent);color:#111;border-color:var(--accent)}
  .focus{display:none}
  .focus.on{display:block}
  .tabs{display:flex;gap:8px;margin-bottom:16px}
  .tabs button{font:600 15px ui-serif,Georgia,serif;width:40px;height:36px;border-radius:8px;border:1px solid var(--line);background:none;color:var(--muted);cursor:pointer}
  .tabs button[aria-pressed=true]{background:var(--accent);color:#111}
  .focus .stage{margin:0 auto;border:1px solid var(--line);border-radius:12px;overflow:hidden;background:#fff}
  .focus iframe{display:block;width:100%;height:calc(100vh - 170px);border:0}
  details{margin-top:32px;color:var(--muted);max-width:860px}
  details pre{white-space:pre-wrap;font:12px/1.6 ui-monospace,Menlo,monospace;background:var(--panel);padding:16px;border-radius:10px;border:1px solid var(--line)}
  .toast{position:fixed;bottom:24px;left:50%;transform:translateX(-50%);background:var(--accent);color:#111;padding:10px 16px;border-radius:9px;opacity:0;transition:opacity .2s;pointer-events:none}
  .toast.on{opacity:1}
  @media (max-width:640px){header{flex-direction:column;align-items:flex-start;padding:12px 16px}main{padding:16px}}
</style>
</head>
<body>
<header>
  <div class="brand"><b>Design Arena</b><span>${esc(title)}</span></div>
  <div class="controls">
    <div class="seg" id="view"><button aria-pressed="true" data-v="grid">Side by side</button><button aria-pressed="false" data-v="focus">One at a time</button></div>
    <div class="seg" id="device"><button aria-pressed="true" data-d="desktop">Desktop</button><button aria-pressed="false" data-d="mobile">Mobile</button></div>
  </div>
</header>
<main>
  <section class="grid" id="grid"></section>
  <section class="focus" id="focus"><div class="tabs" id="tabs"></div><div class="stage" id="stage"><iframe id="focusFrame" title="Variant"></iframe></div></section>
  ${brief ? `<details><summary>Brief given to every contender</summary><pre>${esc(brief)}</pre></details>` : ''}
</main>
<div class="toast" id="toast"></div>
<script>
const cards = ${JSON.stringify(cards)};
const revealed = ${JSON.stringify(reveal)};
const W = { desktop: [1440, 900], mobile: [390, 844] };
let device = 'desktop', view = 'grid', current = cards[0].letter;
const grid = document.getElementById('grid');

function renderGrid() {
  grid.className = 'grid' + (device === 'mobile' ? ' mobile' : '');
  grid.innerHTML = '';
  for (const c of cards) {
    const el = document.createElement('article');
    el.className = 'card' + (c.winner ? ' winner' : '');
    el.innerHTML =
      '<div class="frame"><iframe loading="lazy" title="Variant ' + c.letter + '" src="' + c.src + '"></iframe></div>' +
      (c.warn ? '<div class="warn">' + c.warn + '</div>' : '') +
      '<div class="meta"><span class="letter">' + c.letter + '</span><span class="name">' + (c.name || '') + '</span>' +
      (c.winner ? '<span class="badge">Winner</span>' : '') +
      '<span class="actions"><a href="' + c.src + '" target="_blank" rel="noopener">Open</a>' +
      (revealed ? '' : '<button class="pick" data-l="' + c.letter + '">Pick</button>') + '</span></div>';
    grid.appendChild(el);
  }
  fit();
}

function fit() {
  const [w, h] = W[device];
  for (const f of grid.querySelectorAll('.frame')) {
    const s = f.clientWidth / w;
    f.style.height = Math.round(h * s) + 'px';
    const i = f.firstChild;
    i.style.width = w + 'px'; i.style.height = h + 'px'; i.style.transform = 'scale(' + s + ')';
  }
}

function renderFocus() {
  const tabs = document.getElementById('tabs');
  tabs.innerHTML = cards.map(c => '<button data-l="' + c.letter + '" aria-pressed="' + (c.letter === current) + '">' + c.letter + '</button>').join('');
  document.getElementById('stage').style.maxWidth = device === 'mobile' ? '390px' : '100%';
  const f = document.getElementById('focusFrame');
  const src = cards.find(c => c.letter === current).src;
  if (f.getAttribute('src') !== src) f.setAttribute('src', src);
}

function setView(v) {
  view = v;
  document.querySelectorAll('#view button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v));
  grid.style.display = v === 'grid' ? '' : 'none';
  document.getElementById('focus').classList.toggle('on', v === 'focus');
  v === 'grid' ? renderGrid() : renderFocus();
}

document.getElementById('view').onclick = e => e.target.dataset.v && setView(e.target.dataset.v);
document.getElementById('device').onclick = e => {
  if (!e.target.dataset.d) return;
  device = e.target.dataset.d;
  document.querySelectorAll('#device button').forEach(b => b.setAttribute('aria-pressed', b.dataset.d === device));
  view === 'grid' ? renderGrid() : renderFocus();
};
document.getElementById('tabs').onclick = e => { if (e.target.dataset.l) { current = e.target.dataset.l; renderFocus(); } };
grid.onclick = e => {
  const l = e.target.dataset && e.target.dataset.l;
  if (!l) return;
  const msg = 'pick ' + l;
  (navigator.clipboard ? navigator.clipboard.writeText(msg) : Promise.reject()).catch(() => {});
  const t = document.getElementById('toast');
  t.textContent = 'Tell Claude: "' + msg + '" (copied)';
  t.classList.add('on'); setTimeout(() => t.classList.remove('on'), 2600);
};
addEventListener('keydown', e => {
  if (view !== 'focus') return;
  const i = cards.findIndex(c => c.letter === current);
  if (e.key === 'ArrowRight') current = cards[(i + 1) % cards.length].letter;
  else if (e.key === 'ArrowLeft') current = cards[(i - 1 + cards.length) % cards.length].letter;
  else return;
  renderFocus();
});
addEventListener('resize', () => view === 'grid' && fit());
renderGrid();
</script>
</body>
</html>`;
  const out = path.join(run, 'gallery.html');
  fs.writeFileSync(out, html);
  console.log(path.resolve(out));
}

// ---------------------------------------------------------------- shoot
async function shoot(run) {
  if (!run) die('usage: arena.mjs shoot <runDir>');
  let chromium;
  try {
    ({ chromium } = await import('playwright'));
  } catch {
    try {
      const { createRequire } = await import('node:module');
      ({ chromium } = createRequire(path.join(process.cwd(), 'x.js'))('playwright'));
    } catch {
      console.log('Playwright not available: skipping screenshots and health checks (the gallery still works).');
      return;
    }
  }
  const m = readJSON(meta(run));
  const shots = path.join(run, '.arena', 'shots');
  fs.mkdirSync(shots, { recursive: true });
  const browser = await chromium.launch();
  const health = {};
  for (const v of m.variants) {
    const file = path.join(v.outDir, 'index.html');
    const problems = [];
    if (!fs.existsSync(file)) { health[v.letter] = { problems: ['missing index.html'] }; continue; }
    for (const [label, width, height] of [['desktop', 1440, 900], ['mobile', 390, 844]]) {
      const page = await browser.newPage({ viewport: { width, height } });
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      try {
        await page.goto('file://' + file, { waitUntil: 'load', timeout: 30000 });
        await page.waitForTimeout(1200);
        const info = await page.evaluate(() => ({
          text: document.body ? document.body.innerText.trim().length : 0,
          overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
          brokenImgs: [...document.images].filter((i) => i.complete && i.naturalWidth === 0).length,
        }));
        if (info.text < 40) problems.push(`${label}: page looks empty`);
        if (info.overflow) problems.push(`${label}: horizontal scroll`);
        if (info.brokenImgs) problems.push(`${label}: ${info.brokenImgs} broken image(s)`);
        await page.screenshot({ path: path.join(shots, `${v.letter}-${label}.png`) });
      } catch (e) {
        problems.push(`${label}: ${e.message.split('\n')[0]}`);
      }
      if (errors.length) problems.push(`${label}: ${errors.length} JS error(s)`);
      await page.close();
    }
    health[v.letter] = { problems: [...new Set(problems)] };
  }
  await browser.close();
  fs.writeFileSync(path.join(run, '.arena', 'health.json'), JSON.stringify(health, null, 2));
  console.log(JSON.stringify(health, null, 2));
}

// ---------------------------------------------------------------- pick
function pick(run, letter, note) {
  if (!run || !letter) die('usage: arena.mjs pick <runDir> <letter> [note]');
  const m = readJSON(meta(run));
  const L = letter.toUpperCase();
  const v = m.variants.find((x) => x.letter === L);
  if (!v) die(`no variant ${L}; variants: ${m.variants.map((x) => x.letter).join(', ')}`);
  m.winner = L;
  m.note = note || '';
  fs.writeFileSync(meta(run), JSON.stringify(m, null, 2));
  fs.mkdirSync(ARENA_HOME, { recursive: true });
  fs.appendFileSync(HISTORY, JSON.stringify({
    at: new Date().toISOString(), run: m.run, winner: v.id,
    field: m.variants.map((x) => x.id), note: m.note,
  }) + '\n');
  console.log('Reveal:');
  for (const x of m.variants) console.log(`  ${x.letter}  ${x.name}${x.letter === L ? '   ← winner' : ''}`);
}

// ---------------------------------------------------------------- stats
function stats() {
  if (!fs.existsSync(HISTORY)) return console.log('No arenas recorded yet.');
  const rows = fs.readFileSync(HISTORY, 'utf8').trim().split('\n').map((l) => JSON.parse(l));
  const t = {};
  for (const r of rows) {
    for (const id of r.field) (t[id] ||= { played: 0, won: 0 }).played++;
    t[r.winner].won++;
  }
  const sorted = Object.entries(t).sort((a, b) => b[1].won / b[1].played - a[1].won / a[1].played || b[1].won - a[1].won);
  console.log(`${rows.length} arena(s)\n`);
  for (const [id, s] of sorted) console.log(`${id.padEnd(18)} won ${s.won}/${s.played}  (${Math.round((100 * s.won) / s.played)}%)`);
}

switch (cmd) {
  case 'init': init(pos[0]); break;
  case 'gallery': gallery(pos[0]); break;
  case 'shoot': await shoot(pos[0]); break;
  case 'pick': pick(pos[0], pos[1], pos.slice(2).join(' ')); break;
  case 'stats': stats(); break;
  case 'install': process.exitCode = install(flags.all ? 'all' : pos) ? 1 : 0; break;
  default: die('commands: init | gallery | shoot | pick | stats | install');
}
