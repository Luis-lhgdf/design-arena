#!/usr/bin/env node
// Design Arena helper. No dependencies (Playwright is optional, for `shoot`).
//
//   arena.mjs hello   [--lang pt|en]                    opening screen: logo, contenders, how it works
//   arena.mjs init    <runDir> [--only id,id] [--add id,id] [--count N]
//   arena.mjs serve   <runDir> [--no-open]              live arena page in the browser (keep it running)
//   arena.mjs event   <runDir> <letter|all> <start|progress|done|failed> [message...]
//   arena.mjs wait    <runDir>                          exits when the user votes on the page
//   arena.mjs shoot   <runDir> [--only A,B]
//   arena.mjs gallery <runDir>                          static gallery.html (works offline, file://)
//   arena.mjs pick    <runDir> <letter|none> [note...]
//   arena.mjs stats
//   arena.mjs install [--all | id ...]   (init also installs missing contenders on its own)
//   arena.mjs version
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import http from 'node:http';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { execFileSync, spawn } from 'node:child_process';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SKILL_DIR = path.resolve(HERE, '..');
const ARENA_HOME = process.env.DESIGN_ARENA_HOME || path.join(os.homedir(), '.design-arena');
const HISTORY = path.join(ARENA_HOME, 'history.jsonl');
const LETTERS = 'ABCDEFGH';
const VERSION = '0.1.0'; // keep in step with CHANGELOG.md and the git tag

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
const eventsFile = (run) => path.join(run, '.arena', 'events.jsonl');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function contenders() {
  return readJSON(path.join(SKILL_DIR, 'contenders.json')).contenders;
}

function skillDirOf(c) {
  return c.builtin ? null : path.join(ARENA_HOME, 'contenders', c.id, c.skillPath);
}

function isInstalled(c) {
  return c.builtin || fs.existsSync(path.join(skillDirOf(c), 'SKILL.md'));
}

function history() {
  if (!fs.existsSync(HISTORY)) return [];
  return fs.readFileSync(HISTORY, 'utf8').split('\n').filter((l) => l.trim()).map((l) => JSON.parse(l));
}

function standings() {
  const t = {};
  for (const r of history()) {
    for (const id of r.field) (t[id] ||= { played: 0, won: 0 }).played++;
    if (r.winner && t[r.winner]) t[r.winner].won++;
  }
  return Object.entries(t).sort((a, b) => b[1].won / b[1].played - a[1].won / a[1].played || b[1].won - a[1].won);
}

// ---------------------------------------------------------------- hello
// The opening screen. Plain text (no ANSI colors) because the agent pastes it into its reply.
const GLYPHS = {
  D: ['██████╗ ', '██╔══██╗', '██║  ██║', '██║  ██║', '██████╔╝', '╚═════╝ '],
  E: ['███████╗', '██╔════╝', '█████╗  ', '██╔══╝  ', '███████╗', '╚══════╝'],
  S: ['███████╗', '██╔════╝', '███████╗', '╚════██║', '███████║', '╚══════╝'],
  I: ['██╗', '██║', '██║', '██║', '██║', '╚═╝'],
  G: [' ██████╗ ', '██╔════╝ ', '██║  ███╗', '██║   ██║', '╚██████╔╝', ' ╚═════╝ '],
  N: ['███╗   ██╗', '████╗  ██║', '██╔██╗ ██║', '██║╚██╗██║', '██║ ╚████║', '╚═╝  ╚═══╝'],
  A: [' █████╗ ', '██╔══██╗', '███████║', '██╔══██║', '██║  ██║', '╚═╝  ╚═╝'],
  R: ['██████╗ ', '██╔══██╗', '██████╔╝', '██╔══██╗', '██║  ██║', '╚═╝  ╚═╝'],
};
const word = (w) => GLYPHS[w[0]].map((_, row) => w.split('').map((ch) => GLYPHS[ch][row]).join('').trimEnd());

const TXT = {
  pt: {
    tagline: 'um brief · várias escolas de design · um voto às cegas',
    field: 'NA DISPUTA',
    legend: '● entra por padrão   ○ opcional (--add <id>, --baseline)   ↓ baixa no primeiro uso',
    how: 'COMO FUNCIONA',
    steps: [
      'você diz o que quer desenhar',
      'eu escrevo um brief com toda a copy fixa (as mesmas palavras para todas)',
      'a arena abre no navegador; cada skill desenha em paralelo, às cegas (A, B, C...)',
      'cada versão aparece na arena assim que fica pronta',
      'você vota na mais bonita e só então os nomes são revelados',
    ],
    record: 'SEU HISTÓRICO',
    none: 'nenhuma arena ainda',
    arenas: (n) => `${n} arena${n === 1 ? '' : 's'}`,
    fav: 'favorita',
    options: 'OPÇÕES',
  },
  en: {
    tagline: 'one brief · several design schools · one blind vote',
    field: 'IN THE ARENA',
    legend: '● default   ○ opt-in (--add <id>, --baseline)   ↓ downloads on first use',
    how: 'HOW IT WORKS',
    steps: [
      'you say what to design',
      'I write one brief with all the copy fixed (the same words for everyone)',
      'the arena opens in your browser; each skill designs in parallel, blind (A, B, C...)',
      'each version shows up in the arena as soon as it is done',
      'you vote for the most beautiful one, then the names are revealed',
    ],
    record: 'YOUR RECORD',
    none: 'no arenas yet',
    arenas: (n) => `${n} arena${n === 1 ? '' : 's'}`,
    fav: 'favorite',
    options: 'OPTIONS',
  },
};

function hello() {
  const t = String(flags.lang || 'en').toLowerCase().startsWith('pt') ? TXT.pt : TXT.en;
  const out = [...word('DESIGN'), ...word('ARENA'), '', `  ${t.tagline}`, '', `  ${t.field}`];
  const all = contenders();
  const idW = Math.max(...all.map((c) => c.id.length));
  for (const c of all) {
    const dot = c.enabled ? '●' : '○';
    const dl = isInstalled(c) ? ' ' : '↓';
    out.push(`  ${dot} ${c.id.padEnd(idW)}  ${dl} ${c.name}`);
  }
  out.push(`    ${t.legend}`, '', `  ${t.how}`);
  t.steps.forEach((s, i) => out.push(`  ${i + 1}  ${s}`));
  const rows = history();
  const top = standings()[0];
  out.push('', `  ${t.record}`);
  out.push(rows.length ? `  ${t.arenas(rows.length)} · ${t.fav}: ${top[0]} (${top[1].won}/${top[1].played})` : `  ${t.none}`);
  out.push('', `  ${t.options}`, '  --quick   --only a,b   --add x   --baseline');
  console.log(out.join('\n'));
}

// ---------------------------------------------------------------- install
// Downloads (or updates) contender skills from their own repositories. Only the skill folder is
// checked out (sparse, blob-less clone), so each one stays small. Runs git directly (no shell), so
// it behaves the same on Windows, macOS and Linux.
// A contender with "ref" (tag, branch or commit) is pinned to it; without "ref" it follows the
// default branch of its repository.
const SAFE_REF = /^[A-Za-z0-9._/][A-Za-z0-9._/-]*$/;
function install(ids) {
  const all = contenders().filter((c) => !c.builtin);
  const list = ids === 'all' ? all : ids.length ? all.filter((c) => ids.includes(c.id)) : all.filter((c) => c.enabled);
  const git = (args, opts = {}) => execFileSync('git', args, { stdio: ['ignore', 'ignore', 'inherit'], ...opts });
  try { execFileSync('git', ['--version'], { stdio: 'ignore' }); } catch { die('git is required: https://git-scm.com/downloads'); }
  const checkout = (dir, ref) => {
    git(['-C', dir, 'fetch', '-q', '--depth', '1', 'origin', ref || 'HEAD']);
    git(['-C', dir, 'checkout', '-q', '--detach', 'FETCH_HEAD']);
  };

  let failed = 0;
  for (const c of list) {
    const dir = path.join(ARENA_HOME, 'contenders', c.id);
    if (!/^https:\/\//.test(c.repo || '')) { failed++; console.error(`  ✗ ${c.id}: repo must be an https:// URL in contenders.json`); continue; }
    if (c.ref && !SAFE_REF.test(c.ref)) { failed++; console.error(`  ✗ ${c.id}: invalid ref "${c.ref}" in contenders.json`); continue; }
    const pin = c.ref ? ` @ ${c.ref}` : '';
    try {
      if (isInstalled(c) && fs.existsSync(path.join(dir, '.git'))) {
        console.error(`↻ updating ${c.id}${pin}`);
        try { checkout(dir, c.ref); } catch { console.error(`  (could not update ${c.id}, keeping the installed copy)`); }
      } else {
        console.error(`↓ installing ${c.id} from ${c.repo}${pin}`);
        fs.rmSync(dir, { recursive: true, force: true });
        fs.mkdirSync(path.dirname(dir), { recursive: true });
        git(['clone', '-q', '--depth', '1', '--filter=blob:none', '--sparse', '--no-checkout', '--', c.repo, dir]);
        git(['-C', dir, 'sparse-checkout', 'set', '--no-cone', `/${c.skillPath}/`, '/LICENSE*', '/README*']);
        checkout(dir, c.ref);
      }
    } catch (e) {
      console.error(`  ✗ ${c.id}: ${e.message.split('\n')[0]}`);
    }
    if (isInstalled(c)) {
      let rev = '';
      try { rev = execFileSync('git', ['-C', dir, 'rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).trim(); } catch {}
      console.error(`  ✓ ${c.id}${rev ? ` (${rev})` : ''}`);
    } else { failed++; console.error(`  ✗ ${c.id}: SKILL.md not found at ${c.skillPath} (fix skillPath or ref in contenders.json)`); }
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

// ---------------------------------------------------------------- events
// Every contender (and the orchestrator) appends one JSON line per event to .arena/events.jsonl.
// The live page derives each letter's status from these lines. Appends are tiny, so parallel
// writers do not clobber each other the way rewriting a shared JSON file would.
const EVENT_TYPES = ['start', 'progress', 'done', 'failed'];

function event(run, which, type, msg) {
  if (!run || !which || !EVENT_TYPES.includes(type)) die(`usage: arena.mjs event <runDir> <letter|all> <${EVENT_TYPES.join('|')}> [message]`);
  const m = readJSON(meta(run));
  const letters = which.toLowerCase() === 'all' ? m.variants.map((v) => v.letter) : which.toUpperCase().split(',');
  for (const L of letters) if (!m.variants.some((v) => v.letter === L)) die(`no variant ${L}`);
  const lines = letters.map((L) => JSON.stringify({ ts: Date.now(), letter: L, type, msg: (msg || '').slice(0, 240) })).join('\n') + '\n';
  fs.appendFileSync(eventsFile(run), lines);
}

function readEvents(run) {
  const f = eventsFile(run);
  if (!fs.existsSync(f)) return [];
  const out = [];
  for (const l of fs.readFileSync(f, 'utf8').split('\n')) {
    if (!l.trim()) continue;
    try { out.push(JSON.parse(l)); } catch { /* half-written line: skip */ }
  }
  return out;
}

// ---------------------------------------------------------------- state
// Everything the arena page needs. Before the vote it never says which skill is behind a letter,
// and it masks contender names out of progress messages in case a subagent slips.
function buildState(run) {
  const m = readJSON(meta(run));
  const briefPath = path.join(run, 'brief.md');
  const brief = fs.existsSync(briefPath) ? fs.readFileSync(briefPath, 'utf8') : null;
  const title = brief ? (brief.match(/^#\s+(.+)$/m) || [, ''])[1] : '';
  const healthPath = path.join(run, '.arena', 'health.json');
  const health = fs.existsSync(healthPath) ? readJSON(healthPath) : {};
  const revealed = m.winner !== undefined;
  const all = contenders();
  const secrets = revealed ? [] : all.flatMap((c) => [c.id, c.name, c.name.replace(/\s*\(.*\)$/, ''), c.repo && c.repo.split('/').pop()]).filter((s) => s && s.length > 3).sort((a, b) => b.length - a.length); // longest first: "Taste Skill" before "taste"
  const mask = (s) => secrets.reduce((acc, x) => acc.split(new RegExp(x.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&'), 'gi')).join('•••'), s || '');

  const evs = readEvents(run);
  const variants = m.variants.map((v) => {
    const mine = evs.filter((e) => e.letter === v.letter);
    let status = 'queued', startedAt = null, finishedAt = null, failNote = '';
    for (const e of mine) {
      if (e.type === 'start') {
        // A new start (also a relaunch after a failure) resets the clock.
        status = 'working'; startedAt = e.ts; finishedAt = null;
      } else if (e.type === 'progress') {
        if (status === 'queued') { status = 'working'; startedAt = e.ts; }
      } else if (e.type === 'done' || e.type === 'failed') {
        if (status !== e.type) finishedAt = e.ts; // a repeated "done" keeps the first time
        status = e.type;
        startedAt ||= e.ts;
        if (e.type === 'failed') failNote = e.msg || '';
      }
    }
    const file = path.join(v.outDir, 'index.html');
    let hasDraft = false, draftUpdatedAt = null;
    if (fs.existsSync(file)) { hasDraft = true; draftUpdatedAt = fs.statSync(file).mtimeMs; }
    const problems = [...((health[v.letter] && health[v.letter].problems) || [])];
    if (status === 'done' && !hasDraft) { status = 'failed'; problems.unshift('no index.html was produced'); }
    if (status === 'failed' && failNote) problems.unshift(mask(failNote));
    const log = mine.filter((e) => e.msg).slice(-6).map((e) => ({ ts: e.ts, type: e.type, msg: mask(e.msg) }));
    return {
      letter: v.letter, status, startedAt, finishedAt, hasDraft, draftUpdatedAt, problems, log,
      ...(revealed ? { id: v.id, name: v.name, winner: m.winner === v.letter } : { winner: false }),
    };
  });
  const pending = variants.some((v) => v.status === 'queued' || v.status === 'working');
  const phase = revealed ? 'revealed' : !brief ? 'brief' : pending ? 'drawing' : 'vote';
  return {
    title, brief, runName: path.basename(m.run), created: Date.parse(m.created), now: Date.now(), phase,
    revealed, winner: revealed ? m.winner : null, note: m.note || '',
    roster: [...new Set(m.variants.map((v) => v.name))].sort(), variants,
  };
}

function renderPage(mode, state, extra = {}) {
  const tpl = fs.readFileSync(path.join(HERE, 'arena-page.html'), 'utf8');
  const boot = JSON.stringify({ mode, state, ...extra }).replace(/</g, '\\u003c');
  return tpl.replace('__ARENA_BOOT__', boot);
}

// ---------------------------------------------------------------- serve
// Local server for the live arena. Same hardening as Carcará's screens: listens on 127.0.0.1 only,
// a random key is required (in the URL on first load, then a SameSite cookie so the variants'
// relative assets load), and the Host header must match, which blocks DNS rebinding.
function openBrowser(url) {
  if (flags['no-open'] || process.env.DESIGN_ARENA_NO_BROWSER) return;
  try {
    const [c, a] = process.platform === 'win32' ? ['cmd', ['/c', 'start', '""', url.replace(/&/g, '^&')]]
      : process.platform === 'darwin' ? ['open', [url]] : ['xdg-open', [url]];
    const p = spawn(c, a, { detached: true, stdio: 'ignore', windowsVerbatimArguments: process.platform === 'win32' });
    p.on('error', () => {});
    p.unref();
  } catch { /* the URL is printed anyway */ }
}

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.avif': 'image/avif',
  '.ico': 'image/x-icon', '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.otf': 'font/otf',
  '.mp4': 'video/mp4', '.webm': 'video/webm', '.txt': 'text/plain; charset=utf-8', '.md': 'text/plain; charset=utf-8',
};

async function serve(runArg) {
  if (!runArg) die('usage: arena.mjs serve <runDir> [--no-open]');
  const run = path.resolve(runArg);
  if (!fs.existsSync(meta(run))) die(`no arena in ${run}: run init first`);
  const infoPath = path.join(run, '.arena', 'server.json');

  // Already running for this run? Just reopen the page.
  if (fs.existsSync(infoPath)) {
    try {
      const info = readJSON(infoPath);
      const r = await fetch(new URL('api/ping', info.url).href.replace(/\?.*$/, '') + `?key=${info.key}`, { signal: AbortSignal.timeout(1500) });
      if (r.ok) { openBrowser(info.url); console.log(JSON.stringify({ url: info.url, reused: true })); return; }
    } catch { /* stale: start a new one */ }
  }

  const key = crypto.randomBytes(16).toString('hex');
  let port = 0;
  let idle;
  const IDLE_MS = 20 * 60e3;
  const touch = () => { clearTimeout(idle); idle = setTimeout(() => { try { fs.rmSync(infoPath, { force: true }); } catch {} process.exit(0); }, IDLE_MS); };

  const allowed = (req, url) => {
    if (req.headers.host !== `127.0.0.1:${port}`) return false;
    const cookie = /(?:^|;\s*)arena=([a-f0-9]+)/.exec(req.headers.cookie || '');
    const got = url.searchParams.get('key') || (cookie && cookie[1]) || '';
    return got.length === key.length && crypto.timingSafeEqual(Buffer.from(got), Buffer.from(key));
  };

  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://127.0.0.1');
    const send = (code, type, body, headers = {}) => { res.writeHead(code, { 'content-type': type, 'cache-control': 'no-store', ...headers }); res.end(body); };
    if (!allowed(req, url)) return send(403, 'text/plain; charset=utf-8', 'forbidden');
    touch();
    try {
      if (url.pathname === '/' && req.method === 'GET') {
        return send(200, 'text/html; charset=utf-8', renderPage('live', buildState(run)), { 'set-cookie': `arena=${key}; Path=/; HttpOnly; SameSite=Strict` });
      }
      if (url.pathname === '/api/ping') return send(200, 'application/json', '{"ok":true}');
      if (url.pathname === '/api/state') return send(200, 'application/json', JSON.stringify(buildState(run)));
      if (url.pathname === '/api/vote' && req.method === 'POST') {
        let body = '';
        for await (const chunk of req) { body += chunk; if (body.length > 8192) return send(413, 'text/plain', 'too large'); }
        const { letter, note } = JSON.parse(body || '{}');
        const st = buildState(run);
        if (st.revealed) return send(409, 'application/json', JSON.stringify({ error: 'already voted' }));
        if (st.phase !== 'vote') return send(409, 'application/json', JSON.stringify({ error: 'still drawing' }));
        doPick(run, String(letter || ''), String(note || '').slice(0, 1000));
        writeGallery(run);
        console.log(`vote: ${String(letter).toUpperCase()}`);
        return send(200, 'application/json', JSON.stringify(buildState(run)));
      }
      if (req.method !== 'GET') return send(405, 'text/plain', 'method not allowed');
      // Static files of the run: the variants (A/index.html and their assets) and screenshots.
      let file = path.resolve(run, decodeURIComponent(url.pathname).replace(/^\/+/, ''));
      if (file !== run && !file.startsWith(run + path.sep)) return send(403, 'text/plain', 'forbidden');
      if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
      if (!fs.existsSync(file)) return send(404, 'text/plain', 'not found');
      res.writeHead(200, { 'content-type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-store' });
      fs.createReadStream(file).pipe(res);
    } catch (e) {
      if (!res.headersSent) send(500, 'text/plain; charset=utf-8', e.message);
    }
  });

  await new Promise((resolve, reject) => { server.on('error', reject); server.listen(0, '127.0.0.1', resolve); });
  port = server.address().port;
  const pageUrl = `http://127.0.0.1:${port}/?key=${key}`;
  fs.writeFileSync(infoPath, JSON.stringify({ url: pageUrl, key, pid: process.pid }, null, 2));
  const cleanup = () => { try { fs.rmSync(infoPath, { force: true }); } catch {} process.exit(0); };
  process.on('SIGINT', cleanup);
  process.on('SIGTERM', cleanup);
  touch();
  console.log(JSON.stringify({ url: pageUrl }));
  openBrowser(pageUrl);
}

// ---------------------------------------------------------------- wait
// Run in the background after the gallery is ready: it exits (and so wakes the agent) as soon as
// the user votes on the page. If they answer in the chat instead, the agent runs `pick` itself.
async function wait(run) {
  if (!run) die('usage: arena.mjs wait <runDir>');
  const deadline = Date.now() + 6 * 3600e3;
  while (Date.now() < deadline) {
    const m = readJSON(meta(run));
    if (m.winner !== undefined) return console.log(revealText(m));
    await sleep(2000);
  }
  console.log('No vote yet.');
}

// ---------------------------------------------------------------- shoot
async function shoot(run) {
  if (!run) die('usage: arena.mjs shoot <runDir> [--only A,B]');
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
  const only = typeof flags.only === 'string' ? flags.only.toUpperCase().split(',') : null;
  const shots = path.join(run, '.arena', 'shots');
  fs.mkdirSync(shots, { recursive: true });
  const healthPath = path.join(run, '.arena', 'health.json');
  const health = fs.existsSync(healthPath) ? readJSON(healthPath) : {};
  const browser = await chromium.launch();
  for (const v of m.variants) {
    if (only && !only.includes(v.letter)) continue;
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
  fs.writeFileSync(healthPath, JSON.stringify(health, null, 2));
  console.log(JSON.stringify(health, null, 2));
}

// ---------------------------------------------------------------- gallery
// Same page as the live arena, frozen with the current state, so it opens from disk with no server.
function writeGallery(run) {
  const out = path.join(run, 'gallery.html');
  fs.writeFileSync(out, renderPage('static', buildState(run)));
  return path.resolve(out);
}

// ---------------------------------------------------------------- pick
function revealText(m) {
  const lines = ['Reveal:'];
  for (const x of m.variants) lines.push(`  ${x.letter}  ${x.name}${x.letter === m.winner ? '   ← winner' : ''}`);
  if (m.winner === 'none') lines.push('  (no winner: none of them convinced the user)');
  if (m.note) lines.push(`  note: ${m.note}`);
  return lines.join('\n');
}

function doPick(run, letter, note) {
  const m = readJSON(meta(run));
  const L = letter.toUpperCase();
  const none = ['NONE', 'NENHUMA', 'NENHUM', '-'].includes(L);
  const v = m.variants.find((x) => x.letter === L);
  if (!v && !none) throw new Error(`no variant ${L}; variants: ${m.variants.map((x) => x.letter).join(', ')} (or "none")`);
  m.winner = none ? 'none' : L;
  m.note = note || '';
  fs.writeFileSync(meta(run), JSON.stringify(m, null, 2));
  fs.mkdirSync(ARENA_HOME, { recursive: true });
  fs.appendFileSync(HISTORY, JSON.stringify({
    at: new Date().toISOString(), run: m.run, winner: none ? null : v.id,
    field: m.variants.map((x) => x.id), note: m.note,
  }) + '\n');
  return m;
}

function pick(run, letter, note) {
  if (!run || !letter) die('usage: arena.mjs pick <runDir> <letter|none> [note]');
  let m;
  try { m = doPick(run, letter, note); } catch (e) { die(e.message); }
  writeGallery(run);
  console.log(revealText(m));
}

// ---------------------------------------------------------------- stats
function stats() {
  const rows = history();
  if (!rows.length) return console.log('No arenas recorded yet.');
  console.log(`${rows.length} arena(s)\n`);
  for (const [id, s] of standings()) console.log(`${id.padEnd(18)} won ${s.won}/${s.played}  (${Math.round((100 * s.won) / s.played)}%)`);
}

switch (cmd) {
  case 'hello': hello(); break;
  case 'init': init(pos[0]); break;
  case 'serve': await serve(pos[0]); break;
  case 'event': event(pos[0], pos[1], pos[2], pos.slice(3).join(' ')); break;
  case 'wait': await wait(pos[0]); break;
  case 'gallery': if (!pos[0]) die('usage: arena.mjs gallery <runDir>'); console.log(writeGallery(pos[0])); break;
  case 'shoot': await shoot(pos[0]); break;
  case 'pick': pick(pos[0], pos[1], pos.slice(2).join(' ')); break;
  case 'stats': stats(); break;
  case 'install': process.exitCode = install(flags.all ? 'all' : pos) ? 1 : 0; break;
  case 'version': case '--version': case '-v': console.log(VERSION); break;
  default: die('commands: hello | init | serve | event | wait | shoot | gallery | pick | stats | install | version');
}
