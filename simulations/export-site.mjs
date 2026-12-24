// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT
//
// Copies what the scenarios page shows out of the results, so text and numbers
// on the site are never typed by hand.
// node export-site.mjs [--check] [--out <file>]   default: ../apps/site/app/data/scenarios.json

import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { readJson, stableJson } from './lib/core.mjs';

const here = import.meta.dirname;
const args = process.argv.slice(2);
const at = args.indexOf('--out');
const out = resolve(at >= 0 ? args[at + 1] : join(here, '..', 'apps', 'site', 'app', 'data', 'scenarios.json'));

const need = (v, what) => {
  if (v === undefined || v === null || Number.isNaN(v)) throw new Error(`missing in result: ${what}`);
  return v;
};

/** One chart per scenario. kind tells the page which of its SVG components to use. */
const CHARTS = {
  'recyclables-exchange-nrw': (r) => {
    const label = {
      price_only: 'Buyers look only at price',
      spec: 'LoopCost today (0.02 LC per km)',
      spec_signals: 'LoopCost today with 5 % signals',
      tonne_km: 'Assumed 0.10 LC per tonne and km',
      flat_higher: 'Same charge for a full truck, but flat',
      shortest_possible: 'Shortest possible plan',
    };
    return {
      kind: 'bars', unit: 'km per tonne', title: 'Average distance per tonne in the model',
      reference: { label: 'Real average, German trucks', value: need(r.results.derived.average_real_haul_gt14_germany_2025_km, 'real haul') },
      rows: Object.entries(label).map(([k, name]) => ({ label: name, value: need(r.results.modelled.rules[k]?.km_per_tonne, k) })),
    };
  },
  'home-battery-second-life': (r) => ({
    kind: 'stacked-years', unit: 'units per year', title: 'Battery units leaving first use, Munich and Berlin',
    series: ['Placed on the market before 18 February 2027 (no passport duty)', 'Placed on the market later'],
    rows: r.results.modelled.yearly_munich_and_berlin.map((y) => ({
      year: y.year,
      values: [Math.round(need(y.already_registered, 'registered') + need(y.installed_from_2027_placed_before_date, 'before')), Math.round(need(y.placed_after_date, 'after'))],
    })),
  }),
  'construction-loop': (r) => ({
    kind: 'line', unit: '% of reusable mass matched', xUnit: 'days of notice', title: 'Share matched locally, by days of notice',
    rows: need(r.results.modelled.match_window.find((m) => m.scope === 'both cities, each matching locally'), 'match window').rows
      .map((x) => ({ x: x.lead_days, value: Math.round(x.matched_share_mean * 1000) / 10 })),
  }),
  'it-equipment-reuse': (r) => ({
    kind: 'line-band', unit: '% prepared for reuse', xUnit: 'depots that see each other\'s offers', title: 'Reuse share, by network size',
    reference: { label: 'Published share, Germany 2024', value: need(r.results.derived.germany_2024_share_pct, 'share') },
    rows: r.results.modelled.network_size.map((n) => ({ x: n.nodes, value: n.share_mean_pct, low: n.share_p05_pct, high: n.share_p95_pct })),
  }),
  'paper-annex-vii': (r) => {
    const c = r.results.derived.field_coverage;
    const row = (label, held) => {
      const barred = need(c.barred_personal_data_or_signature, 'barred');
      return { label, values: [need(held, label), need(c.entries_checked, 'entries') - held - barred, barred] };
    };
    return {
      kind: 'stacked-bars', unit: 'entries', title: `Annex VII entries LOOP can hold (${need(c.entries_checked, 'entries')} checked)`,
      series: ['Defined place in LOOP', 'No defined place', 'Personal data or signature, kept out on purpose'],
      rows: [row('Schema 0.2.0', c.defined_in_0_2_0), row('Schema 0.3.0', c.defined_in_0_3_0)],
    };
  },
};

/** Readable names for the assumptions that the models list by variable name. */
const LABELS = {
  tradeableShare: 'share of collected material that is free to trade',
  priceSpread: 'price difference between offers for the same material',
  ratePerTkm: 'charge in the variant rule, LC per tonne and km',
  flatPerKm: 'charge in the higher flat rule, LC per km and lot',
  lotTonnes: 'largest lot, tonnes',
  signal: 'LoopSignal in the rule with signals',
  matching: 'how buyers and offers are matched',
  coverage: 'total demand relative to total offers',
  weights: 'where material can be absorbed',
  detour: 'road distance relative to a straight line',
  localKm: 'km for a lot that stays in its own district',
  lvpFactor: 'value of lightweight packaging relative to plastics',
  priceLevel: 'price level relative to the published unit values',
  truck: 'truck type and emission factor',
  load_t: 'load of one truck, tonnes',
  one_document_per_truck: 'documents per truck',
  error_rate: 'mistakes per manual entry',
  omission_share: 'share of mistakes that leave an entry empty',
  copy_steps: 'times an early entry is copied by hand',
  carried_fields_are_not_retyped: 'times an entry carried in the record is typed',
  late_rate: 'share of deadlines missed',
  retention_error_rate: 'share of hand-calculated retention dates that are wrong',
  retention_date_by_rule_in_one_flow: 'flows that calculate the retention date by rule',
  producer_entries_always_needed: 'documents that need the producer entries',
  event_times: 'time between the steps of a shipment',
  working_days: 'calendar of working days',
  sample: 'shipments in the sample',
};
const NO_SOURCE = /placeholder|synthetic|^assumption|^declared|^unknown|not observed|no (open|verified) (source|figure)|no source/i;

const assumption = ({ name, value, range, unit, why }) => {
  const codeName = /^[a-z]+([A-Z_][A-Za-z_]*)?$/.test(name);
  if (codeName && !LABELS[name]) throw new Error(`no readable name for assumption ${name}`);
  return { name: codeName ? LABELS[name] : name, value, range, ...(unit ? { unit } : {}), why, no_source: NO_SOURCE.test(why) };
};

const scenarios = readdirSync(join(here, 'scenarios')).sort().map((id) => {
  const r = readJson(join(here, 'scenarios', id, 'result.json'));
  if (!CHARTS[id]) throw new Error(`no chart defined for ${id}`);
  return {
    id, title: r.title, question: r.question, status: r.status, finding: r.finding,
    chart: CHARTS[id](r), before_after: r.results.derived.before_after ?? [], assumptions: r.assumptions.map(assumption), limits: r.limits, regulation: r.regulation,
    sources: r.inputs.map(({ name, publisher, table, year, url, licence, attribution, retrieved }) => ({ name, publisher, table, year, url, licence, attribution, retrieved })),
  };
});
const text = stableJson({ generated_by: 'simulations/export-site.mjs', scenarios });

if (args.includes('--check')) {
  const same = existsSync(out) && readFileSync(out, 'utf8') === text;
  console.log(same ? 'scenarios.json is up to date' : 'scenarios.json DIFFERS: run node simulations/export-site.mjs');
  process.exit(same ? 0 : 1);
}
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, text);
console.log(`wrote ${out} (${scenarios.length} scenarios)`);
