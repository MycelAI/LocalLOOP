// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { assertResult, loopCost, stableJson } from '../lib/core.mjs';
import { createValidator, PROTOCOL_DIR } from '../lib/validate.mjs';
import { calibrateRequests, ensemble, matchedShareOneNode, oneNodeShare, simulate } from '../scenarios/it-equipment-reuse/model.mjs';
import { CENTRAL, loadFixture, NETWORK_SIZES, run } from '../scenarios/it-equipment-reuse/scenario.mjs';

const result = await run();
const { published, derived, modelled } = result.results;
const near = (actual, expected, tolerance, label) => assert.ok(Math.abs(actual - expected) <= tolerance, `${label ?? ''} ${actual} is not within ${tolerance} of ${expected}`);
const BASELINE = 1492 / 90304;

test('published values and hand-computed shares', () => {
  const de = published.germany_2024_t;
  assert.equal(de.collected, 90304);
  assert.equal(de.prepared_for_reuse, 1492);
  assert.equal(de.placed_on_market, 100634);
  // 1,492 / 90,304 = 0.0165220
  assert.equal(derived.germany_2024_share_pct, 1.652);
  // 12,761 / 100,559 = 0.126901 and 356 / 80,844 = 0.004404
  const fr = derived.countries.find((c) => c.geo === 'FR').years;
  assert.equal(fr.find((y) => y.year === 2024).share_pct, 12.69);
  assert.equal(fr.find((y) => y.year === 2022).share_pct, 0.44);
  // 0.04 / 0.016522 = 2.421
  assert.equal(derived.proposed_target_context.published_share_times_needed, 2.42);
});

test('parents equal the sum of their children in the fixture', () => {
  const { cell } = loadFixture();
  const v = (op) => cell('DE', 2024, op).tonnes;
  assert.equal(v('COL_HH') + v('COL_OTH'), 90304); // 80,093 + 10,211
  assert.equal(v('RCY') + v('PRP_REU'), v('RCY_PRP_REU')); // 72,773 + 1,492 = 74,265
  assert.ok(derived.countries.length >= 6);
  assert.ok(derived.countries.every((c) => c.years.find((y) => y.year === 2024).flags === null));
});

test('exact one-node formula: hand-computed cases', () => {
  // equal rates: aS / (1 + aS) = 1 / 2
  near(matchedShareOneNode({ a: 0.01, b: 0.01, S: 100 }), 0.5, 1e-12);
  // a = 0.02, b = 0.01, S = 100: 1 - e / (1 + 2 (e - 1)) = 0.387300
  near(matchedShareOneNode({ a: 0.02, b: 0.01, S: 100 }), 0.3873, 1e-5);
  // hardly any supply: a single offer meets a request within S with 1 - e^-1 = 0.632121
  near(matchedShareOneNode({ a: 1e-9, b: 0.01, S: 100 }), 0.632121, 1e-5);
  // far more requests than offers: everything is matched; far more offers than requests: b / a
  near(matchedShareOneNode({ a: 0.01, b: 5, S: 100 }), 1, 1e-9);
  near(matchedShareOneNode({ a: 5, b: 0.01, S: 100 }), 0.002, 1e-9);
  assert.equal(matchedShareOneNode({ a: 1, b: 0, S: 1 }), 0);
});

test('simulation agrees with the exact formula, also when requests wait', () => {
  for (const [p, requests] of [
    [CENTRAL, 127.7],
    [{ ...CENTRAL, usableShare: 0.3, kinds: 20, waitDays: 20 }, 500],
    [{ ...CENTRAL, usableShare: 0.05, kinds: 30, lifetimeDays: 20 }, 300],
  ]) {
    const e = ensemble(p, { nodes: 1, requestsPerNodeYear: requests }, { seeds: 600, firstSeed: 5000 });
    near(e.shareMean, oneNodeShare(p, requests), 4 * e.standardError, 'share');
  }
});

test('one node reproduces the published share', () => {
  near(oneNodeShare(CENTRAL, calibrateRequests(CENTRAL, BASELINE)), BASELINE, 1e-12);
  const c = modelled.calibration;
  near(c.simulated_one_node_share_pct, 100 * BASELINE, 4 * c.simulated_standard_error_pct_points + 0.001);
  for (const r of modelled.regime_map) near(r.share_1_node_pct, 100 * BASELINE, 0.006);
  for (const r of result.sensitivity.filter((s) => s.mode === 'refitted to the published share')) near(r.share_1_node_pct, 100 * BASELINE, 0.006);
  assert.throws(() => calibrateRequests({ ...CENTRAL, usableShare: 0.016 }, BASELINE));
});

test('every device ends in exactly one class and nothing is negative', () => {
  for (const nodes of [1, 3, 25])
    for (const p of [CENTRAL, { ...CENTRAL, usableShare: 1, kinds: 3 }, { ...CENTRAL, waitDays: 45, remoteShare: 1, lifetimeDays: 7 }]) {
      const r = simulate(p, { nodes, requestsPerNodeYear: 400, seed: 9 });
      assert.equal(r.booked, nodes * p.itemsPerNodeYear);
      assert.equal(r.unusable + r.matchedLocal + r.matchedRemote + r.expired, r.booked);
      for (const v of Object.values(r)) assert.ok(v >= 0);
      assert.ok(r.requestsServed <= r.requests);
      assert.ok(r.matchedLocal + r.matchedRemote <= r.booked - r.unusable);
      if (nodes === 1) assert.equal(r.matchedRemote, 0);
    }
  for (const r of modelled.network_size) near(r.unusable_pct + r.matched_own_node_pct + r.matched_other_node_pct + r.lapsed_unmatched_pct, 100, 0.03);
});

test('no requests, no matches; no acceptance of other nodes, no network effect', () => {
  assert.equal(simulate(CENTRAL, { nodes: 5, requestsPerNodeYear: 0, seed: 1 }).share, 0);
  const closed = { ...CENTRAL, remoteShare: 0 };
  const alone = simulate(closed, { nodes: 1, requestsPerNodeYear: 200, seed: 4 });
  const among25 = simulate(closed, { nodes: 25, requestsPerNodeYear: 200, seed: 4 });
  assert.equal(among25.matchedRemote, 0);
  assert.equal(among25.firstNodeShare, alone.share);
});

test('the share grows with the network in the central case but stays under the ceiling', () => {
  assert.deepEqual(modelled.network_size.map((r) => r.nodes), NETWORK_SIZES);
  const shares = modelled.network_size.map((r) => r.share_mean_pct);
  for (let i = 1; i < shares.length; i++) assert.ok(shares[i] > shares[i - 1]);
  assert.ok(shares.at(-1) < modelled.calibration.ceiling_pct);
  for (const r of modelled.network_size) assert.ok(r.share_p05_pct <= r.share_p50_pct && r.share_p50_pct <= r.share_p95_pct);
});

test('more nodes bring no benefit when condition or demand is the limit', () => {
  const cell = (u, kinds) => modelled.regime_map.find((r) => r.usable_share_pct === u && r.kinds === kinds);
  for (const kinds of [10, 30, 100, 300, 1000]) {
    assert.equal(cell(1.7, kinds).limited_by, 'usable condition');
    assert.ok(cell(1.7, kinds).factor_25_nodes_vs_1 < 1.1);
  }
  assert.equal(cell(30, 10).limited_by, 'number of requests');
  assert.equal(cell(10, 1000).limited_by, 'visibility');
  // seed noise aside, no cell exceeds the smaller of usable devices and requests
  for (const r of modelled.regime_map) assert.ok(r.share_25_nodes_pct <= r.ceiling_pct + 0.12, JSON.stringify(r));
});

test('distance cost follows section 7: 300 km x 0.02 LC = 6 LC for one device and for a pallet', () => {
  assert.equal(loopCost({ basePrice: 0, km: 300, tonnes: 0.002 }).distanceCost, 6);
  const row = derived.distance_cost_spec_section_7.find((r) => r.km === 300);
  assert.equal(row.one_device_2_kg_lc, 6);
  assert.equal(row.pallet_of_100_devices_lc, 6);
});

test('finding states the full range and does not suggest the proposed target is met', () => {
  const v = modelled.all_assumptions_varied;
  assert.ok(v.share_25_nodes_p05_pct <= v.share_25_nodes_p50_pct && v.share_25_nodes_p95_pct <= v.share_25_nodes_max_pct);
  assert.match(result.finding, /from no gain at all/);
  assert.ok(result.finding.includes(`about ${Math.round(v.share_25_nodes_p95_pct)} %, in single cases more`));
  assert.match(derived.proposed_target_context.text, /coincidence/);
});

test('result meets the contract, is deterministic and keeps emissions out', async () => {
  assertResult(result);
  assert.equal(result.results.emissions, null);
  assert.equal(stableJson(await run()), stableJson(result));
});

test('payloads: consistent life cycle, demo names, no personal data', () => {
  const [device, offer, match, transfer, lapsed, withdrawn, scrap] = result.payloads;
  assert.equal(result.payloads.length, 7);
  assert.equal(offer.product_id, device.id);
  assert.equal(offer.status, 'reserved');
  assert.equal(match.offer_id, offer.id);
  assert.equal(match.status, 'accepted');
  assert.notEqual(match.from_city, match.to_city);
  assert.equal(transfer.match_id, match.id);
  assert.ok(device.available_from <= match.matched_at && match.matched_at <= offer.available_until);
  assert.ok(match.matched_at <= transfer.handoff_at && transfer.handoff_at <= transfer.received_at);
  assert.equal(withdrawn.product_id, lapsed.id);
  assert.equal(withdrawn.status, 'withdrawn');
  assert.equal(scrap.condition, 'for-parts');
  assert.equal(new Set(result.payloads.map((p) => p.id)).size, 7);
  for (const p of result.payloads) for (const key of ['origin_city', 'current_city', 'from_city']) if (p[key]) assert.match(p[key], /^DEMO /);
  assert.doesNotMatch(JSON.stringify(result.payloads), /serial_number|contact|@[a-z]+\./i);
});

test('payloads validate against the canonical schemas', { skip: existsSync(join(PROTOCOL_DIR, 'node_modules', 'ajv')) ? false : 'set LOOP_PROTOCOL_DIR' }, () => {
  result.payloads.forEach(createValidator());
});
