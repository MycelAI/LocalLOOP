// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { assertResult, stableJson } from '../lib/core.mjs';
import { createValidator, PROTOCOL_DIR } from '../lib/validate.mjs';
import {
  addDays, addWorkingDays, addYears, checkAnnexVii, DE_NATIONWIDE, FIELDS, fromLoop, endOfPeriod, isDate, isWorkingDay,
  loopScope, retentionUntil, RULES, toLoop, WEEKENDS_ONLY,
} from '../scenarios/paper-annex-vii/annex-vii.mjs';
import { alter, BASE, FLOWS, makeShipments, run, shipments, simulate, writesPerShipment } from '../scenarios/paper-annex-vii/scenario.mjs';

const calendar = DE_NATIONWIDE;
const result = await run();
const sample = makeShipments(BASE);
const base = simulate(BASE);

/** A complete record in which every date is in time; working-day deadlines are met on their last day. */
const good = {
  ...Object.fromEntries(FIELDS.map((f) => [f.key, 'x'])),
  shipped_on: '2027-03-01', completed_on: '2027-02-25', received_on: '2027-03-03', receipt_confirmed_on: '2027-03-05',
  recovery_completed_on: '2027-04-01', certificate_on: '2027-05-01', retention_until: '2032-05-01',
};
const issuesOf = (change, options = {}) => checkAnnexVii({ ...good, ...change }, { calendar, ...options }).issues;

test('calendar helpers, hand-computed', () => {
  assert.equal(isDate('2027-02-29'), false);
  assert.equal(isDate('2028-02-29'), true);
  assert.equal(addWorkingDays('2027-03-01', -2, calendar), '2027-02-25'); // Monday: Friday, Thursday
  assert.equal(addWorkingDays('2027-03-30', -2, calendar), '2027-03-24'); // Tuesday after Easter: skip Monday and Good Friday
  assert.equal(addWorkingDays('2027-03-30', -2, WEEKENDS_ONLY), '2027-03-26');
  assert.equal(addWorkingDays('2026-12-24', 2, calendar), '2026-12-29'); // Thursday: Christmas, weekend, Monday, Tuesday
  assert.equal(addDays('2027-01-31', 30), '2027-03-02');
  assert.equal(addYears('2028-02-29', 5), '2033-02-28');
  assert.throws(() => addWorkingDays('2030-01-02', 2, calendar), RangeError);
});

test('holiday table agrees with the Easter algorithm', () => {
  const easter = (y) => { // Anonymous Gregorian algorithm
    const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4;
    const g = Math.floor((8 * b + 13) / 25), h = (19 * a + b - d - g + 15) % 30;
    const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7;
    const m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114;
    return `${y}-${String(Math.floor(n / 31)).padStart(2, '0')}-${String((n % 31) + 1).padStart(2, '0')}`;
  };
  const expected = calendar.years.flatMap((y) => [
    ...['01-01', '05-01', '10-03', '12-25', '12-26'].map((d) => `${y}-${d}`),
    ...[-2, 1, 39, 50].map((n) => addDays(easter(y), n)),
  ]).sort();
  assert.deepEqual([...calendar.holidays].sort(), expected);
});

test('checker: deadlines hold on the last day and fail one day later', () => {
  const clean = checkAnnexVii(good, { calendar });
  assert.deepEqual(clean, { issues: [], unchecked: [] });
  const only = (change) => {
    const found = issuesOf(change);
    assert.equal(found.length, 1, JSON.stringify(found));
    return found[0];
  };
  let i = only({ completed_on: '2027-02-26' });
  assert.deepEqual([i.kind, i.rule, i.due], ['late_event', 'completed_2wd_before_shipment', '2027-02-25']);
  i = only({ receipt_confirmed_on: '2027-03-06' });
  assert.deepEqual([i.kind, i.rule, i.due], ['late_event', 'receipt_confirmed_2wd', '2027-03-05']);
  // 1 April 2027 + 30 days is Saturday 1 May, so the period ends on Monday 3 May (Reg. 1182/71, Art. 3(4)).
  assert.deepEqual(issuesOf({ certificate_on: '2027-05-03', retention_until: '2032-05-03' }), []);
  i = only({ certificate_on: '2027-05-04', retention_until: '2032-05-04' });
  assert.deepEqual([i.kind, i.rule, i.due], ['late_event', 'certificate_30_days', '2027-05-03']);
  // 2 April 2027 + 30 days is Sunday 2 May; 5 April + 30 days is Wednesday 5 May and is not moved.
  assert.equal(endOfPeriod(addDays('2027-04-02', 30), calendar), '2027-05-03');
  assert.equal(endOfPeriod(addDays('2027-04-05', 30), calendar), '2027-05-05');
  i = only({ recovery_completed_on: '2028-02-20', certificate_on: '2028-03-04', retention_until: '2033-03-04' });
  assert.deepEqual([i.kind, i.rule, i.due], ['late_event', 'certificate_1_year', '2028-03-03']);
});

test('checker: retention runs from the certificate and may be longer', () => {
  assert.equal(retentionUntil('2027-05-01'), '2032-05-01');
  assert.deepEqual(issuesOf({ retention_until: '2032-05-02' }), []);
  // Five years counted from the handover, the pattern in protocol/examples/19.
  const [i] = issuesOf({ retention_until: addYears(good.shipped_on, 5) });
  assert.deepEqual([i.kind, i.due, i.actual], ['wrong_retention_date', '2032-05-01', '2032-03-01']);
  assert.equal(issuesOf({ retention_until: undefined })[0].kind, 'missing_field');
});

test('checker: missing, malformed and implausible entries', () => {
  for (const f of FIELDS) assert.ok(issuesOf({ [f.key]: undefined }).some((i) => i.kind === 'missing_field' && i.fields[0] === f.key), f.key);
  assert.equal(issuesOf({ received_on: '03.03.2027' })[0].kind, 'missing_field');
  assert.ok(issuesOf({ received_on: '2027-02-27' }).some((i) => i.kind === 'date_order'));
  // A wrong but plausible value stays invisible.
  assert.deepEqual(issuesOf({ basel_code: 'B3010' }), []);
  // No certificate: retention cannot be judged, and the checker says so.
  assert.ok(checkAnnexVii({ ...good, certificate_on: undefined }, { calendar }).unchecked.some((u) => u.rule === 'retention_5_years'));
});

test('checker: an open file is only judged on what is already due', () => {
  const early = { completed_on: undefined, actual_quantity_t: undefined, carrier_id: undefined, receipt_confirmed_on: undefined, received_on: undefined, quantity_received_t: undefined, receipt_signature: undefined, recovery_completed_on: undefined, certificate_on: undefined, quantity_recovered_t: undefined, recovery_type: undefined, certificate_signature: undefined, retention_until: undefined };
  assert.deepEqual(issuesOf(early, { asOf: '2027-02-25' }), []);
  // Quantity and carrier may follow until the start of the shipment (Art. 18(5)).
  assert.deepEqual(issuesOf(early, { asOf: '2027-02-26' }).map((i) => [i.kind, i.rule]), [['late_event', 'completed_2wd_before_shipment']]);
  const afterStart = issuesOf(early, { asOf: '2027-03-02' }).flatMap((i) => i.fields);
  assert.ok(afterStart.includes('actual_quantity_t') && afterStart.includes('carrier_id'));
  const overdue = issuesOf({ receipt_confirmed_on: undefined }, { asOf: '2027-03-06' });
  assert.deepEqual(overdue.map((i) => [i.kind, i.rule, i.actual]), [['late_event', 'receipt_confirmed_2wd', null]]);
});

test('hand-computed document counts and entry counts', () => {
  const t = { imports_t: 4_617_476, exports_t: 1_214_123 };
  assert.deepEqual(shipments(t, 24), { imports: 192_395, exports: 50_589, total: 242_984 });
  assert.equal(shipments(t, 25).total, 233_265); // 184,700 + 48,565
  assert.deepEqual(result.results.derived.annex_vii_documents, { imports: 192_395, exports: 50_589, total: 242_984 });
  // 18 early entries x4, 4 at the start x3, 3 at receipt x2, 4 at the certificate x1, 5 signatures x1
  assert.equal(writesPerShipment(FLOWS.hand, 3), 18 * 4 + 4 * 3 + 3 * 2 + 4 + 5);
  assert.equal(writesPerShipment(FLOWS.loop_0_2_0, 3), 81);
  // Contact details of 5 early parties x4 and of the carrier x3 still go by hand, 28 entries are typed once.
  assert.equal(writesPerShipment(FLOWS.loop_0_3_0, 3), 5 * 4 + 3 + 28);
});

test('published numbers are taken over unchanged', () => {
  const p = result.results.published;
  assert.equal(p.imports_intra_eu_2025_t, 4_617_476);
  assert.equal(p.exports_intra_eu_2025_t, 1_214_123);
  assert.equal(result.results.derived.net_import_intra_eu_2025_t, 3_403_353);
});

test('sample invariants: order of events, quantities, window', () => {
  assert.equal(sample.length, BASE.sample);
  for (const { truth: t, trade } of sample) {
    assert.ok(t.shipped_on >= '2026-05-21' && t.shipped_on < '2027-09-01', t.shipped_on);
    assert.ok(trade.offered_on < trade.matched_on && trade.matched_on < t.completed_on);
    assert.ok(t.completed_on <= t.shipped_on && t.shipped_on <= t.received_on && t.received_on <= t.receipt_confirmed_on);
    assert.ok(t.received_on < t.recovery_completed_on && t.recovery_completed_on < t.certificate_on);
    assert.ok(isWorkingDay(t.shipped_on, calendar) && isWorkingDay(t.received_on, calendar));
    assert.ok(t.actual_quantity_t > 0 && t.quantity_received_t === t.actual_quantity_t && t.quantity_recovered_t <= t.quantity_received_t);
    assert.ok(trade.from_city.startsWith('DEMO ') && trade.to_city.startsWith('DEMO '));
    assert.notEqual(t.dispatch_country, t.destination_country);
  }
  assert.equal(new Set(sample.map((s) => s.trade.transfer_id)).size, BASE.sample);
});

test('LOOP round trip keeps carried entries and never writes barred ones', () => {
  const { truth, trade } = sample[0];
  const record = { ...truth, retention_until: retentionUntil(truth.certificate_on) };
  const docs = toLoop(record, trade);
  const back = fromLoop(docs);
  for (const key of loopScope({ version: '0.3.0' })) assert.equal(back[key], record[key], key);
  for (const f of FIELDS.filter((x) => x.loop === 'barred')) assert.ok(!JSON.stringify(docs).includes(f.key), f.key);
  const narrow = fromLoop(toLoop(record, trade, { version: '0.2.0' }));
  assert.deepEqual(new Set(Object.keys(narrow)), loopScope({ version: '0.2.0' }));
});

test('modelled shares match the closed form 1 - (1 - p)^n within sampling noise', () => {
  for (const [name, flow] of Object.entries(FLOWS)) {
    const p = 1 - (1 - BASE.error_rate) ** writesPerShipment(flow, BASE.copy_steps);
    const fourSigma = 400 * Math.sqrt((p * (1 - p)) / BASE.sample);
    assert.ok(Math.abs(base.flows[name].documents_with_a_defect_pct - 100 * p) < fourSigma, name);
  }
});

test('finding and entries keep DIWASS and the by-construction effects visible', () => {
  assert.match(result.finding, /does not replace DIWASS/);
  assert.match(result.finding, /voluntary until 1 September 2027/);
  assert.ok(result.assumptions.some((a) => a.name === 'retention_date_by_rule_in_one_flow'));
  const { hand_with_check: paper, loop_0_3_0: loop } = result.results.modelled.unnoticed_mistake_pct_over_four_seeds;
  assert.ok(paper.min <= paper.max && loop.min <= loop.max);
  // The finding says the order of the two checked flows turns when entries are copied less often.
  const few = result.sensitivity.find((r) => r.assumption === 'copy_steps' && r.value === 1);
  assert.ok(few.loop_0_3_0_not_pointed_out_pct > few.hand_with_check_not_pointed_out_pct);
  // A retention date covers the whole last day.
  assert.match(result.payloads.find((p) => p['@type'] === 'Transfer').traceability.retention_until, /T23:59:59Z$/);
});

test('no effect is credited beyond the assumptions', () => {
  const none = simulate({ ...BASE, error_rate: 0, retention_error_rate: 0 }).flows;
  for (const f of Object.values(none)) {
    assert.equal(f.documents_with_a_defect_pct, 0);
    assert.equal(f.retention_date_too_early_or_missing, 0);
    assert.equal(f.late_events_false_alarm, 0);
  }
  // Without copies the carried flow has no advantage at all.
  const flat = simulate({ ...BASE, copy_steps: 0 }).flows;
  assert.equal(flat.loop_0_3_0.documents_with_a_defect_pct, flat.hand.documents_with_a_defect_pct);
  // Lateness is the same everywhere; the defined fields alone find none of it.
  assert.equal(new Set(Object.values(base.flows).map((f) => f.late_events)).size, 1);
  assert.equal(base.flows.loop_0_2_0.late_events_found, 0);
  const [entries, rules] = result.results.derived.before_after;
  assert.deepEqual([entries.total, entries.before, entries.after], [34, 7, 23]);
  assert.deepEqual([rules.total, rules.before, rules.after], [RULES.length, 0, RULES.length]);
  // The list in annex-vii.mjs and the schema files agree on what is new.
  for (const c of result.results.derived.fields_loop_can_carry) assert.equal(c.since, FIELDS.find((f) => f.key === c.key).loop === 'added' ? '0.3.0' : '0.2.0', c.key);
  assert.equal(entries.after + result.results.derived.fields_loop_does_not_carry.length, 34);
});

test('found never exceeds present, more errors never mean fewer defects', () => {
  for (const f of Object.values(base.flows)) {
    assert.ok(f.omitted_entries_found <= f.omitted_entries && f.wrong_values_found <= f.wrong_values);
    assert.ok(f.late_events_found <= f.late_events && f.retention_date_found <= f.retention_date_too_early_or_missing);
    assert.ok(f.documents_with_a_defect_nobody_pointed_out_pct <= f.documents_with_a_defect_pct);
  }
  const shares = result.sensitivity.filter((r) => r.assumption === 'error_rate').map((r) => r.hand_defect_pct);
  assert.deepEqual(shares, [...shares].sort((a, b) => a - b));
  const docs = result.sensitivity.filter((r) => r.assumption === 'load_t').map((r) => r.annex_vii_documents);
  assert.deepEqual(docs, [...docs].sort((a, b) => b - a));
});

test('an altered value always differs and keeps its type', () => {
  for (const v of ['2027-03-01', 24.1, 'B3020', 'R3', '20 01 01', 'NL', 'OP-DEMO-NL-ARR-000001'])
    for (let u = 0; u < 1; u += 0.05) {
      const w = alter(v, u);
      assert.notEqual(w, v);
      assert.equal(typeof w, typeof v);
      if (isDate(v)) assert.ok(isDate(w));
      if (typeof v === 'number') assert.ok(w > 0);
    }
});

test('result contract, determinism and flagged example', async () => {
  assertResult(result);
  assert.equal(stableJson(await run()), stableJson(result));
  const [clean, flawed] = result.results.modelled.example_documents;
  assert.deepEqual(clean.findings, []);
  assert.deepEqual(new Set(flawed.findings.map((i) => i.kind)), new Set(['late_event', 'wrong_retention_date']));
});

test('payloads are valid LOOP v0.3.0 documents', { skip: !existsSync(join(PROTOCOL_DIR, 'node_modules', 'ajv')) && 'set LOOP_PROTOCOL_DIR' }, () => {
  const validate = createValidator();
  assert.ok(result.payloads.length >= 3 && result.payloads.length <= 8);
  result.payloads.forEach(validate);
  assert.doesNotMatch(JSON.stringify(result.payloads), /@(?!context|type)|contact|signature|phone/i);
});
