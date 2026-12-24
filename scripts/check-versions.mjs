// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

// The README badges, the protocol version table and the compliance page must
// show the versions in the package.json files.
// node scripts/check-versions.mjs [--write]

import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..');
const version = (tree) => JSON.parse(readFileSync(join(root, tree, 'package.json'), 'utf8')).version;
const badges = [
  ['README.md', 'backend', version('apps/backend')],
  ['README.md', 'site', version('apps/site')],
  ['README.md', 'protocol', version('protocol')],
  ['protocol/README.md', 'package', version('protocol')],
];
const write = process.argv.includes('--write');
let failed = false;

for (const [file, name, want] of badges) {
  const path = join(root, file);
  const text = readFileSync(path, 'utf8');
  const badge = new RegExp(`(\\[!\\[${name} )?([0-9.]*)(\\]\\([^)]*)?badge/${name}-([0-9]+\\.[0-9]+\\.[0-9]+)-`);
  const match = text.match(badge);
  const line = match ? text.slice(0, match.index).split('\n').length : 1;
  const shown = match?.[4];
  const alt = match?.[1] ? match[2] : want;
  if (shown === want && alt === want) continue;
  if (write && match) {
    writeFileSync(path, text.replace(badge, (all) => all.replaceAll(shown, want).replace(`[${name} ${alt}]`, `[${name} ${want}]`)));
    console.log(`${file}:${line} ${name} badge set to ${want}`);
  } else {
    console.error(`${file}:${line} ${name} badge shows ${shown ?? 'nothing'}, package.json says ${want}. Run node scripts/check-versions.mjs --write`);
    failed = true;
  }
}
const current = [
  ['protocol/CHANGELOG.md', /^\| ([0-9.]+) \|[^|]*\| \*\*Current\*\* \|/m, 'Version table'],
  ['apps/backend/docs/SPEC-COMPLIANCE.md', /loop-protocol \*\*v([0-9.]+)\*\*/, 'Checked version'],
];
for (const [file, pattern, name] of current) {
  const shown = readFileSync(join(root, file), 'utf8').match(pattern)?.[1];
  if (shown === version('protocol')) continue;
  console.error(`${file}: ${name} says ${shown ?? 'nothing'}, protocol/package.json says ${version('protocol')}`);
  failed = true;
}
if (!failed) console.log('README badges, version table and compliance page match the package versions');
process.exit(failed ? 1 : 0);
