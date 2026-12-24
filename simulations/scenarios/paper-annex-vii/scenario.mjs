// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT
//
// Cross-border waste paper: how many Annex VII documents, and what a rule check
// on a LOOP Transfer can and cannot see. The published part is two Eurostat
// numbers. Error and delay rates are declared assumptions, not measurements.

import { join } from 'node:path';
import { prng, readJson, round, sum } from '../../lib/core.mjs';
import { change, defines } from '../../lib/schema-fields.mjs';
import {
  addDays, addWorkingDays, checkAnnexVii, CONDITIONAL_FIELDS, DE_NATIONWIDE, FIELDS, fromLoop,
  isWorkingDay, loopScope, retentionUntil, RULES, toLoop, WEEKENDS_ONLY,
} from './annex-vii.mjs';

const FIXTURE = 'fixtures/paper-annex-vii/de-paper-trade.json';
const fixture = readJson(join(import.meta.dirname, '..', '..', FIXTURE));

export const BASE = {
  seed: 20271, sample: 2000, load_t: 24, error_rate: 0.01, omission_share: 0.5, copy_steps: 3,
  late_rate: 0.05, retention_error_rate: 0.1, calendar: DE_NATIONWIDE,
};
const MAX_STEPS = 5;
const WINDOW = { first: '2026-06-01', days: 457 }; // 1 June 2026 to 31 August 2027

const ABROAD = [['NL', 'RTM', 'Rotterdam'], ['AT', 'VIE', 'Wien'], ['FR', 'SXB', 'Strasbourg'], ['PL', 'WAW', 'Warszawa']];
const GERMANY = [['DE', 'CGN', 'Köln'], ['DE', 'LEJ', 'Leipzig'], ['DE', 'AGB', 'Augsburg']];

/** Which copies fall away and what the rule check can see, per flow. */
export const FLOWS = {
  hand: { carried: () => false, scope: null, checked: false, ruleRetention: false },
  hand_with_check: { carried: () => false, scope: null, checked: true, ruleRetention: false },
  loop_0_2_0: { carried: (f) => f.loop === 'named' || f.loop === 'linked', scope: loopScope({ version: '0.2.0' }), checked: true, ruleRetention: false },
  loop_0_3_0: { carried: (f) => f.loop !== 'barred', scope: loopScope({ version: '0.3.0' }), checked: true, ruleRetention: true },
};

/** Loads of `load` tonnes, rounded up per direction because imports and exports never share a truck. */
export function shipments(tonnes, load) {
  const imports = Math.ceil(tonnes.imports_t / load);
  const exports = Math.ceil(tonnes.exports_t / load);
  return { imports, exports, total: imports + exports };
}

const STAGE_INDEX = { before: 0, start: 1, receipt: 2, certificate: 3 };
/** One first entry plus the copies into later papers. Signatures are never copied. */
export function writes(field, flow, copySteps) {
  if (field.signed || flow.carried(field)) return 1;
  return 1 + Math.max(0, copySteps - STAGE_INDEX[field.stage]);
}
export const writesPerShipment = (flow, copySteps) => sum(FIELDS.map((f) => writes(f, flow, copySteps)));

/** True events. The same shipments and the same delays go through every flow. */
export function makeShipments(p) {
  const rnd = prng(p.seed);
  const pick = (xs) => xs[Math.floor(rnd() * xs.length)];
  const int = (lo, hi) => lo + Math.floor(rnd() * (hi - lo + 1));
  const t = fixture.series.intra_eu['2025'];
  const importShare = t.imports_t / (t.imports_t + t.exports_t);
  const out = [];
  for (let i = 0; i < p.sample; i++) {
    const inbound = rnd() < importShare;
    const [from, to] = inbound ? [pick(ABROAD), pick(GERMANY)] : [pick(GERMANY), pick(ABROAD)];
    let shipped = addDays(WINDOW.first, int(0, WINDOW.days - 1));
    while (!isWorkingDay(shipped, DE_NATIONWIDE)) shipped = addDays(shipped, -1);
    // Draw both branches every time so a changed rate does not shift the stream.
    const late = [rnd(), rnd(), rnd()].map((u) => u < p.late_rate);
    const lead = [int(2, 5), int(0, 1)];
    const confirm = [int(0, 2), int(3, 6)];
    const certify = [int(1, 30), int(31, 60)];
    const transit = int(1, 3);
    const recovery = int(5, 90);
    const load = round(p.load_t - 1 + 2 * rnd(), 1);
    const wrongRetention = rnd() < p.retention_error_rate;
    const matchedBefore = int(1, 4);
    const offeredBefore = int(2, 7);

    let received = addDays(shipped, transit);
    while (!isWorkingDay(received, DE_NATIONWIDE)) received = addDays(received, 1);
    const completed = addWorkingDays(shipped, -(late[0] ? lead[1] : lead[0]), DE_NATIONWIDE);
    const confirmed = addWorkingDays(received, late[1] ? confirm[1] : confirm[0], DE_NATIONWIDE);
    const recovered = addDays(received, recovery);
    const certificate = addDays(recovered, late[2] ? certify[1] : certify[0]);
    const n = String(i + 1).padStart(6, '0');
    const op = (role, c) => `OP-DEMO-${c[0]}-${role}-${n}`;
    const matchedOn = addDays(completed, -matchedBefore);
    out.push({
      wrongRetention,
      trade: {
        from_city: `DEMO ${from[2]}`, to_city: `DEMO ${to[2]}`, offered_t: load,
        material_id: `MAT-${from[0]}-${from[1]}-${shipped.slice(0, 4)}-PAPER-${n}`,
        offer_id: `OFR-A7-${n}`, match_id: `MCH-A7-${n}`, transfer_id: `TRF-A7-${n}`,
        offered_on: addDays(matchedOn, -offeredBefore), matched_on: matchedOn, offer_until: addDays(matchedOn, 7),
        document_url: `https://example.org/demo/annex-vii/${n}`,
      },
      truth: {
        arranger_id: op('ARR', from), arranger_contact: 'form only', consignee_id: op('CNS', to), consignee_contact: 'form only',
        actual_quantity_t: load, shipped_on: shipped, carrier_id: op('CAR', from), carrier_contact: 'form only', transport_mode: 'road',
        carrier_signature: 'form only', producer_id: op('PRO', from), producer_contact: 'form only', dispatch_site_id: `SITE-DEMO-${from[0]}-${n}`,
        dispatch_site_contact: 'form only', facility_id: `FAC-DEMO-${to[0]}-${n}`, facility_contact: 'form only', recovery_code: 'R3',
        waste_description: 'paper-mixed', basel_code: 'B3020', ewc_code: '20 01 01', dispatch_country: from[0], destination_country: to[0],
        completed_on: completed, arranger_signature: 'form only', producer_signature: 'form only', received_on: received,
        receipt_confirmed_on: confirmed, quantity_received_t: load, receipt_signature: 'form only', recovery_completed_on: recovered,
        certificate_on: certificate, quantity_recovered_t: load, recovery_type: 'recycled', certificate_signature: 'form only',
      },
    });
  }
  return out;
}

/** A wrong value that still looks right: shifted date, changed weight, one other digit. */
export function alter(value, u) {
  const k = 1 + Math.floor(u * 9); // 1..9
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return addDays(value, k % 2 ? k : -k);
  if (typeof value === 'number') return round(value + (k % 2 ? 1 : -1) * k * 0.3, 1);
  const i = value.search(/\d(?=\D*$)/);
  if (i >= 0) return `${value.slice(0, i)}${(Number(value[i]) + k) % 10}${value.slice(i + 1)}`;
  return `${value}*`;
}
const WORD_SWAPS = { road: 'rail', 'paper-mixed': 'cardboard', recycled: 'other recovery' };

/** Pass one shipment through a flow; `draws` are shared between flows. */
function record(shipment, draws, flow, p) {
  const written = { ...shipment.truth };
  const defects = [];
  FIELDS.forEach((f, fi) => {
    const n = writes(f, flow, p.copy_steps);
    for (let s = 0; s < n; s++) {
      const [error, kind, value] = draws[fi][s];
      if (error >= p.error_rate) continue;
      if (f.signed || kind < p.omission_share) written[f.key] = undefined;
      else written[f.key] = WORD_SWAPS[written[f.key]] ?? alter(written[f.key], value);
      defects.push({ key: f.key, type: written[f.key] === undefined ? 'omitted' : 'altered' });
      break; // the first defect is copied on
    }
  });
  const from = written.certificate_on ?? (flow.ruleRetention ? undefined : shipment.truth.certificate_on);
  if (flow.ruleRetention) written.retention_until = from && retentionUntil(from);
  else written.retention_until = retentionUntil(shipment.wrongRetention ? (written.shipped_on ?? shipment.truth.shipped_on) : from);
  return { written, defects };
}

const LATE = new Set(['late_event']);
const keyOf = (i) => `${i.kind}:${i.rule}`;

export function simulate(p) {
  const all = makeShipments(p);
  const rnd = prng(p.seed + 1);
  const draws = all.map(() => FIELDS.map(() => Array.from({ length: 1 + MAX_STEPS }, () => [rnd(), rnd(), rnd()])));
  const truths = all.map((s) => ({ ...s.truth, retention_until: retentionUntil(s.truth.certificate_on) }));
  const truthIssues = truths.map((t) => checkAnnexVii(t, { calendar: p.calendar }).issues);
  const lateTrue = sum(truthIssues.map((x) => x.filter((i) => LATE.has(i.kind)).length));
  const flows = {};
  for (const [name, flow] of Object.entries(FLOWS)) {
    const c = { docsWithDefect: 0, docsNotPointedOut: 0, omitted: 0, altered: 0, omittedFound: 0, alteredFound: 0, lateFound: 0, lateFalse: 0, retentionWrong: 0, retentionFound: 0 };
    all.forEach((s, i) => {
      const { written, defects } = record(s, draws[i], flow, p);
      let seen = written;
      if (flow.scope) {
        const docs = toLoop(written, s.trade, { version: name === 'loop_0_3_0' ? '0.3.0' : '0.2.0' });
        seen = fromLoop(docs);
      }
      const issues = flow.checked ? checkAnnexVii(seen, { calendar: p.calendar, scope: flow.scope }).issues : [];
      const known = new Set(truthIssues[i].map(keyOf));
      const fresh = issues.filter((x) => !known.has(keyOf(x)));
      let open = 0;
      for (const d of defects) {
        const found = d.type === 'omitted'
          ? issues.some((x) => x.kind === 'missing_field' && x.fields.includes(d.key))
          : fresh.some((x) => x.kind !== 'missing_field' && x.fields.includes(d.key));
        c[d.type] += 1;
        if (found) c[`${d.type}Found`] += 1;
        else open += 1;
      }
      if (defects.length) c.docsWithDefect += 1;
      if (open) c.docsNotPointedOut += 1;
      const lateSeen = issues.filter((x) => LATE.has(x.kind)).map(keyOf);
      c.lateFound += lateSeen.filter((k) => known.has(k)).length;
      c.lateFalse += lateSeen.filter((k) => !known.has(k)).length;
      if (!written.retention_until || written.retention_until < truths[i].retention_until) {
        c.retentionWrong += 1;
        if (issues.some((x) => x.rule === 'retention_5_years' || x.fields.includes('certificate_on'))) c.retentionFound += 1;
      }
    });
    const share = (x) => round((100 * x) / all.length, 1);
    const writesN = writesPerShipment(flow, p.copy_steps);
    flows[name] = {
      manual_entries_per_document: writesN,
      documents_with_a_defect_pct: share(c.docsWithDefect),
      documents_with_a_defect_closed_form_pct: round(100 * (1 - (1 - p.error_rate) ** writesN), 1),
      documents_with_a_defect_nobody_pointed_out_pct: share(c.docsNotPointedOut),
      omitted_entries: c.omitted, omitted_entries_found: c.omittedFound,
      wrong_values: c.altered, wrong_values_found: c.alteredFound,
      late_events: lateTrue, late_events_found: c.lateFound, late_events_false_alarm: c.lateFalse,
      retention_date_too_early_or_missing: c.retentionWrong, retention_date_found: c.retentionFound,
    };
  }
  return { flows, all, truthIssues, lateTrue };
}

export async function run() {
  const intra = fixture.series.intra_eu['2025'];
  const extra = fixture.series.extra_eu['2025'];
  const base = simulate(BASE);
  const F = base.flows;
  const docs = shipments(intra, BASE.load_t);
  // Read from the schema files of both versions, not from the list above.
  const placed = (version, f) => Boolean(f.path) && (f.path.startsWith('MaterialDNA.') ? defines(version, 'MaterialDNA', f.path.slice(12)) : defines(version, 'Transfer', f.path));
  const held = (version) => FIELDS.filter((f) => placed(version, f));
  const barred = FIELDS.filter((f) => f.loop === 'barred').length;
  const [before, after] = [held('0.2.0').length, held('0.3.0').length];
  const checkable = (scope) => RULES.filter((r) => r.needs.every((k) => scope.has(k))).length;

  // Effect of the holiday table on the two working-day deadlines.
  const weekend = base.all.map((s) => checkAnnexVii({ ...s.truth, retention_until: retentionUntil(s.truth.certificate_on) }, { calendar: WEEKENDS_ONLY }).issues.map(keyOf).join());
  const verdictChanged = weekend.filter((k, i) => k !== base.truthIssues[i].map(keyOf).join()).length;

  const sensitivity = [];
  for (const load_t of [18, 20, 22, 24, 26]) sensitivity.push({ assumption: 'load_t', value: load_t, annex_vii_documents: shipments(intra, load_t).total });
  const flowRow = (assumption, value, override) => {
    const { flows } = simulate({ ...BASE, ...override });
    const row = { assumption, value };
    for (const [name, r] of Object.entries(flows)) {
      row[`${name}_defect_pct`] = r.documents_with_a_defect_pct;
      row[`${name}_not_pointed_out_pct`] = r.documents_with_a_defect_nobody_pointed_out_pct;
    }
    return row;
  };
  for (const v of [0.001, 0.0025, 0.005, 0.01, 0.02, 0.05]) sensitivity.push(flowRow('error_rate', v, { error_rate: v }));
  for (const v of [0, 1, 2, 3, 4, 5]) sensitivity.push(flowRow('copy_steps', v, { copy_steps: v }));
  for (const v of [0, 0.25, 0.5, 0.75, 1]) sensitivity.push(flowRow('omission_share', v, { omission_share: v }));
  for (const v of [1, 2, 3]) sensitivity.push(flowRow('seed', BASE.seed + 100 * v, { seed: BASE.seed + 100 * v }));
  for (const v of [0, 0.05, 0.1, 0.2]) {
    const { flows, lateTrue } = simulate({ ...BASE, late_rate: v });
    sensitivity.push({ assumption: 'late_rate', value: v, late_events_in_every_flow: lateTrue, found_hand: flows.hand.late_events_found, found_hand_with_check: flows.hand_with_check.late_events_found, found_loop_0_2_0: flows.loop_0_2_0.late_events_found, found_loop_0_3_0: flows.loop_0_3_0.late_events_found });
  }
  for (const v of [0, 0.05, 0.1, 0.3]) {
    const { flows } = simulate({ ...BASE, retention_error_rate: v });
    sensitivity.push({ assumption: 'retention_error_rate', value: v, ...Object.fromEntries(Object.entries(flows).map(([k, r]) => [`${k}_retention_wrong`, r.retention_date_too_early_or_missing])) });
  }

  // Two shipments as full LOOP documents: one without a finding, one with a late receipt confirmation.
  const inbound = (s) => s.trade.to_city === 'DEMO Köln';
  const clean = base.all.findIndex((s, i) => inbound(s) && !base.truthIssues[i].length);
  const flawed = base.all.findIndex((s, i) => s.trade.from_city === 'DEMO Leipzig' && base.truthIssues[i].some((x) => x.rule === 'receipt_confirmed_2wd'));
  const cleanDocs = toLoop({ ...base.all[clean].truth, retention_until: retentionUntil(base.all[clean].truth.certificate_on) }, base.all[clean].trade);
  // The flawed one also counts the five years from the shipment, as protocol/examples/19 does.
  const flawedDocs = toLoop({ ...base.all[flawed].truth, retention_until: retentionUntil(base.all[flawed].truth.shipped_on) }, base.all[flawed].trade);
  const findings = (docsOf) => checkAnnexVii(fromLoop(docsOf), { calendar: DE_NATIONWIDE, scope: loopScope({ version: '0.3.0' }) }).issues.map((i) => ({ kind: i.kind, rule: i.rule, article: i.article, due: i.due, actual: i.actual }));

  // Sampling noise is as large as the gap between the two checked flows, so the finding quotes a range over four seeds.
  const bySeed = (name) => {
    const xs = [F[name].documents_with_a_defect_nobody_pointed_out_pct, ...sensitivity.filter((r) => r.assumption === 'seed').map((r) => r[`${name}_not_pointed_out_pct`])];
    return { min: Math.min(...xs), max: Math.max(...xs) };
  };
  const unnoticed = { hand_with_check: bySeed('hand_with_check'), loop_0_3_0: bySeed('loop_0_3_0') };
  const span = ({ min, max }) => `${Math.round(min)} to ${Math.round(max)} %`;

  const { source } = fixture;
  return {
    id: 'paper-annex-vii',
    title: 'Cross-border waste paper: the Annex VII paper trail',
    question: 'How many Annex VII documents does German intra-EU waste-paper trade need, and what would a rule check on a LOOP Transfer find or miss?',
    status: 'modelled scenario, lab demo only',
    finding:
      `Germany traded ${round((intra.imports_t + intra.exports_t) / 1e6, 2)} million tonnes of waste paper with other EU countries in 2025; at an assumed ${BASE.load_t} t per truck that is about ${(1000 * Math.round(docs.total / 1000)).toLocaleString('en-US')} loads, each of which would need an Annex VII document. ` +
      `With schema 0.2.0 LOOP had a defined place for only ${before} of the ${FIELDS.length} entries we checked, and ${checkable(loopScope({ version: '0.2.0' })) || 'none'} of the ${RULES.length} legal date rules could be checked from them; schema 0.3.0 has a place for ${after} and makes ${checkable(loopScope({ version: '0.3.0' }))} rules checkable, while the other ${barred} entries are personal data or signatures and stay out on purpose. ` +
      `Even with these fields, the model leaves ${span(unnoticed.loop_0_3_0)} of documents with an unnoticed mistake, hardly better than the ${span(unnoticed.hand_with_check)} from running the same check on typed-up paper forms, and worse if entries are copied less often than we assume; both figures also assume that one manual entry in a hundred goes wrong, and no check makes a late confirmation arrive on time. ` +
      'LOOP does not replace DIWASS, the EU system for these documents, which stays voluntary until 1 September 2027 under an agreement of 25 November 2026 and is mandatory from then; the duties lie with the companies involved, not with a city.',
    inputs: [{ name: 'German trade in waste paper, intra-EU and extra-EU', fixture: FIXTURE, ...source }],
    assumptions: [
      { name: 'load_t', value: BASE.load_t, unit: 't per truck', why: 'Declared round value for a full articulated lorry. No measured load is in the data. Rail and barge lots are larger and would need fewer documents.', range: [18, 26] },
      { name: 'one_document_per_truck', value: 1, unit: 'documents per load', why: 'Every load is treated as one road shipment above 20 kg of green-listed paper (Basel B3020) with its own Annex VII document. The trade statistics do not record this.', range: [1, 1] },
      { name: 'error_rate', value: BASE.error_rate, unit: 'per manual entry', why: 'ASSUMPTION. No published error rate for Annex VII documents was found. One in a hundred is a round value; the difference between the flows depends directly on it.', range: [0.001, 0.05] },
      { name: 'omission_share', value: BASE.omission_share, unit: 'share of errors', why: 'ASSUMPTION. Half of the errors leave an entry empty, half write a wrong but plausible value. A missing signature always counts as empty.', range: [0, 1] },
      { name: 'copy_steps', value: BASE.copy_steps, unit: 'copies of an early entry', why: 'ASSUMPTION. An entry known at the order is copied three times: into the Annex VII form, the intake record of the facility and the certificate file. Entries that arise later are copied less often.', range: [0, 5] },
      { name: 'carried_fields_are_not_retyped', value: 1, unit: 'entries', why: 'True by construction: an entry carried in the record is typed once and never copied. The first entry can still be wrong in every flow.', range: [1, 1] },
      { name: 'late_rate', value: BASE.late_rate, unit: 'per deadline', why: 'ASSUMPTION. Completion, receipt confirmation and certificate each miss the deadline in 5 % of cases, equally in every flow. No reminder effect is assumed.', range: [0, 0.2] },
      { name: 'retention_error_rate', value: BASE.retention_error_rate, unit: 'per hand-calculated date', why: 'ASSUMPTION. Share of hand-calculated retention dates that count the five years from the shipment instead of the certificate.', range: [0, 0.3] },
      { name: 'retention_date_by_rule_in_one_flow', value: 1, unit: 'flow', why: 'Set by us, not a result: only the flow with all fields computes the retention date from the certificate, so it has almost no wrong dates. A formula in a spreadsheet would do the same. These dates are counted separately and are not part of the mistake shares.', range: [0, 1] },
      { name: 'producer_entries_always_needed', value: 1, unit: 'per document', why: 'Simplest case: the arranger is not the waste producer, and the producer also signs. Art. 18(4) asks for that signature only in this case and only where practicable.', range: [0, 1] },
      { name: 'event_times', value: 'transit 1-3 days, recovery 5-90 days after receipt', why: 'Declared uniform ranges. They only place the dates on a calendar. The one-year limit is never reached with them and is covered by unit tests.', range: ['1 day', '90 days'] },
      { name: 'working_days', value: 'Monday to Friday without the public holidays common to all German Laender, 2026-2029', why: 'Declared table. The start day is not counted. The limits of 30 days and one year move to the next working day when they end on a weekend or holiday (Regulation 1182/71, Art. 3(4)); the five years of retention are not moved. The rule uses the holidays of the country where the action is due; the model wrongly applies the German ones to facilities and senders abroad.', range: ['weekends only', 'table of all Laender and Member States'] },
      { name: 'sample', value: BASE.sample, unit: 'shipments', why: 'Seeded sample with shipping dates from 1 June 2026 to 31 August 2027, while DIWASS is voluntary for these documents.', range: [2000, 2000] },
    ],
    results: {
      published: {
        imports_intra_eu_2025_t: intra.imports_t, exports_intra_eu_2025_t: intra.exports_t,
        imports_extra_eu_2025_t: extra.imports_t, exports_extra_eu_2025_t: extra.exports_t,
        intra_eu_series_t: fixture.series.intra_eu,
      },
      derived: {
        intra_eu_total_2025_t: intra.imports_t + intra.exports_t,
        net_import_intra_eu_2025_t: intra.imports_t - intra.exports_t,
        annex_vii_documents: docs,
        field_coverage: { entries_checked: FIELDS.length, defined_in_0_2_0: before, defined_in_0_3_0: after, barred_personal_data_or_signature: barred },
        fields_loop_can_carry: held('0.3.0').map((f) => ({ key: f.key, box: f.box, label: f.label, path: f.path, since: placed('0.2.0', f) ? '0.2.0' : '0.3.0' })),
        fields_loop_does_not_carry: FIELDS.filter((f) => !placed('0.3.0', f)).map(({ key, box, label }) => ({ key, box, label, reason: 'personal data or signature, barred by SPECIFICATION.md section 3.5' })),
        conditional_fields: CONDITIONAL_FIELDS.map((f) => ({ box: f.box, label: f.label, path: placed('0.3.0', f) ? f.path : null })),
        date_rules: RULES.map(({ id, article }) => ({ id, article })),
        before_after: [
          change('Annex VII entries with a defined place in LOOP', 'entries', FIELDS.length, before, after),
          change('Legal date rules that can be checked from a LOOP record', 'rules', RULES.length, checkable(loopScope({ version: '0.2.0' })), checkable(loopScope({ version: '0.3.0' }))),
        ],
      },
      modelled: {
        sample_shipments: BASE.sample,
        flows: F,
        late_events_by_rule: Object.fromEntries(RULES.slice(0, 4).map((r) => [r.id, base.truthIssues.flat().filter((i) => i.rule === r.id).length])),
        unnoticed_mistake_pct_over_four_seeds: unnoticed,
        verdict_changes_without_holiday_table: verdictChanged,
        example_documents: [
          { transfer_id: cleanDocs.transfer.id, findings: findings(cleanDocs) },
          { transfer_id: flawedDocs.transfer.id, findings: findings(flawedDocs) },
        ],
      },
    },
    sensitivity,
    limits: [
      'LOOP does not replace DIWASS and is not connected to it. A LOOP record is not an Annex VII document and has no legal effect.',
      'The error, copy and delay rates are assumptions. The scenario does not show how many real documents contain mistakes.',
      'Fewer mistakes in the carried flow follow from the assumption that a carried entry is not retyped. DIWASS or any other shared record would give the same effect; it is not specific to LOOP.',
      'The same rule check on typed-up paper forms finds missing entries and late dates too. The check does not need LOOP. The model counts no extra mistakes for typing the forms up, which favours the paper flow.',
      'Almost no wrong retention dates in the LOOP flow with all fields is a consequence of how we set it up (date computed by rule), not evidence for LOOP.',
      'Contact details and signatures stay outside LOOP, so its check cannot see when they are missing. With two or fewer copy steps the check on typed-up paper forms leaves fewer unnoticed mistakes than the LOOP flow.',
      'The check cannot see a wrong but plausible value, for example another valid waste code. It finds missing entries, late dates and wrong retention dates.',
      'A late event is reported, not prevented. Late events are the same in every flow.',
      'The flow with all fields uses the optional shipment block of schema 0.3.0. Receivers that know only 0.2.0 keep these fields but do not check them.',
      'The paper form has one date each in boxes 14 and 15. The two-day and 30-day rules also need the date of confirmation and the date recovery was completed. The scenario assumes that both are recorded.',
      'The life cycle assumes that a Transfer can be updated after handover. The lab backend can only create and read a Transfer.',
      'Eurostat gives national totals only. Routes, cities and operators in the sample are invented and no real city takes part.',
      'The 2025 tonnage predates the application of Regulation (EU) 2024/1157 on 21 May 2026. Trade statistics count waste paper by goods code, not by legal waste status, and do not show the transport mode.',
      'Trade with countries outside the EU is shown but not counted as documents.',
      'Imported tonnage is material that was already traded. It is not a surplus open to new offers.',
      'German nationwide holidays are applied to every party, also to facilities and senders abroad, and holidays of single Laender are missing. Some working-day deadlines are therefore a day or more too early or too late.',
      'Contracts under Art. 18(10), interim recovery, several carriers and shipments refused at the facility are not modelled. Quantities received and recovered are set equal to the quantity shipped.',
      'Not every mistake has the same weight. The Regulation treats minor clerical errors differently; the scenario counts all mistakes equally.',
    ],
    regulation: [
      { instrument: 'Regulation (EU) 2024/1157 on shipments of waste, Art. 18 and 20', status_today: 'In force; applies since 21 May 2026.', relevance: 'Annex VII is completed no later than two working days before the shipment starts; actual quantity, carrier and container number may follow up to the start. Receipt is confirmed within two working days. The certificate is due no later than 30 days after recovery is completed and no later than one year after receipt. The information is kept in the Union for at least five years from the certificate. The duties fall on the person who arranges the shipment, the consignee and the facility.', source_url: 'https://eur-lex.europa.eu/eli/reg/2024/1157/oj/eng' },
      { instrument: 'DIWASS transition for green-listed waste (Regulation (EU) 2024/1157, Art. 18(4) and 27)', status_today: 'Voluntary for Annex VII documents until 1 September 2027, mandatory from then. This rests on a common understanding of 25 November 2026 between the Commission and Member States; no amendment of the Regulation was found. Published guidance of the German environment ministry, dated 28 April 2026, still names 1 January 2027, and no German notice with the new date was found as of 23 December 2026.', relevance: 'Paper on the new Annex VII form remains possible until then. From then on DIWASS carries these documents, whatever a city runs. LOOP does not replace DIWASS. Companies in Germany should confirm the date with their Land authority.', source_url: 'https://environment.ec.europa.eu/news/eu-extends-digital-transition-waste-shipment-documents-2026-11-25_en' },
    ],
    payloads: [cleanDocs.material, cleanDocs.offer, cleanDocs.match, cleanDocs.transfer, flawedDocs.material, flawedDocs.offer, flawedDocs.match, flawedDocs.transfer],
  };
}
