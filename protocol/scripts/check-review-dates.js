// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

// Fails when a claim has expired or a review is overdue and the document does
// not say so. Runs weekly in protocol.yml, not in the required gate, so a date
// that passes does not block unrelated work. CLAIMS_TODAY=YYYY-MM-DD for tests.

const fs = require('fs');
const path = require('path');

const docs = path.join(__dirname, '..', 'docs');
const DAY = 86_400_000;
const today = Date.parse(process.env.CLAIMS_TODAY ?? new Date().toISOString().slice(0, 10));
const problems = [];

function check(file, { due, what, notice }) {
  const full = path.join(docs, file);
  if (!fs.existsSync(full)) return;
  const text = fs.readFileSync(full, 'utf8');
  const date = due(text);
  if (date === null) return;
  if (Number.isNaN(date)) problems.push(`${file}: no readable ${what} date`);
  else if (date < today && !notice.test(text)) problems.push(`${file}: ${what} passed on ${new Date(date).toISOString().slice(0, 10)} and the document does not say so`);
  else if (date >= today && date - today <= 14 * DAY) console.warn(`warning: ${file}: ${what} on ${new Date(date).toISOString().slice(0, 10)}`);
}

const dateAfter = (pattern) => (text) => Date.parse(text.match(pattern)?.[1]);
const reviewDue = (text) => dateAfter(/Last reviewed:?\**:?\s*(\d{4}-\d{2}-\d{2})/i)(text) + 90 * DAY;

check('governance/pilot-readiness/PILOT-READINESS-CLAIM.md', {
  due: dateAfter(/\*\*Expiry:\*\*\s*(\d{4}-\d{2}-\d{2})/), what: 'expiry', notice: /Status: Expired/,
});
check('governance/scenario-claims.md', {
  // Not signed yet: nothing is published under it, so nothing can expire.
  due: (text) => (/\| Status \| Prepared, not signed \|/.test(text) ? null : dateAfter(/\| Expiry \| (\d{4}-\d{2}-\d{2})/)(text)),
  what: 'expiry', notice: /\| Status \| Expired/,
});
for (const file of ['compliance/dpia-lite.md', 'compliance/threat-model.md', 'dpia-lite.md', 'threat-model.md', 'security/threat-model.md']) {
  check(file, { due: reviewDue, what: 'review', notice: /Review overdue/i });
}

for (const problem of problems) console.error(problem);
if (problems.length) process.exit(1);
console.log('no expired claim or overdue review without a notice');
