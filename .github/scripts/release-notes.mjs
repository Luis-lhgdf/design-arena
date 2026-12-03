#!/usr/bin/env node
// Prints the CHANGELOG.md section of one version, for the GitHub Release notes:
//   node .github/scripts/release-notes.mjs 0.1.0
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const version = process.argv[2];
if (!version) { console.error('usage: release-notes.mjs <version>'); process.exit(1); }
const file = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'CHANGELOG.md');
const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
const start = lines.findIndex((l) => l.startsWith(`## [${version}]`));
if (start < 0) { console.error(`no "## [${version}]" section in CHANGELOG.md`); process.exit(1); }
let end = lines.findIndex((l, i) => i > start && (l.startsWith('## [') || /^\[[^\]]+\]: /.test(l)));
if (end < 0) end = lines.length;
const notes = lines.slice(start + 1, end).join('\n').trim();
if (!notes) { console.error(`the ${version} section is empty`); process.exit(1); }
console.log(notes);
