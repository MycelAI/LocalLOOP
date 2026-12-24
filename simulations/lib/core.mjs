// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT
//
// Shared, dependency-free helpers for the scenario simulations. Everything is
// deterministic: no clock, no Math.random, no network.

import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

/** Great-circle distance in km (mean Earth radius). */
export function haversineKm(a, b) {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLon = (b.lon - a.lon) * rad;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371.0088 * Math.asin(Math.sqrt(h));
}

/** Seeded PRNG (mulberry32): same seed, same sequence, on every machine. */
export function prng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * LoopCost of one transfer (SPECIFICATION.md §7).
 * basePrice is the price of the whole lot, in LC.
 *   model 'spec-0.2.0'  DistanceCost = km x 0.02 LC, independent of mass
 *   model 'tonne-km'    DistanceCost = km x tonnes x ratePerTkm (NOT in the spec: a proposal)
 */
export function loopCost({ basePrice, originSignal = 0, destinationSignal = 0, km, tonnes, sameNode = false, model = 'spec-0.2.0', ratePerTkm }) {
  if (sameNode) return { base: basePrice, exportPenalty: 0, importPenalty: 0, distanceCost: 0, total: basePrice };
  const exportPenalty = basePrice * originSignal;
  const importPenalty = basePrice * destinationSignal;
  let distanceCost;
  if (model === 'spec-0.2.0') distanceCost = km * 0.02;
  else if (model === 'tonne-km') {
    if (!(ratePerTkm >= 0)) throw new Error('tonne-km model needs ratePerTkm');
    distanceCost = km * tonnes * ratePerTkm;
  } else throw new Error(`unknown LoopCost model ${model}`);
  return { base: basePrice, exportPenalty, importPenalty, distanceCost, total: basePrice + exportPenalty + importPenalty + distanceCost };
}

export const sha256File = (path) => createHash('sha256').update(readFileSync(path)).digest('hex');
export const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'));
export const round = (x, digits = 0) => {
  const f = 10 ** digits;
  return Math.round((x + Number.EPSILON) * f) / f;
};
export const sum = (xs) => xs.reduce((a, b) => a + b, 0);

/** Stable JSON (sorted keys, two spaces, trailing newline) so --check can compare bytes. */
export function stableJson(value) {
  const sort = (v) =>
    Array.isArray(v)
      ? v.map(sort)
      : v && typeof v === 'object'
        ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, sort(v[k])]))
        : v;
  return `${JSON.stringify(sort(value), null, 2)}\n`;
}

const REQUIRED = ['id', 'title', 'question', 'status', 'finding', 'inputs', 'assumptions', 'results', 'sensitivity', 'limits', 'regulation', 'payloads'];

/** Contract every scenario result must meet; run-all and the tests enforce it. */
export function assertResult(r) {
  for (const k of REQUIRED) if (!(k in r)) throw new Error(`${r.id ?? '?'}: result lacks "${k}"`);
  if (r.status !== 'modelled scenario, lab demo only') throw new Error(`${r.id}: status must be the lab-demo label`);
  for (const i of r.inputs) for (const k of ['name', 'publisher', 'table', 'year', 'url', 'licence', 'attribution', 'retrieved', 'source_sha256', 'fixture'])
    if (!i[k]) throw new Error(`${r.id}: input ${i.name ?? '?'} lacks "${k}"`);
  for (const a of r.assumptions) for (const k of ['name', 'value', 'why', 'range']) if (!(k in a)) throw new Error(`${r.id}: assumption ${a.name ?? '?'} lacks "${k}"`);
  if (!r.sensitivity.length) throw new Error(`${r.id}: no sensitivity sweep`);
  const bad = JSON.stringify(r).match(/\b(compliant|certified|proven savings|pilot city|participating cit)/i);
  if (bad) throw new Error(`${r.id}: prohibited claim wording "${bad[0]}"`);
  return r;
}
