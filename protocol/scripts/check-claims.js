// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

// Rejects wording that calls LOOP aligned with, ready for or compliant with a
// law or a passport system. Denials and quotations are allowed line by line.

const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const site = path.join(root, '..', 'apps', 'site', 'app');
const CLAIM = /(DPP|ESPR|UNTP|DIWASS|PPWR|NKWS|GDPR|Battery Passport)[\s/-]*(aligned|ready|compliant)/i;
// [file, exact line text]: lines that deny the claim or record history.
const ALLOWED = require('./claims-allowlist.json');

const walk = (dir, wanted, skip = []) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
  const full = path.join(dir, entry.name);
  if (skip.some((part) => full.includes(part))) return [];
  return entry.isDirectory() ? walk(full, wanted, skip) : wanted(entry.name) ? [full] : [];
});
const markdown = (name) => name.endsWith('.md');
const files = [
  path.join(root, 'SPECIFICATION.md'),
  path.join(root, 'README.md'),
  ...walk(path.join(root, 'schemas'), (name) => name.endsWith('.json')),
  ...walk(path.join(root, 'docs'), markdown, [path.join('docs', 'audit')]),
  ...walk(path.join(root, 'profiles'), (name) => name === 'README.md'),
  ...(fs.existsSync(site) ? walk(site, (name) => name.endsWith('.jsx')) : []),
];

let failed = false;
for (const file of files) {
  const name = path.relative(path.join(root, '..'), file);
  fs.readFileSync(file, 'utf8').split('\n').forEach((line, i) => {
    if (!CLAIM.test(line) || ALLOWED.some(([f, text]) => f === name && text === line.trim())) return;
    console.error(`${name}:${i + 1} unsupported claim: ${line.trim()}`);
    failed = true;
  });
}
if (failed) process.exit(1);
console.log(`no unsupported regulatory claims in ${files.length} files`);
