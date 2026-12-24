// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { assertResult, readJson, stableJson, sum } from '../lib/core.mjs';
import { createValidator, PROTOCOL_DIR } from '../lib/validate.mjs';
import { BASE, prePassportFraction, RECORD_FIELDS, recentPace, run, simulate, survival } from '../scenarios/home-battery-second-life/scenario.mjs';

// In the monorepo protocol/ is next to simulations/; elsewhere set LOOP_PROTOCOL_DIR.
const skip = existsSync(join(PROTOCOL_DIR, 'node_modules', 'ajv')) ? false : `no protocol checkout at ${PROTOCOL_DIR}`;
const near = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) <= eps, `${a} != ${b}`);
// Units per commissioning year; years left out count as zero.
const years = (units) => Object.fromEntries(['2008-2013', ...Array.from({ length: 13 }, (_, i) => String(2014 + i))].map((y) => [y, units[y] ?? 0]));
const SAMPLE = years({ '2008-2013': 10, 2018: 90, 2021: 500, 2023: 2000, 2024: 3000, 2025: 4000, 2026: 5400 });
const fixture = readJson(join(import.meta.dirname, '..', 'fixtures', 'home-battery-second-life', 'mastr-battery-cohorts.json'));
const VARIANTS = [BASE, { ...BASE, scale: 10, shape: 5 }, { ...BASE, scale: 20, shape: 2, marketLagDays: 365 }, { ...BASE, newInstallFactor: 0 }, { ...BASE, newInstallFactor: 3 }];

test('mass balance: every unit either leaves or is still in first use', () => {
  for (const p of VARIANTS) {
    const s = simulate(SAMPLE, p);
    near(s.stock, 15000);
    near(sum(s.rows.map((r) => r.registered)) + s.remainingRegistered, s.stock);
    near(sum(s.rows.map((r) => r.newBeforeDate + r.newAfterDate)) + s.remainingNew, s.installedNew);
    for (const r of s.rows) {
      near(r.total, r.registered + r.newBeforeDate + r.newAfterDate);
      for (const k of ['registered', 'newBeforeDate', 'newAfterDate']) assert.ok(r[k] >= 0, `${k} ${r.year}`);
    }
  }
});

test('hand-computed values', () => {
  // S(15) with scale 15 is 1/e, for any shape
  near(survival(15, { shape: 3, scale: 15 }), 0.36787944, 1e-8);
  // (2000 + 3000 + 4000) / 3
  assert.equal(recentPace(SAMPLE), 3000);
  near(simulate(SAMPLE, { ...BASE, newInstallFactor: 2 }).newPerYear, 6000);
  // shape 1 has no memory: every registered unit leaves in 2027 with 1 - exp(-1/10) = 0.09516258
  const memoryless = simulate(years({ 2021: 250, 2024: 350 }), { ...BASE, shape: 1, scale: 10, newInstallFactor: 0 });
  near(memoryless.rows[0].total, 57.09755, 1e-4);
  // shape 2, scale 10, 100 units in each of 2017 to 2020, 2020 cohort: age 6.5 -> 7.5, exp(-0.4225) and exp(-0.5625)
  // leave 1 - exp(-0.14) = 0.13064; cohorts 2019, 2018, 2017: exponents 0.16, 0.18, 0.20
  const expected = 100 * (0.13064176 + 0.14785621 + 0.16472979 + 0.18126925);
  near(simulate(years({ 2017: 100, 2018: 100, 2019: 100, 2020: 100 }), { ...BASE, shape: 2, scale: 10 }).rows[0].registered, expected, 1e-4);
  // 48 days to 17 February plus 90 days of stock = 138 of 365 days
  near(prePassportFraction(2027, 90), 138 / 365);
  near(prePassportFraction(2028, 365), 48 / 365);
  assert.equal(prePassportFraction(2028, 90), 0);
  assert.equal(prePassportFraction(2026, 0), 1);
});

test('result: contract, counts and arithmetic', async () => {
  const r = assertResult(await run());
  const { derived, published } = r.results;
  assert.deepEqual(published.units_outside_2008_2026, { munich: 10, berlin: 4, hamburg: 7, cologne: 5, leipzig: 2, germany: 826 });
  assert.equal(derived.units_used_in_model.munich_and_berlin, 48019); // 15355 + 32664
  assert.equal(derived.share_commissioned_2021_or_later.munich_and_berlin, 0.9436); // (14489 + 30820) / 48019
  // (2707 + 3162 + 3173) / 3 = 3014 and (5974 + 6430 + 7129) / 3 = 6511; 11883 / 9525 = 1.248
  assert.equal(derived.average_units_commissioned_per_year_2023_2025.munich, 3014);
  assert.equal(derived.average_units_commissioned_per_year_2023_2025.berlin, 6511);
  assert.equal(derived.units_2026_to_23_december_relative_to_that_average.munich_and_berlin, 1.248);
  // one unit weighs 8 kWh x 12 kg/kWh = 96 kg
  assert.equal(r.payloads[0].dimensions.weight_kg, 96);
  const waste = r.payloads.find((p) => p['@type'] === 'MaterialDNA');
  assert.equal(waste.quantity.value, 96 * waste.metadata.units);
  for (const x of r.results.modelled.assumed_split_2027_2045_munich_and_berlin.by_assumed_second_life_share)
    assert.equal(x.second_life_candidates_units + x.to_recycling_units, r.results.modelled.base_case.munich_and_berlin.all_units_leaving_2027_2045);
  const noNew = r.sensitivity.find((x) => x.assumption.startsWith('New installations') && x.value === 0);
  assert.equal(noNew.share_placed_before_passport_date, 1);
  const { munich, berlin, munich_and_berlin: both } = r.results.modelled.base_case;
  assert.ok(Math.abs(munich.all_units_leaving_2027_2045 + berlin.all_units_leaving_2027_2045 - both.all_units_leaving_2027_2045) <= 1);
});

test('fixture: counts add up, hashes are complete, no cell describes a single unit', () => {
  // Totals found by an earlier, separate count of the same export
  const totals = { munich: 15365, berlin: 32668, hamburg: 19792, cologne: 14666, leipzig: 7321, germany: 3020825 };
  for (const [k, p] of Object.entries(fixture.places)) {
    assert.equal(p.units_in_operation, totals[k]);
    const counts = Object.values(p.units_by_commissioning_year);
    assert.equal(sum(counts) + p.units_outside_2008_2026, p.units_in_operation);
    assert.ok(Math.min(...counts) >= 5, k);
  }
  // and its three bands
  const band = (k, from, to) => sum(Object.entries(fixture.places[k].units_by_commissioning_year).filter(([y]) => y.slice(-4) >= from && y.slice(-4) <= to).map(([, n]) => n));
  assert.deepEqual([band('munich', '2008', '2016'), band('munich', '2017', '2020'), band('munich', '2021', '2026')], [101, 765, 14489]);
  assert.deepEqual([band('berlin', '2008', '2016'), band('berlin', '2017', '2020'), band('berlin', '2021', '2026')], [213, 1631, 30820]);
  const { members } = fixture.export;
  assert.equal(members.length, 32);
  for (const m of members) assert.ok(m.bytes > 0 && /^[0-9a-f]{8}$/.test(m.crc32) && /^[0-9a-f]{64}$/.test(m.sha256), m.name);
  const listing = members.map((m) => `${m.sha256}  ${m.name}\n`).join('');
  assert.equal(createHash('sha256').update(listing).digest('hex'), fixture.source.source_sha256);
});

test('base case agrees with an independent calculation', async () => {
  // Recomputed from the fixture in a separate Python program:
  // exits of registered units in 2027 and 2030, peak year, share from before the passport date, all exits to 2045
  const expected = {
    munich: [170, 479, 2037, 0.476, 32247],
    berlin: [370, 1034, 2037, 0.472, 69226],
    hamburg: [187, 572, 2037, 0.473, 41619],
    cologne: [146, 440, 2037, 0.473, 30919],
    leipzig: [101, 251, 2037, 0.486, 15084],
    germany: [37681, 100069, 2037, 0.48, 6306154],
    munich_and_berlin: [540, 1513, 2037, 0.473, 101473],
  };
  const { base_case: all } = (await run()).results.modelled;
  assert.deepEqual(Object.keys(all).sort(), Object.keys(expected).sort());
  for (const [k, e] of Object.entries(expected)) {
    const s = all[k];
    assert.deepEqual([s.registered_units_leaving_2027, s.registered_units_leaving_2030, s.registered_units_peak_year, s.share_placed_before_passport_date, s.all_units_leaving_2027_2045], e, k);
  }
});

test('the yearly table keeps the fields the site reads', async () => {
  const rows = (await run()).results.modelled.yearly_munich_and_berlin;
  assert.equal(rows.length, 19);
  for (const r of rows) assert.deepEqual(Object.keys(r).sort(), ['already_registered', 'installed_from_2027_placed_before_date', 'placed_after_date', 'total', 'year']);
});

test('the demo second-life unit is described as tested, as shipping it as a used product requires', async () => {
  const [unit] = (await run()).payloads;
  assert.equal(unit.functional_status, 'fully-functional');
  assert.match(unit.reuse_potential, /No test took place/);
});

test('longer life means fewer exits', async () => {
  const rows = (await run()).sensitivity.filter((x) => x.assumption === 'Weibull scale (years)');
  for (let i = 1; i < rows.length; i++) assert.ok(rows[i].all_units_leaving_2027_2045 < rows[i - 1].all_units_leaving_2027_2045);
});

test('deterministic', async () => assert.equal(stableJson(await run()), stableJson(await run())));

test('payloads: schema, codes and lifecycle rules', { skip }, async () => {
  const { payloads } = await run();
  payloads.forEach(createValidator());
  assert.equal(new Set(payloads.map((p) => p.id)).size, payloads.length);
  const byId = Object.fromEntries(payloads.map((p) => [p.id, p]));
  for (const p of payloads) for (const k of ['origin_city', 'current_city', 'from_city']) if (p[k]) assert.match(p[k], /^DEMO /);
  for (const o of payloads.filter((p) => p['@type'] === 'Offer')) {
    const subject = byId[o.product_id ?? o.material_id];
    assert.equal(o.quantity.unit, subject.quantity.unit);
    assert.ok(o.quantity.value <= subject.quantity.value);
    assert.ok(o.available_until > subject.available_from);
    assert.equal(o.status, payloads.some((m) => m.offer_id === o.id) ? 'reserved' : 'open');
  }
  const transfer = payloads.find((p) => p['@type'] === 'Transfer');
  assert.equal(byId[transfer.match_id].status, 'accepted');
  const waste = payloads.find((p) => p['@type'] === 'MaterialDNA');
  assert.equal(waste.classification.ewc_code, '16 06 07');
  assert.equal(waste.passport.hazardous, true);
  assert.ok(waste.available_from >= '2026-12-09');
});

test('field check matches the ProductDNA schema', { skip }, () => {
  const schema = readJson(join(PROTOCOL_DIR, 'schemas', 'product-dna.schema.json'));
  for (const { product_dna_field: list } of RECORD_FIELDS)
    for (const path of list?.split(', ') ?? []) {
      let node = schema;
      for (const key of path.split('.')) node = node?.properties?.[key];
      assert.ok(node, `${path} is not in the schema`);
    }
  const [row] = readJson(join(import.meta.dirname, '..', 'scenarios', 'home-battery-second-life', 'result.json')).results.derived.before_after;
  assert.deepEqual([row.total, row.before, row.after], [19, 9, 19]);
  // before: none of these existed as a named property anywhere in the schema
  const old = readFileSync(join(PROTOCOL_DIR, 'schemas', 'v0.2.0', 'product-dna.schema.json'), 'utf8');
  for (const key of ['battery_category', 'state_of_health', 'chemistry', 'capacity', 'battery_status', 'cycles', 'predecessor', 'put_into_service']) assert.ok(!old.includes(key), key);
});
