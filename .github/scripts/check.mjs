#!/usr/bin/env node
// Repository checks, run by CI and by contributors before a pull request:
//   node .github/scripts/check.mjs
// No dependencies.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const ARENA = path.join(ROOT, 'skills', 'design-arena', 'scripts', 'arena.mjs');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const errors = [];
const check = (ok, msg) => { if (!ok) errors.push(msg); };

// 1. arena.mjs parses and runs (against an empty, throwaway home).
try { execFileSync(process.execPath, ['--check', ARENA], { stdio: 'pipe' }); }
catch (e) { errors.push(`arena.mjs does not parse:\n${e.stderr}`); }
const home = fs.mkdtempSync(path.join(os.tmpdir(), 'arena-check-'));
const run = (...args) => execFileSync(process.execPath, [ARENA, ...args], {
  encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, DESIGN_ARENA_HOME: home },
});
let version = '';
try { version = run('version').trim(); } catch (e) { errors.push(`arena.mjs version failed: ${e.message}`); }
for (const lang of ['en', 'pt']) {
  try { check(run('hello', '--lang', lang).trim().length > 0, `hello --lang ${lang} printed nothing`); }
  catch (e) { errors.push(`arena.mjs hello --lang ${lang} failed: ${e.message}`); }
}
fs.rmSync(home, { recursive: true, force: true });

// 2. Version is semver and matches the changelog (and the tag, when CI runs on one).
check(/^\d+\.\d+\.\d+(-[\w.]+)?$/.test(version), `VERSION "${version}" is not semver`);
const changelog = read('CHANGELOG.md');
check(changelog.includes(`## [${version}]`), `CHANGELOG.md has no "## [${version}]" section`);
const tag = process.env.GITHUB_REF_TYPE === 'tag' ? process.env.GITHUB_REF_NAME : '';
if (tag) check(tag === `v${version}`, `tag ${tag} does not match VERSION ${version}`);

// 3. SKILL.md frontmatter.
const fm = /^---\r?\n([\s\S]*?)\r?\n---/.exec(read('skills/design-arena/SKILL.md'));
check(fm, 'SKILL.md has no frontmatter');
if (fm) {
  check(/^name:\s*design-arena\s*$/m.test(fm[1]), 'SKILL.md frontmatter: name must be design-arena');
  check(/^description:/m.test(fm[1]), 'SKILL.md frontmatter: description is missing');
}

// 4. contenders.json.
let list = [];
try { list = JSON.parse(read('skills/design-arena/contenders.json')).contenders; }
catch (e) { errors.push(`contenders.json is not valid JSON: ${e.message}`); }
check(Array.isArray(list) && list.length > 0, 'contenders.json: "contenders" must be a non-empty array');
const readmes = ['README.md', 'README.pt-BR.md'].map(read);
const ids = new Set();
for (const c of list || []) {
  const where = `contender "${c.id}"`;
  check(/^[a-z0-9][a-z0-9-]*$/.test(c.id || ''), `${where}: id must be lowercase letters, digits and dashes`);
  check(!ids.has(c.id), `${where}: duplicate id`);
  ids.add(c.id);
  check(typeof c.name === 'string' && c.name, `${where}: name is missing`);
  check(typeof c.enabled === 'boolean', `${where}: enabled must be true or false`);
  readmes.forEach((text, i) => check(text.includes(`\`${c.id}\``), `${where}: missing from the Contenders table in ${i ? 'README.pt-BR.md' : 'README.md'}`));
  if (c.builtin) continue;
  check(/^https:\/\/[\w.-]+\/[\w.-]+\/[\w.-]+$/.test(c.repo || ''), `${where}: repo must be an https URL like https://github.com/owner/repo`);
  check(typeof c.skillPath === 'string' && c.skillPath && !c.skillPath.startsWith('/') && !c.skillPath.split('/').includes('..'), `${where}: skillPath must be a relative path`);
  check(typeof c.license === 'string' && c.license, `${where}: license is missing`);
  if (c.ref !== undefined) check(/^[A-Za-z0-9._/][A-Za-z0-9._/-]*$/.test(c.ref), `${where}: invalid ref`);
}

// 5. Local links and images in the docs point to files that exist.
for (const doc of ['README.md', 'README.pt-BR.md', 'CONTRIBUTING.md', 'SECURITY.md']) {
  for (const [, target] of read(doc).matchAll(/\]\(([^)\s#]+)(?:#[^)]*)?\)/g)) {
    if (/^[a-z]+:/i.test(target)) continue;
    check(fs.existsSync(path.join(ROOT, target)), `${doc}: broken link ${target}`);
  }
}

if (errors.length) {
  console.error(`✗ ${errors.length} problem(s):\n- ${errors.join('\n- ')}`);
  process.exit(1);
}
console.log(`✓ all checks passed (v${version}, ${list.length} contenders)`);
