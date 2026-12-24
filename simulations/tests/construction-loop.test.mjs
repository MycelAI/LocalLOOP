// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import assert from 'node:assert/strict';
import { existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { assertResult, readJson, stableJson, sum } from '../lib/core.mjs';
import { createValidator, PROTOCOL_DIR } from '../lib/validate.mjs';
import { assign, drawYear, gapDays, inWindow, matchYear, orderLead, pairProbability, splitArea } from '../scenarios/construction-loop/model.mjs';
import { BASE, CLASSES, LEAD_DAYS, addRemovals, reusableKgPerM2, run } from '../scenarios/construction-loop/scenario.mjs';

const dir = join(import.meta.dirname, '..', 'fixtures', 'construction-loop');
const result = await run();
const { published, derived, modelled } = result.results;
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg ?? ''} ${a} vs ${b}`);
const removal = (land) => derived.removals_2025_by_land.find((r) => r.land === land);
const byType = (type) => result.payloads.filter((p) => p['@type'] === type);

const CITY_INPUT = ['Berlin', 'Hamburg'].map((city) => ({
  city,
  removals: ['residential', 'non_residential'].map((b) => ({ building: b, buildings: removal(city)[b].buildings_at_least, area_m2: 1000 * removal(city)[b].floor_area_1000m2_at_least })),
  housing: [{ count: 600, area_m2: 70 }, { count: 400, area_m2: 1200 }],
}));

test('result meets the shared contract and is deterministic', async () => {
  assertResult(result);
  assert.equal(stableJson(await run()), stableJson(result));
});

test('fixtures are small and carry their source', () => {
  for (const f of readdirSync(dir)) {
    assert.ok(statSync(join(dir, f)).size < 60_000, f);
    const { source } = readJson(join(dir, f));
    for (const k of ['publisher', 'table', 'year', 'url', 'licence', 'attribution', 'retrieved', 'source_sha256', 'changes']) assert.ok(source[k], `${f} ${k}`);
  }
  assert.equal(result.inputs.length, 5);
  for (const i of result.inputs) assert.ok(existsSync(join(dir, '..', '..', i.fixture)));
});

test('hand-computed: removals in Berlin and Hamburg', () => {
  // Berlin non-residential: 11+53+15+4 = 83; 19+60+4+2 = 85 usable, 0+0+1+0 = 1 living
  // Berlin residential: 26+50 = 76; usable 0+2, living 3+6
  const b = removal('Berlin');
  assert.equal(b.non_residential.buildings_at_least, 83);
  assert.equal(b.non_residential.floor_area_1000m2_at_least, 86);
  assert.equal(b.residential.buildings_at_least, 76);
  assert.equal(b.residential.floor_area_1000m2_at_least, 11);
  assert.equal(b.residential.suppressed_cells, 3);
  // Hamburg: 12+38 and 8+41+5 buildings; (2+2+4+8) + (10+101+1 + 0+1+0) thousand m2
  const h = removal('Hamburg');
  assert.equal(h.buildings_at_least, 104);
  assert.equal(h.floor_area_1000m2_at_least, 129);
});

test('suppressed cells stay visible and count as a lower bound', () => {
  const r = addRemovals([{ buildings: null, usable_1000m2: null, living_1000m2: 0 }, { buildings: 3, usable_1000m2: 4, living_1000m2: 1 }]);
  assert.deepEqual(r, { buildings_at_least: 3, floor_area_1000m2_at_least: 5, suppressed_cells: 2, rounding_1000m2: 1.5 });
});

test('hand-computed: reusable component mass', () => {
  // 60x0.05 + 25x0.2 + 8x0.1 + 4x0.15 = 3 + 5 + 0.8 + 0.6 = 9.4 kg/m2
  near(reusableKgPerM2(CLASSES), 9.4, 1e-9);
  const berlin = modelled.component_mass_t_by_land.find((m) => m.land === 'Berlin');
  assert.equal(berlin.base_t, 912); // 97 thousand m2 x 9.4 = 911.8 t
  assert.equal(berlin.low_t, 79); // x (20x0.01 + 10x0.05 + 3x0.02 + 1x0.05 = 0.81) = 78.57
  assert.equal(berlin.high_t, 4899); // x (22.5 + 20 + 5 + 3 = 50.5) = 4898.5
  assert.equal(modelled.component_mass_t_by_land.find((m) => m.land === 'Hamburg').base_t, 1213);
});

test('published totals: Länder add up to Germany', () => {
  for (const key of ['permits_2025', 'completions_2023']) {
    const rows = published[key];
    const de = rows.find((r) => r.land === 'Deutschland');
    const laender = rows.filter((r) => r !== de);
    assert.equal(laender.length, 16);
    assert.equal(sum(laender.map((r) => r.buildings)), de.buildings);
    assert.equal(sum(laender.map((r) => r.dwellings)), de.dwellings);
    near(sum(laender.map((r) => r.living_1000m2)), de.living_1000m2, 1);
  }
  const rows = published.mineral_processing_2024_by_land;
  near(sum(rows.filter((r) => r.land !== 'Deutschland').map((r) => r.input_kt)), 61911.9, 0.2);
});

test('category gap: every listed tonne is either described, not described, or unattributable', () => {
  const g = derived.category_gap_2024;
  near(g.with_existing_category_kt, 22.1 + 0.3 + 0.4 + 6.6 + 0.1 + 12.9, 0.01); // = 42.4 kt
  near(g.with_existing_category_kt + g.without_category_kt + g.not_attributable_to_a_listed_code_kt, g.chapter_total_kt, 0.11);
  near(g.chapter_total_kt, 61911.4, 0.01);
  near(g.chapter_total_kt, 61911.9, 1);
  near(derived.recycled_products_2024_total_kt, 53245.2, 0.01);
  assert.ok(g.not_attributable_to_a_listed_code_kt > 0);
  assert.ok(g.codes.every((c) => c.label && c.input_kt > 0 && /^\d\d \d\d \d\d$/.test(c.ewc_code)));
  assert.ok(!g.codes.some((c) => c.national_code.startsWith('99')));
});

test('audit threshold: the cap can never exceed the area', () => {
  for (const r of derived.audit_threshold_1000m2) assert.ok(r.max_buildings_of_1000m2_or_more <= r.buildings_at_least);
  const berlinHomes = derived.audit_threshold_1000m2.find((r) => r.land === 'Berlin' && r.building === 'residential');
  assert.equal(berlinHomes.mean_floor_area_m2, 145); // 11,000 / 76
  assert.equal(berlinHomes.max_buildings_of_1000m2_or_more, 14); // 11 + 6 cells x 0.5 rounding
});

test('hand-computed: probability of a pair in the match window', () => {
  // Order lead 30..270 (241 values), storage 30 days. Lead 14: gaps 16..30 allow 1..15 values = 120.
  near(pairProbability(14, BASE), 120 / (241 * 365), 1e-12);
  near(pairProbability(21, BASE), 253 / (241 * 365), 1e-12); // gaps 9..30: 1+...+22
  near(pairProbability(365, BASE), 31 / 365, 1e-12); // every order lead fits, 31 storage days
});

test('simulated pairs agree with the exact probability', () => {
  const p = { ...BASE };
  for (const lead of [91, 365]) {
    let hits = 0;
    let pairs = 0;
    for (let seed = 1; seed <= 10; seed++) {
      const y = drawYear(CITY_INPUT, seed);
      for (const d of y.demolitions) for (const b of y.buyers) { pairs++; if (inWindow(d, b, lead, p)) hits++; }
    }
    near(hits / pairs / pairProbability(lead, p), 1, 0.05, `lead ${lead}`);
  }
});

test('synthetic buildings add up to the published count and area', () => {
  const y = drawYear(CITY_INPUT, 7);
  assert.equal(y.demolitions.length, 159 + 104);
  near(sum(y.demolitions.map((d) => d.area_m2)), 226_000, 1e-6);
  assert.ok(y.demolitions.every((d) => d.area_m2 > 0 && d.day >= 0 && d.day < 365));
  let i = 0;
  assert.deepEqual(splitArea(10, 2, () => [0, 0][i++]), [5, 5]);
});

test('assign finds the maximum mass where a simple first-come rule does not', () => {
  // Lot 0 (size 5) fits buyers 1 and 2, lot 1 (size 4) only buyer 1: both can be placed.
  assert.deepEqual(assign([{ size: 5 }, { size: 4 }], [[1, 2], [1]]), [{ lot: 0, buyer: 2 }, { lot: 1, buyer: 1 }]);
  // One buyer for two lots: the larger lot wins.
  assert.deepEqual(assign([{ size: 4 }, { size: 5 }], [[1], [1]]), [{ lot: 1, buyer: 1 }]);
});

test('matches respect the window, use each lot and buyer once, and never shrink with more notice or pooling', () => {
  for (const seed of [1, 2, 3]) {
    const y = drawYear(CITY_INPUT, seed);
    const mass = (scope, lead) => matchYear(y, CLASSES, lead, BASE, scope).map(({ pairs }, k) => {
      assert.equal(new Set(pairs.map((x) => x.lot)).size, pairs.length);
      assert.equal(new Set(pairs.map((x) => x.buyer)).size, pairs.length);
      for (const x of pairs) {
        const d = y.demolitions[x.lot];
        const b = y.buyers[x.buyer];
        assert.ok(gapDays(d, b) <= BASE.storage_days);
        assert.ok(orderLead(b, BASE) - gapDays(d, b) <= lead);
        assert.ok(d.area_m2 * CLASSES[k].share <= b.area_m2);
        if (scope === 'local') assert.equal(d.city, b.city);
      }
      return sum(pairs.map((x) => y.demolitions[x.lot].area_m2));
    });
    let before = CLASSES.map(() => 0);
    for (const lead of LEAD_DAYS) {
      const local = mass('local', lead);
      const pooled = mass('pooled', lead);
      local.forEach((m, k) => {
        assert.ok(m >= before[k] - 1e-6);
        assert.ok(pooled[k] >= m - 1e-6);
        assert.ok(pooled[k] <= 226_000 + 1e-6);
      });
      before = local;
    }
  }
});

test('mass balance in the reported tables: 0 <= matched <= reusable', () => {
  for (const w of modelled.match_window) for (const r of w.rows) {
    assert.ok(r.matched_t_mean >= 0 && r.matched_t_p95 <= w.reusable_t);
    near(r.matched_share_mean, r.matched_t_mean / w.reusable_t, 0.001);
  }
  const [berlin, hamburg, local] = modelled.match_window;
  local.rows.forEach((r, i) => near(r.matched_t_mean, berlin.rows[i].matched_t_mean + hamburg.rows[i].matched_t_mean, 0.2));
  for (const s of result.sensitivity) assert.ok(s.matched_t >= 0 && s.matched_t <= s.reusable_t + 0.5);
});

test('the finding names the counter-case and labels the EU text as a proposal', () => {
  const quick = result.sensitivity.find((s) => s.setting === '0 to 60 days' && s.lead_days === 21);
  assert.ok(result.finding.includes(`${Math.round(100 * quick.matched_share)} percent, and any public register`));
  assert.match(result.finding, /EU proposal that is not law/);
  // With quick orders and long storage, more notice changes nothing.
  const all = result.sensitivity.filter((s) => s.parameter === 'all four matching assumptions' && s.end === 'high');
  assert.equal(new Set(all.map((s) => s.matched_t)).size, 1);
});

test('payloads follow the lifecycle rules of section 3.6.1 and hold no personal data', () => {
  assert.ok(result.payloads.length >= 3 && result.payloads.length <= 8);
  const products = new Map(byType('ProductDNA').map((p) => [p.id, p]));
  for (const o of byType('Offer')) assert.ok(o.quantity.value > 0 && o.quantity.value <= products.get(o.product_id).quantity.value);
  const [match] = byType('Match');
  const [transfer] = byType('Transfer');
  const offer = byType('Offer').find((o) => o.id === match.offer_id);
  const product = products.get(match.product_id);
  assert.equal(offer.status, 'reserved');
  assert.equal(match.status, 'accepted');
  assert.equal(transfer.match_id, match.id);
  assert.ok(product.metadata.inventory_published_at <= match.matched_at);
  assert.ok(product.available_from <= transfer.handoff_at && transfer.handoff_at <= offer.available_until);
  for (const p of result.payloads) {
    assert.equal(p.metadata.synthetic, true);
    for (const k of ['origin_city', 'current_city', 'from_city', 'to_city']) if (p[k] && p[k] !== 'any') assert.match(p[k], /^DEMO (Berlin|Hamburg)$/);
  }
  assert.doesNotMatch(JSON.stringify(result.payloads), /@[a-z]+\.[a-z]|contact|phone/i);
});

test('payloads are valid v0.2.0 documents, and a concrete MaterialDNA cannot be written', { skip: !existsSync(join(PROTOCOL_DIR, 'node_modules', 'ajv')) && 'set LOOP_PROTOCOL_DIR' }, () => {
  const validate = createValidator();
  result.payloads.forEach(validate);
  const material = (category) => ({
    '@context': 'https://loop.urbnia.com/projects/loop-protocol/contexts/loop-v0.2.0.jsonld', '@type': 'MaterialDNA', schema_version: '0.2.0',
    id: 'MAT-DE-BER-2027-MINERAL-0A1B2C', category, quantity: { value: 20, unit: 't' }, origin_city: 'DEMO Berlin', current_city: 'DEMO Berlin', available_from: '2027-05-01T08:00:00Z',
    classification: { ewc_code: '17 01 01' },
  });
  validate(material('metal-steel'));
  // The closed list has no mineral category of any name, and every category used in the comparison is on it.
  const { enum: categories } = readJson(join(PROTOCOL_DIR, 'schemas', 'material-dna.schema.json')).properties.category;
  assert.ok(!categories.some((c) => /mineral|concrete|brick|masonry|stone|asphalt|bitumen|soil|rubble|aggregate|ballast/.test(c)));
  for (const c of derived.category_gap_2024.codes) if (c.existing_category) assert.ok(categories.includes(c.existing_category), c.existing_category);
  for (const s of Object.keys(derived.category_gap_2024.suggested_categories_kt)) assert.throws(() => validate(material(s)), /category/);
});
