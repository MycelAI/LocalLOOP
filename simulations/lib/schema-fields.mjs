// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT
//
// Reads the published schema files, so that "before and after" is measured from
// them and not typed. Before = the frozen folder v0.2.0, after = the current files.

import { join } from 'node:path';
import { readJson } from './core.mjs';
import { PROTOCOL_DIR } from './validate.mjs';

const FILES = { MaterialDNA: 'material-dna', ProductDNA: 'product-dna', Transfer: 'transfer' };
const DIRS = { '0.2.0': ['schemas', 'v0.2.0'], '0.3.0': ['schemas'] };

export function schemaOf(version, type) {
  const schema = readJson(join(PROTOCOL_DIR, ...DIRS[version], `${FILES[type]}.schema.json`));
  if (!schema.$id.includes(`/schemas/v${version}/`)) throw new Error(`${type}: expected schema ${version}, found ${schema.$id}`);
  return schema;
}

/** True if every path (dot notation) is a defined property of the type in that version. */
export function defines(version, type, ...paths) {
  const schema = schemaOf(version, type);
  return paths.every((path) => path.split('.').reduce((node, key) => node?.properties?.[key], schema) !== undefined);
}

export const categories = (version) => new Set(schemaOf(version, 'MaterialDNA').properties.category.enum);

/** One line of the before-and-after table. */
export const change = (measure, unit, total, before, after) => ({ measure, unit, total, before, after, before_version: '0.2.0', after_version: '0.3.0' });
