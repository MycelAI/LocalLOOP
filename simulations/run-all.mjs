// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT
//
// node run-all.mjs          recompute scenarios/<id>/result.json
// node run-all.mjs --check  fail if a committed result differs from a fresh run

import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { assertResult, stableJson } from './lib/core.mjs';
import { createValidator } from './lib/validate.mjs';

const root = join(import.meta.dirname, 'scenarios');
const check = process.argv.includes('--check');
const validate = createValidator();
let failed = false;
for (const id of readdirSync(root).sort()) {
  const entry = join(root, id, 'scenario.mjs');
  if (!existsSync(entry)) continue;
  const { run } = await import(entry);
  const result = assertResult(await run());
  result.payloads.forEach(validate);
  const text = stableJson(result);
  const out = join(root, id, 'result.json');
  if (check) {
    const same = existsSync(out) && readFileSync(out, 'utf8') === text;
    console.log(`${same ? 'ok     ' : 'DIFFERS'} ${id}`);
    failed ||= !same;
  } else {
    writeFileSync(out, text);
    console.log(`wrote ${id}/result.json (${result.payloads.length} payloads valid)`);
  }
}
process.exit(failed ? 1 : 0);
