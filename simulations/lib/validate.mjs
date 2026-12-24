// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT
//
// Validates generated payloads against the canonical protocol/schemas with the
// AJV already installed in protocol/node_modules.

import { createRequire } from 'node:module';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

// In the monorepo simulations/ sits next to protocol/. LOOP_PROTOCOL_DIR overrides it.
export const PROTOCOL_DIR = resolve(process.env.LOOP_PROTOCOL_DIR ?? join(import.meta.dirname, '..', '..', 'protocol'));

const FILE_BY_TYPE = {
  MaterialDNA: 'material-dna.schema.json',
  ProductDNA: 'product-dna.schema.json',
  Offer: 'offer.schema.json',
  Match: 'match.schema.json',
  Transfer: 'transfer.schema.json',
};

export function createValidator() {
  if (!existsSync(join(PROTOCOL_DIR, 'node_modules', 'ajv'))) throw new Error(`run npm ci in ${PROTOCOL_DIR} first`);
  const require = createRequire(join(PROTOCOL_DIR, 'package.json'));
  const Ajv2020 = require('ajv/dist/2020');
  const Ajv = Ajv2020.default ?? Ajv2020;
  const formats = require('ajv-formats');
  const ajv = new Ajv({ strict: false, allErrors: true });
  ajv.addMetaSchema(require('ajv/dist/refs/json-schema-draft-07.json'));
  (formats.default ?? formats)(ajv);
  const dir = join(PROTOCOL_DIR, 'schemas');
  const ids = {};
  for (const f of readdirSync(dir).filter((n) => n.endsWith('.schema.json'))) {
    const schema = JSON.parse(readFileSync(join(dir, f), 'utf8'));
    ajv.addSchema(schema, schema.$id ?? f);
    ids[f] = schema.$id ?? f;
  }
  return (payload) => {
    const file = FILE_BY_TYPE[payload['@type']];
    if (!file) throw new Error(`no schema for ${payload['@type']}`);
    const check = ajv.getSchema(ids[file]);
    if (!check(payload)) throw new Error(`${payload.id}: ${ajv.errorsText(check.errors)}`);
  };
}
