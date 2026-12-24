// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { assertResult, loopCost, prng, readJson, stableJson, sum } from '../lib/core.mjs';
import { apportion, minCostFlow, sequentialMarket } from '../scenarios/recyclables-exchange-nrw/allocation.mjs';
import { allocate, BASE, buildNodes, buildWorld, draw, run, runBound, runMember, shortestHaul } from '../scenarios/recyclables-exchange-nrw/scenario.mjs';

const fixture = (name) => readJson(join(import.meta.dirname, '..', 'fixtures', 'recyclables-exchange-nrw', name));
const result = await run();
const nodes = buildNodes();
const world = buildWorld(BASE, nodes);
const near = (a, b, tolerance) => assert.ok(Math.abs(a - b) <= tolerance, `${a} is not within ${tolerance} of ${b}`);
const zeros = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];

test('result meets the shared contract, is deterministic and matches the stored file', async () => {
  assertResult(result);
  const text = stableJson(result);
  assert.equal(stableJson(await run()), text);
  assert.equal(readFileSync(join(import.meta.dirname, '..', 'scenarios', 'recyclables-exchange-nrw', 'result.json'), 'utf8'), text);
});

test('hand-computed: a flat charge of 2 LC per 100 km on a 25 t paper lot worth 3 854.50 LC', () => {
  // 154.18 x 25 = 3854.50; 100 x 0.02 = 2; 2 / 3854.50 = 0.0519 %
  const c = loopCost({ basePrice: 154.18 * 25, km: 100, tonnes: 25 });
  assert.equal(c.distanceCost, 2);
  const paper = result.results.derived.weight_of_distance_in_a_full_lot.paper;
  assert.equal(paper.spec_charge_per_100_km_pct_of_lot_value, 0.052);
  assert.equal(paper.km_until_spec_charge_is_1_pct_of_lot_value, 1927); // 38.545 / 0.02
  assert.equal(paper.tonne_km_charge_per_100_km_lc, 250); // 100 x 25 x 0.10
  assert.equal(paper.tonne_km_charge_per_100_km_pct_of_lot_value, 6.5); // 250 / 3854.50
  assert.equal(result.results.derived.spec_charge_expressed_per_tonne_km_lc, 0.0008); // 0.02 / 25
});

test('hand-computed: real average haul 16 589 million tkm / 233.087 million t = 71.2 km', () => {
  assert.equal(result.results.derived.average_real_haul_gt14_germany_2025_km, 71.2);
});

test('hand-computed: ferrous unit value 10 601 894 500 EUR / 26 042 720 t = 407 EUR/t', () => {
  assert.equal(result.results.derived.unit_values_eur_per_t_from_trade.metals, 407);
});

test('hand-solved 3x3 transport problem', () => {
  // One lot each. Diagonal 4+6+5 = 15; best is a->2, b->1, c->3: 1+2+5 = 8.
  const cost = [[4, 1, 9], [2, 6, 7], [8, 3, 5]];
  assert.deepEqual(minCostFlow([1, 1, 1], [1, 1, 1], cost), [[0, 1, 0], [1, 0, 0], [0, 0, 1]]);
  // Buyers in order 1, 2, 3 each take their cheapest open offer: b (2), a (1), then only c is left (5).
  assert.deepEqual(sequentialMarket([1, 1, 1], [0, 1, 2], cost, zeros), [[0, 1, 0], [1, 0, 0], [0, 0, 1]]);
  // Buyer 3 first takes c (5), then buyer 2 takes a (1), then b goes to 1 (2).
  assert.deepEqual(sequentialMarket([1, 0, 1], [1, 0], cost, zeros), [[0, 1, 0], [0, 0, 0], [1, 0, 0]]);
});

test('minimum-cost flow equals brute force on random 3x3 problems', () => {
  const random = prng(7);
  const int = (n) => Math.floor(random() * n);
  for (let trial = 0; trial < 200; trial++) {
    const supply = [1 + int(3), 1 + int(3), 1 + int(3)];
    const demand = apportion(sum(supply), [1 + int(5), 1 + int(5), 1 + int(5)]);
    const cost = supply.map(() => [int(20), int(20), int(20)]);
    let best = Infinity;
    const [s, d] = [supply, demand];
    for (let a = 0; a <= s[0]; a++) for (let b = 0; a + b <= s[0]; b++) for (let c = 0; c <= s[1]; c++) for (let e = 0; c + e <= s[1]; e++) {
      const x = [[a, b, s[0] - a - b], [c, e, s[1] - c - e]];
      const last = [0, 1, 2].map((j) => d[j] - x[0][j] - x[1][j]);
      if (last.some((v) => v < 0)) continue;
      best = Math.min(best, sum([...x, last].flatMap((row, i) => row.map((v, j) => v * cost[i][j]))));
    }
    const flow = minCostFlow(supply, demand, cost);
    assert.equal(sum(flow.flatMap((row, i) => row.map((v, j) => v * cost[i][j]))), best);
    assert.deepEqual(flow.map(sum), supply);
  }
});

test('a price difference that depends only on the seller cancels when one optimiser clears everything', () => {
  const km = [[0, 80, 60], [80, 0, 90], [60, 90, 0]];
  const seller = [500, 100, 300];
  const cost = km.map((row, i) => row.map((d) => d + seller[i]));
  assert.deepEqual(minCostFlow([2, 3, 1], [1, 1, 4], cost), minCostFlow([2, 3, 1], [1, 1, 4], km));
});

test('apportion splits whole lots and always balances', () => {
  assert.deepEqual(apportion(10, [1, 1, 1]), [4, 3, 3]);
  for (const total of [0, 1, 17, 8000]) assert.equal(sum(apportion(total, world.weights)), total);
});

test('nodes: 52, no double counting of Aachen or Rhein-Berg, published values intact', () => {
  assert.equal(nodes.length, 52);
  assert.equal(new Set(nodes.map((n) => n.name)).size, 52);
  assert.ok(nodes.every((n) => n.name.startsWith('DEMO ') && n.lat > 50.3 && n.lat < 52.6 && n.lon > 5.8 && n.lon < 9.5));
  const koeln = nodes.find((n) => n.name === 'DEMO Köln');
  assert.equal(koeln.collected.glass, 18355);
  assert.equal(koeln.collected.textiles, null);
  assert.equal(koeln.population, 1025523);
  assert.equal(nodes.find((n) => n.ags === '05374+05378').gt14[2025], 624 + 360);
  assert.equal(sum(nodes.map((n) => n.population)), sum(fixture('municipalities.json').municipalities.map((m) => m[2])));
  // District values are rounded to whole tonnes at the source, so sums may miss the state total by a few tonnes.
  const total = fixture('supply-2025.json').nrw_total;
  for (const [k, t] of Object.entries(total)) near(sum(nodes.map((n) => n.collected[k] ?? 0)), t, 6);
});

test('mass balance: every lot leaves its seller once, no buyer exceeds its capacity, no negative flow', () => {
  world.markets.forEach((market, index) => {
    const random = draw(market, 3, BASE.priceSpread, index);
    const flows = ['random_partner', 'price_only', 'spec', 'spec_signals', 'flat_higher', 'tonne_km'].map((r) => allocate(r, world, market, random, BASE));
    for (const flow of [...flows, shortestHaul(world, market)]) {
      assert.ok(flow.flat().every((x) => Number.isInteger(x) && x >= 0));
      assert.deepEqual(flow.map(sum), market.lots);
      assert.deepEqual(market.demand.map((_, j) => sum(flow.map((row) => row[j]))), market.demand);
    }
    assert.ok(market.lotTonnes.every((t) => t <= BASE.lotTonnes + 1e-9));
  });
});

test('the bound is never beaten, and distance bands add up', () => {
  const bound = runBound(world);
  const member = runMember(world, BASE, 5, ['random_partner', 'price_only', 'spec', 'tonne_km']);
  for (const t of Object.values(member)) {
    near(t.tonnes, bound.tonnes, 1e-6);
    assert.ok(t.tkm >= bound.tkm);
    near(sum(t.bands), t.tonnes, 1e-6);
  }
});

test('without price differences the flat charge alone already sorts offers by distance', () => {
  const flat = { ...BASE, priceSpread: 0 };
  const m = runMember(world, flat, 1, ['price_only', 'spec']);
  assert.ok(m.spec.tkm < 0.6 * m.price_only.tkm);
});

test('for full lots the higher flat charge does the work, not the tonne-km form; for small lots the forms differ', () => {
  const { rules } = result.results.modelled;
  near(rules.flat_higher.km_per_tonne, rules.tonne_km.km_per_tonne, 1.5);
  const lots = result.sensitivity.filter((r) => r.parameter === 'lotTonnes');
  const spread = (rule) => Math.max(...lots.map((r) => r.km_per_tonne[rule])) - Math.min(...lots.map((r) => r.km_per_tonne[rule]));
  assert.ok(spread('tonne_km') < 1);
  assert.ok(spread('spec') > 20 && spread('flat_higher') > 20);
});

test('published totals are the published state totals, not sums of rounded district values', () => {
  assert.deepEqual(result.results.published.collected_tonnes_2025, { glass: 341354, lvp: 562182, metals: 24984, paper: 898358, plastics: 55432, textiles: 39485, wood: 198396 });
});

test('hand-computed: larger over smaller trade unit value', () => {
  // wood 105.298 / 88.724, ferrous 407.096 / 374.186, textiles 757.352 / 731.720
  assert.deepEqual(result.results.derived.import_export_unit_value_gap_pct, { metals: 8.8, wood: 18.7, textiles: 3.5 });
});

test('kilometres inside a node change the tally but not what a buyer pays', () => {
  const inside = runMember(buildWorld({ ...BASE, localKm: 19 }, nodes), BASE, 5, ['tonne_km']).tonne_km;
  const none = runMember(world, BASE, 5, ['tonne_km']).tonne_km;
  assert.deepEqual(inside.tonnesByPair, none.tonnesByPair);
  near(inside.tkm - none.tkm, 19 * none.localTonnes, 1e-3);
});

test('CO2e is tonne-km times the published factor', () => {
  for (const r of Object.values(result.results.modelled.rules)) {
    near(r.tonnes_co2e, (r.tonne_km * 101) / 1e6, 1);
    near(r.kg_co2e_per_tonne, r.km_per_tonne * 0.101, 0.01);
  }
});

test('payloads: one reserved offer per match, quantities bounded, demo names only', () => {
  assert.equal(result.payloads.length, 8);
  for (let k = 0; k < 8; k += 4) {
    const [material, offer, match, transfer] = result.payloads.slice(k, k + 4);
    assert.match(material.id, /^MAT-DE-[A-Z]{3}-\d{4}-[A-Z]+-[A-Z0-9]{6,}$/);
    assert.ok(offer.quantity.value <= material.quantity.value);
    assert.equal(offer.material_id, material.id);
    assert.equal(match.offer_id, offer.id);
    assert.equal(transfer.match_id, match.id);
    assert.notEqual(match.from_city, match.to_city);
    for (const city of [material.origin_city, match.from_city, match.to_city]) assert.match(city, /^DEMO /);
  }
});
