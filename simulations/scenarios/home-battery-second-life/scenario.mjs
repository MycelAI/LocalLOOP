// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT
//
// Battery storage units leaving first use, 2027-2045, from yearly register counts, and how many of them were
// placed on the market before the battery passport date of 18 February 2027.
// Expected values from a declared Weibull service life; nothing is calibrated.

import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { readJson, round, sum } from '../../lib/core.mjs';
import { change, defines } from '../../lib/schema-fields.mjs';

const ID = 'home-battery-second-life';
const FIXTURE = `fixtures/${ID}/mastr-battery-cohorts.json`;
const ROOT = join(import.meta.dirname, '..', '..');

export const SNAPSHOT_YEAR = 2026;
export const FIRST_YEAR = 2027;
export const LAST_YEAR = 2045;
const YEARS = Array.from({ length: LAST_YEAR - FIRST_YEAR + 1 }, (_, i) => FIRST_YEAR + i);
export const PACE_YEARS = [2023, 2024, 2025]; // the last three full years in the register
const DAYS_2027_BEFORE_PASSPORT = 48; // 1 January to 17 February

export const BASE = {
  shape: 3,
  scale: 15,
  newInstallFactor: 1,
  marketLagDays: 90,
  smallUnitShare: 0,
  secondLifeShare: 0.3,
  kwhPerUnit: 8,
  kgPerKwh: 12,
};

/** Share of units still in first use at age a (years). */
export const survival = (a, { shape, scale }) => (a <= 0 ? 1 : Math.exp(-((a / scale) ** shape)));

const lastYear = (label) => Number(label.slice(-4)); // '2014' or '2008-2013'

/** Average units commissioned per year in the last three full years. */
export const recentPace = (unitsByYear) => sum(PACE_YEARS.map((y) => unitsByYear[y])) / PACE_YEARS.length;

/** Share of the units commissioned in `year` that were placed on the market before 18 February 2027. */
export function prePassportFraction(year, marketLagDays) {
  if (year < 2027) return 1;
  const cutoff = DAYS_2027_BEFORE_PASSPORT + marketLagDays;
  return Math.min(1, Math.max(0, (cutoff - 365 * (year - 2027)) / 365));
}

/**
 * Expected exits per year. Commissioning is taken at mid-year, so a unit of
 * year c has age t - c + 0.5 at the end of year t. Registered units are known
 * to be in operation at the end of 2026, so their exits are conditional on that.
 */
export function simulate(unitsByYear, p) {
  // The group 2008-2013 counts as 2013: nearly nine in ten of its units in Germany are from 2012 and 2013.
  const registered = Object.entries(unitsByYear).map(([year, units]) => [lastYear(year), units]);
  const newPerYear = recentPace(unitsByYear) * p.newInstallFactor;
  const rows = YEARS.map((year) => ({ year, registered: 0, newBeforeDate: 0, newAfterDate: 0 }));
  let stock = 0;
  let remainingRegistered = 0;
  let remainingNew = 0;
  for (const [c, units] of registered) {
    const alive = survival(SNAPSHOT_YEAR - c + 0.5, p);
    stock += units;
    for (const r of rows) r.registered += (units * (survival(r.year - 1 - c + 0.5, p) - survival(r.year - c + 0.5, p))) / alive;
    remainingRegistered += (units * survival(LAST_YEAR - c + 0.5, p)) / alive;
  }
  for (const c of YEARS) {
    const before = prePassportFraction(c, p.marketLagDays);
    for (const r of rows) {
      if (r.year < c) continue;
      const exits = newPerYear * (survival(r.year - 1 - c + 0.5, p) - survival(r.year - c + 0.5, p));
      r.newBeforeDate += exits * before;
      r.newAfterDate += exits * (1 - before);
    }
    remainingNew += newPerYear * survival(LAST_YEAR - c + 0.5, p);
  }
  for (const r of rows) {
    r.before = r.registered + r.newBeforeDate;
    r.total = r.before + r.newAfterDate;
  }
  return { rows, stock, newPerYear, installedNew: newPerYear * YEARS.length, remainingRegistered, remainingNew };
}

export function summarise(sim, p) {
  const total = sum(sim.rows.map((r) => r.total));
  const before = sum(sim.rows.map((r) => r.before));
  const registered = sum(sim.rows.map((r) => r.registered));
  const at = (y) => sim.rows.find((r) => r.year === y);
  const peak = sim.rows.reduce((a, b) => (b.registered > a.registered ? b : a));
  const majority = sim.rows.find((r) => r.newAfterDate > r.total / 2);
  return {
    registered_units_leaving_2027: round(at(2027).registered),
    registered_units_leaving_2030: round(at(2030).registered),
    registered_units_leaving_2035: round(at(2035).registered),
    registered_units_peak_year: peak.year,
    registered_units_leaving_in_peak_year: round(peak.registered),
    registered_units_leaving_2027_2045: round(registered),
    registered_units_still_in_first_use_end_2045: round(sim.remainingRegistered),
    all_units_leaving_2027_2045: round(total),
    placed_before_passport_date_2027_2045: round(before),
    share_placed_before_passport_date: round(before / total, 3),
    share_without_mandatory_passport_incl_small_units: round((before + (total - before) * p.smallUnitShare) / total, 3),
    first_year_with_majority_placed_after_date: majority ? majority.year : null,
  };
}

const tonnes = (units, p) => (units * p.kwhPerUnit * p.kgPerKwh) / 1000;

const yearly = (sim) =>
  sim.rows.map((r) => ({
    year: r.year,
    already_registered: round(r.registered, 1),
    installed_from_2027_placed_before_date: round(r.newBeforeDate, 1),
    placed_after_date: round(r.newAfterDate, 1),
    total: round(r.total, 1),
  }));

// What someone deciding on second life needs, and where a LOOP ProductDNA holds
// it. The battery block came with schema 0.3.0; before, these facts fitted only
// into free metadata, so two nodes could name them differently.
export const RECORD_FIELDS = [
  ['manufacturer and model', 'manufacturer, model'],
  ['serial number', 'serial_number'],
  ['date or year of manufacture', 'manufacture_year'],
  ['date of putting into service', 'battery.put_into_service_on'],
  ['rated capacity', 'battery.rated_capacity_kwh'],
  ['remaining capacity', 'battery.remaining_capacity_kwh'],
  ['state of health', 'battery.state_of_health_percent'],
  ['full equivalent cycles or energy throughput', 'battery.full_equivalent_cycles'],
  ['harmful events (deep discharge, heat, accident)', 'battery.harmful_events'],
  ['cell chemistry', 'battery.chemistry'],
  ['battery category (industrial, portable, ...)', 'battery.category'],
  ['battery status (original, re-used, repurposed, remanufactured, waste)', 'battery.status'],
  ['works or does not work', 'functional_status'],
  ['weight', 'dimensions.weight_kg'],
  ['hazard flag', 'passport.hazardous'],
  ['link to a test record', 'passport.verification_evidence_url'],
  ['dismantling instructions', 'passport.disassembly_instructions'],
  ['responsible economic operator', 'passport.economic_operator_id'],
  ['link to the record of the original battery', 'battery.predecessor_id'],
].map(([need, field]) => ({ need, product_dna_field: field }));

function assumptions() {
  const a = (name, value, why, low, high) => ({ name, value, why, range: [low, high] });
  return [
    a('Weibull shape', BASE.shape, 'Declared. Above 1 means failures and replacements rise with age. No verified service-life data for home storage was available, and it is not fitted to the register\'s decommissioned records.', 2, 5),
    a('Weibull scale (years)', BASE.scale, 'Declared. Age by which 63 percent of units have left first use; with shape 3 the mean is 13.4 years. Not calibrated.', 10, 20),
    a('New installations from 2027, relative to the yearly average of 2023-2025', BASE.newInstallFactor, 'Rule: the average of the last three full years in the register continues in each place. This is not a market forecast. 2026 was already higher by 23 December, and a higher pace lowers the share of units from before the passport date. 0 looks at today\'s units only.', 0, 2),
    a('Days between placing on the market and commissioning', BASE.marketLagDays, 'Declared. The law looks at placing on the market or putting into service, the register at commissioning. Warehouse stock therefore still arrives without a passport after the date.', 0, 365),
    a('Share of later units at or below 2 kWh', BASE.smallUnitShare, 'Unknown. Such units need no passport even after the date. 0 makes the share without a mandatory passport a lower bound.', 0, 0.3),
    a('Share of leaving units fit for a second life', BASE.secondLifeShare, 'Declared, for arithmetic only. No verified figure was found. It does not depend on LOOP.', 0, 0.6),
    a('Usable capacity per unit (kWh)', BASE.kwhPerUnit, 'Declared. The register keeps usable capacity in other files of the export, which were not read, so none is quoted.', 5, 12),
    a('System mass (kg per kWh)', BASE.kgPerKwh, 'Declared, including housing. No verified source; tonnage scales in proportion.', 8, 20),
  ];
}

const LEGAL_SCOPE = [
  { point: 'Which batteries need a passport', reading: 'Light means of transport batteries, industrial batteries above 2 kWh and electric vehicle batteries, if placed on the market or put into service from 18 February 2027.', basis: 'Regulation (EU) 2023/1542, Art. 77(1)', certainty: 'verified law item' },
  { point: 'Is home storage an industrial battery?', reading: 'Probably yes. Recital 15 says batteries for energy storage in private or domestic environments should be considered industrial batteries. Art. 3(1)(15) defines stationary battery storage systems as industrial batteries, wherever and by whomever they are used, and other batteries above 5 kg fall into the industrial category by default.', basis: 'Regulation (EU) 2023/1542, recital 15, Art. 3(1)(13) and (15)', certainty: 'read in a saved EUR-Lex copy, not separately verified; a recital is not binding on its own' },
  { point: 'Small units', reading: 'At or below 2 kWh there is no passport duty. How modular systems or small plug-in units are counted (per module or per system) was not settled in the texts read.', basis: 'Regulation (EU) 2023/1542, Art. 77(1)', certainty: 'uncertain' },
  { point: 'Units already installed', reading: 'All units in the register on 23 December 2026 were put into service before the date, so no passport is required for them in their first life.', basis: 'Art. 77(1) and the commissioning date', certainty: 'follows from the dates' },
  { point: 'Second life of an older unit', reading: 'After preparation for re-use, preparation for repurposing, repurposing or remanufacturing, a battery shall have a new passport linked to the original one. The article does not list plain re-use of a battery that never became waste, and does not say what applies if the original battery never had a passport.', basis: 'Regulation (EU) 2023/1542, Art. 77(7)', certainty: 'uncertain; needs legal advice' },
  { point: 'Used battery or waste?', reading: 'Whoever ships used batteries as used goods, not waste, must be able to show a contract stating that they are fully functional and meant for direct re-use, a test record for every battery including state of health, a declaration that nothing in the load is waste, and suitable packaging. There are exceptions for some returns to the producer and repairs. How far this reaches shipments inside Germany was not checked.', basis: 'Regulation (EU) 2023/1542, Art. 72(2) and Annex XIV', certainty: 'read in a saved EUR-Lex copy, not separately verified' },
  { point: 'Health data in the device', reading: 'Since 18 August 2024 the battery management system of stationary storage must hold data on state of health, and the buyer, or someone acting for the buyer, has read access. Whether older devices hold such data is not known from the register.', basis: 'Regulation (EU) 2023/1542, Art. 14 and Annex VII', certainty: 'read in a saved EUR-Lex copy, not separately verified' },
];

const REG = 'https://eur-lex.europa.eu/eli/reg/2023/1542/oj/eng';
const REGULATION = [
  { instrument: 'Regulation (EU) 2023/1542 (Batteries Regulation), Art. 77', status_today: 'In force. Passport duty starts on 18 February 2027. The implementing act on access rights was due by 18 August 2026 and was not found on 23 December 2026; the Commission indicates Q1 2027.', relevance: 'Sets which batteries need a passport and from when. A LOOP record is not a battery passport.', source_url: REG },
  { instrument: 'Regulation (EU) 2023/1542, Art. 77(2), (7), (8) and Annex XIII', status_today: 'In force; applies with the passport.', relevance: 'Data on an individual battery is only for persons with a legitimate interest. After preparation for re-use, preparation for repurposing, repurposing or remanufacturing, a battery gets a new passport linked to the original. When a battery becomes waste, responsibility passes to the producer, its organisation or the waste operator.', source_url: 'https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:32023R1542' },
  { instrument: 'Regulation (EU) 2023/1542, Art. 72, 73 and Annex XIV', status_today: 'In force.', relevance: 'Used batteries shipped as non-waste need evidence of testing, function and contract. A waste battery prepared for re-use or repurposing stops being waste only with evidence of a state-of-health test and a contract or invoice. A LOOP record can point to such evidence but does not replace it.', source_url: 'https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:32023R1542' },
  { instrument: 'Delegated Decision (EU) 2025/934 (List of Waste, batteries) with corrigendum OJ L, 2025/90657', status_today: 'Applies since 9 December 2026 (the original text said 9 November 2026 and was corrected).', relevance: 'Waste lithium-based batteries are 16 06 07*, municipal ones 20 01 43*; both are hazardous. 16 06 05, 20 01 33* and 20 01 34 no longer exist.', source_url: 'https://eur-lex.europa.eu/eli/dec_del/2025/934/corrigendum/2025-08-19/oj/eng' },
  { instrument: 'German amendment of the Abfallverzeichnis-Verordnung (BR-Drs. 766/26)', status_today: 'Sent to the Bundesrat on 17 December 2026; not yet approved or promulgated.', relevance: 'The codes above are EU law that applies, while the German list still shows the old text.', source_url: 'https://dserver.bundestag.de/brd/2026/0766-26.pdf' },
  { instrument: 'Batterierecht-Durchführungsgesetz (BattDG, BGBl. 2025 I Nr. 233)', status_today: 'In force since 7 October 2025, amended on 25 November 2025.', relevance: 'End users must hand in waste batteries separately. Under the EU Regulation, whoever first makes available a battery resulting from preparation for re-use, repurposing or remanufacturing counts as its producer, so a second-life offer should say who that operator is.', source_url: 'https://www.gesetze-im-internet.de/battdg/BJNR0E90B0025.html' },
  { instrument: 'Nachweisverordnung (NachwV)', status_today: 'In force, last amended on 28 April 2022.', relevance: 'Commercial holders and carriers of hazardous waste keep official records; households are exempt and take-back flows are exempt until take-back is completed. LOOP can hold a reference number but is not such a record system.', source_url: 'https://www.gesetze-im-internet.de/nachwv_2007/__17.html' },
];

const uid = (label) => createHash('sha256').update(`${ID}/${label}`).digest('hex').slice(0, 8).toUpperCase();

function payloads(wasteUnits, p) {
  const head = (type) => ({ '@context': 'https://loop.urbnia.com/projects/loop-protocol/contexts/loop-v0.3.0.jsonld', '@type': type, schema_version: '0.3.0' });
  const from = 'DEMO Munich';
  const reuseTo = 'DEMO Berlin';
  const label = 'modelled scenario, lab demo only';
  const product = `PRD-DE-MUC-2027-BATTERY-${uid('product')}`;
  const material = `MAT-DE-MUC-2027-BATTERY-${uid('material')}`;
  const offer = `OFR-PRD-${uid('product-offer')}`;
  const match = `MCH-PRD-${uid('product-match')}`;
  const kg = { value: round(tonnes(wasteUnits, p) * 1000), unit: 'kg' };
  const one = { value: 1, unit: 'piece' };
  return [
    {
      ...head('ProductDNA'), id: product, product_category: 'building-electrical',
      name: `Home battery storage unit, ${p.kwhPerUnit} kWh, offered for second life`, condition: 'good', quantity: one,
      origin_city: from, current_city: from, available_from: '2027-06-01T08:00:00Z',
      functional_status: 'fully-functional', lifecycle_stage: 'end-of-first-use',
      dimensions: { weight_kg: p.kwhPerUnit * p.kgPerKwh },
      reuse_potential: 'Illustrative record. Assumed to be a used product, not waste, because it was tested as fully functional before shipping and is passed on by contract for direct re-use. No test took place; the values are invented.',
      passport: { passport_status: 'not_applicable', access_scope: 'role-based', visible_to: 'operator', hazardous: true, verified_ratio: 0 },
      waste_status: 'non-waste',
      battery: {
        category: 'industrial', status: 'original', chemistry: 'lithium-based', put_into_service_on: '2023-05-02', rated_capacity_kwh: p.kwhPerUnit,
        remaining_capacity_kwh: round(p.kwhPerUnit * 0.8, 1), state_of_health_percent: 80, full_equivalent_cycles: 900, harmful_events: [],
      },
      metadata: {
        label, battery_values: 'illustrative, not measured',
        note: 'Voluntary record. It is not a battery passport under Regulation (EU) 2023/1542. Whether the second-life operator has to create a passport for a battery that never had one is an open legal question.',
      },
    },
    {
      ...head('Offer'), id: offer, product_id: product, from_city: from, to_city: reuseTo, quantity: one, status: 'reserved',
      available_until: '2027-07-01T08:00:00Z', terms: 'For operators that take responsibility for second-life batteries. Contract, test record and dangerous-goods papers are kept outside LOOP.',
      metadata: { label },
    },
    { ...head('Match'), id: match, product_id: product, offer_id: offer, from_city: from, to_city: reuseTo, status: 'accepted', matched_at: '2027-06-08T10:00:00Z', metadata: { label } },
    {
      ...head('Transfer'), id: `TRF-PRD-${uid('product-transfer')}`, product_id: product, match_id: match, status: 'completed',
      handoff_at: '2027-06-15T08:00:00Z', received_at: '2027-06-15T17:00:00Z', route: { from_city: from, to_city: reuseTo, mode: 'road' },
      metadata: { label, note: 'The receiving operator checks the battery again and decides: second life or recycling.' },
    },
    {
      ...head('MaterialDNA'), id: material, category: 'ewaste-batteries', quantity: kg, origin_city: from, current_city: from, available_from: '2027-06-30T08:00:00Z',
      classification: { ewc_code: '16 06 07', battery_category: 'industrial' },
      passport: { passport_status: 'not_applicable', hazardous: true, verified_ratio: 0 },
      metadata: {
        label, source: 'installer-take-back', units: wasteUnits,
        notes: `Lithium chemistry is assumed. Waste lithium-based batteries, List of Waste entry 16 06 07* (hazardous), valid from 9 December 2026. Assumed route: replaced units taken back by installers. If separately collected as municipal waste, 20 01 43* applies instead. The holder decides the code. Mass is modelled: units x ${p.kwhPerUnit} kWh x ${p.kgPerKwh} kg/kWh.`,
      },
    },
    {
      ...head('Offer'), id: `OFR-MAT-${uid('material-offer')}`, material_id: material, from_city: from, to_city: 'any', quantity: kg, status: 'open',
      available_until: '2027-07-31T08:00:00Z', terms: 'Hazardous waste: only for authorised battery treatment operators. Official waste records are kept outside LOOP.',
      metadata: { label },
    },
  ];
}

const addYears = (a, b) => Object.fromEntries(Object.keys(a).map((k) => [k, a[k] + b[k]]));

export async function run() {
  const fx = readJson(join(ROOT, FIXTURE));
  const { places, source } = fx;
  const own = Object.fromEntries(Object.entries(places).map(([k, v]) => [k, v.units_by_commissioning_year]));
  const mb = addYears(own.munich, own.berlin);
  const byPlace = { munich: own.munich, berlin: own.berlin, munich_and_berlin: mb, hamburg: own.hamburg, cologne: own.cologne, leipzig: own.leipzig, germany: own.germany };
  const perPlace = (f) => Object.fromEntries(Object.entries(byPlace).map(([k, v]) => [k, f(v)]));
  const total = (u) => sum(Object.values(u));
  const since2021 = (u) => sum(Object.entries(u).filter(([y]) => lastYear(y) >= 2021).map(([, v]) => v)) / total(u);

  const base = simulate(mb, BASE);
  const s0 = summarise(base, BASE);

  // One assumption at a time, Munich and Berlin together.
  const sweep = (name, key, values) =>
    values.map((value) => {
      const p = { ...BASE, [key]: value };
      const s = summarise(simulate(mb, p), p);
      return {
        assumption: name, value, is_base: value === BASE[key], place: 'munich_and_berlin',
        registered_units_leaving_2027: s.registered_units_leaving_2027,
        registered_units_leaving_2030: s.registered_units_leaving_2030,
        registered_units_peak_year: s.registered_units_peak_year,
        registered_units_leaving_2027_2045: s.registered_units_leaving_2027_2045,
        all_units_leaving_2027_2045: s.all_units_leaving_2027_2045,
        share_placed_before_passport_date: s.share_placed_before_passport_date,
        share_without_mandatory_passport_incl_small_units: s.share_without_mandatory_passport_incl_small_units,
        first_year_with_majority_placed_after_date: s.first_year_with_majority_placed_after_date,
      };
    });
  const sensitivity = [
    ...sweep('Weibull scale (years)', 'scale', [10, 12.5, 15, 17.5, 20]),
    ...sweep('Weibull shape', 'shape', [2, 3, 5]),
    ...sweep('New installations from 2027, relative to the yearly average of 2023-2025', 'newInstallFactor', [0, 0.5, 1, 1.25, 1.5, 2]),
    ...sweep('Days between placing on the market and commissioning', 'marketLagDays', [0, 90, 365]),
    ...sweep('Share of later units at or below 2 kWh', 'smallUnitShare', [0, 0.1, 0.3]),
  ];

  // All combinations, leaving out factor 0, where the share is 100 percent by construction.
  const combos = [];
  for (const scale of [10, 15, 20]) for (const shape of [2, 3, 5]) for (const newInstallFactor of [0.5, 1, 2]) for (const marketLagDays of [0, 90, 365]) {
    const p = { ...BASE, scale, shape, newInstallFactor, marketLagDays };
    const sim = simulate(mb, p);
    combos.push({ ...summarise(sim, p), exactShare: sum(sim.rows.map((r) => r.before)) / sum(sim.rows.map((r) => r.total)) });
  }
  const span = (k) => [Math.min(...combos.map((c) => c[k])), Math.max(...combos.map((c) => c[k]))];
  const exact = combos.map((c) => c.exactShare);
  const envelope = {
    combinations: combos.length,
    share_placed_before_passport_date: span('share_placed_before_passport_date'),
    registered_units_peak_year: span('registered_units_peak_year'),
    registered_units_leaving_2030: span('registered_units_leaving_2030'),
    all_units_leaving_2027_2045: span('all_units_leaving_2027_2045'),
  };

  const germany2027 = simulate(own.germany, BASE).rows[0].registered;
  const decommissioned = fx.context_not_used_in_model.units_permanently_decommissioned_germany;
  const mass = (units) => ({ low: round(tonnes(units, { kwhPerUnit: 5, kgPerKwh: 8 })), base: round(tonnes(units, BASE)), high: round(tonnes(units, { kwhPerUnit: 12, kgPerKwh: 20 })) });
  const leaving = sum(base.rows.map((r) => r.total));
  const munich2027 = simulate(own.munich, BASE).rows[0].total;
  const wasteLot = Math.max(1, round((munich2027 / 12) * (1 - BASE.secondLifeShare)));
  const namedIn = (version) => RECORD_FIELDS.filter((f) => defines(version, 'ProductDNA', ...f.product_dna_field.split(', '))).length;
  const [named, namedNow] = [namedIn('0.2.0'), namedIn('0.3.0')];
  const pct = (x) => Math.round(x * 100);
  const at2026 = { ...BASE, newInstallFactor: mb[2026] / recentPace(mb) }; // 2026 counted to 23 December
  const at2026Pace = summarise(simulate(mb, at2026), at2026).share_placed_before_passport_date;
  const n = (x) => x.toLocaleString('en-US');
  const tens = (s) => n(Math.round(s.registered_units_leaving_2027 / 10) * 10);
  const byScale = (v) => sensitivity.find((r) => r.assumption === 'Weibull scale (years)' && r.value === v);

  return {
    id: ID,
    title: 'Battery storage units leaving first use, and the years without a passport',
    question: 'How many registered battery storage units leave first use per year to 2045, how many of them were placed on the market before the battery passport date of 18 February 2027, and what could a voluntary LOOP record add?',
    status: 'modelled scenario, lab demo only',
    finding:
      `Munich and Berlin have ${n(total(mb))} battery storage units in operation with a usable commissioning year, and ${pct(since2021(mb))} percent of them date from 2021 or later, so few should leave first use soon: about ${tens(s0)} in 2027 under our assumed service life, and between ${tens(byScale(20))} and ${tens(byScale(10))} if units last a third longer or a third less. ` +
      `Most exits come later, and their timing is uncertain: exits of today's units peak around ${s0.registered_units_peak_year} in the model, but around ${byScale(10).registered_units_peak_year} or ${byScale(20).registered_units_peak_year} with the shorter or longer life. ` +
      `None of today's units had to carry a battery passport; if new installations continue at the average of 2023 to 2025, units from before the passport date make up ${pct(s0.share_placed_before_passport_date)} percent of everything leaving first use up to 2045, or ${pct(at2026Pace)} percent at the higher pace of 2026 (${pct(Math.min(...exact))} to ${pct(Math.max(...exact))} percent in the combinations we tested). ` +
      `A voluntary LOOP record could hold type, age and a link to test results, but it does not test a battery, extend its life or find a buyer, and of the ${RECORD_FIELDS.length} facts we listed for a second-life decision, schema 0.2.0 named ${named} and schema 0.3.0 names ${namedNow === RECORD_FIELDS.length ? 'all' : namedNow}.`,
    inputs: [{ ...source, export_file: { file: fx.export.file, date: fx.export.date, download: fx.export.download, bytes: fx.export.bytes, members_read: fx.export.members.length, note: 'Size, CRC-32 and sha256 of every member read are in the fixture.' }, fixture: FIXTURE }],
    assumptions: assumptions(),
    results: {
      published: {
        units_in_operation: Object.fromEntries(Object.entries(places).map(([k, v]) => [k, v.units_in_operation])),
        units_by_commissioning_year: own,
        units_outside_2008_2026: Object.fromEntries(Object.entries(places).map(([k, v]) => [k, v.units_outside_2008_2026])),
        units_permanently_decommissioned_germany_not_used: decommissioned,
      },
      derived: {
        units_used_in_model: perPlace(total),
        share_commissioned_2021_or_later: perPlace((u) => round(since2021(u), 4)),
        average_units_commissioned_per_year_2023_2025: perPlace((u) => round(recentPace(u), 1)),
        units_2026_to_23_december_relative_to_that_average: perPlace((u) => round(u[2026] / recentPace(u), 3)),
        registered_units_put_into_service_before_passport_date_percent: 100,
        product_dna_fields: RECORD_FIELDS,
        before_after: [change('Facts for a second-life decision with a named field', 'facts', RECORD_FIELDS.length, named, namedNow)],
      },
      modelled: {
        base_case: perPlace((u) => summarise(simulate(u, BASE), BASE)),
        yearly_munich: yearly(simulate(own.munich, BASE)),
        yearly_berlin: yearly(simulate(own.berlin, BASE)),
        yearly_munich_and_berlin: yearly(base),
        yearly_registered_units_by_scale: [10, 15, 20].map((scale) => ({ scale_years: scale, units: simulate(mb, { ...BASE, scale }).rows.map((r) => ({ year: r.year, leaving: round(r.registered, 1) })) })),
        all_combinations: envelope,
        tonnes_leaving_munich_and_berlin: { note: 'base = 8 kWh x 12 kg/kWh per unit; low = 5 x 8; high = 12 x 20 (both factors at their extremes)', year_2030: mass(base.rows.find((r) => r.year === 2030).total), year_2045: mass(base.rows.at(-1).total), years_2027_2045: mass(leaving) },
        assumed_split_2027_2045_munich_and_berlin: {
          by_assumed_second_life_share: [0, BASE.secondLifeShare, 0.6].map((share) => ({ share, second_life_candidates_units: round(leaving * share), to_recycling_units: round(leaving) - round(leaving * share) })),
          note: 'Follows directly from the assumed share. Not an effect of LOOP.',
        },
        demo_waste_lot_munich: { units: wasteLot, basis: 'one twelfth of modelled 2027 exits, minus the assumed second-life share, at least 1' },
      },
      legal_scope: LEGAL_SCOPE,
    },
    sensitivity,
    limits: [
      'Service life is assumed. No measured lifetimes were available, and the register\'s decommissioned records were deliberately not used, because they include replacements and corrections.',
      `The assumed early losses may be too high. For Germany the model expects about ${n(Math.round(germany2027 / 1000) * 1000)} units to leave in 2027 alone, while the register lists only ${n(decommissioned)} as permanently decommissioned in total so far. Either units last longer at first than assumed, or many removals are never reported; the data cannot tell.`,
      'The register counts all battery storage units, including commercial and large ones. How many are home batteries was not counted.',
      'Units with no commissioning year or a year outside 2008-2026 are left out of the model; the results list them per place.',
      `The most recent weeks may be incomplete, because units can be registered after they start operating. Even so, ${n(mb[2026])} units in Munich and Berlin already carry the year 2026, against ${n(Math.round(recentPace(mb)))} per year on average in 2023 to 2025. The assumed pace is therefore rather low, and the share from before the passport date rather high.`,
      'That today\'s units have no mandatory passport follows from the calendar; it is not a model result. The share up to 2045 depends mainly on how many new units are assumed, and it falls if sales keep growing.',
      'The passport date is the one in force on 23 December 2026. A further amendment (COM(2025) 981) is still in procedure and its latest text was not read.',
      `The range in the finding covers ${envelope.combinations} combinations of service life, new sales and market delay. It leaves out the case of no new sales at all, where the share is 100 percent by construction.`,
      'The register counts by commissioning year here. The model treats every unit as commissioned at mid-year, and the few units from 2008 to 2013, kept as one group, as commissioned in 2013.',
      'The register gives the commissioning date, not the date of placing on the market, and says nothing here about chemistry, health or weight.',
      'Tonnage rests on two assumed factors and is not a supply figure. Units leaving first use are not automatically available, safe, tested or for sale.',
      'The scenario does not show any effect of LOOP on reuse. The second-life share is an input, and it stays the same with or without a record.',
      'A voluntary record is not a battery passport and does not replace testing, dangerous-goods rules or official waste records. Whether an older unit needs a new passport in its second life is legally open here.',
      'Expected values only: no replacement behaviour, repairs, recalls, removals before failure or moves between cities are modelled.',
    ],
    regulation: REGULATION,
    payloads: payloads(wasteLot, BASE),
  };
}
