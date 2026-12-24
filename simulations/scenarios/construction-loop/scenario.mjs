// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT
//
// construction-loop: what a pre-demolition inventory shared as LOOP ProductDNA
// offers would make visible, and how far the answer depends on assumptions.
// Reads only fixtures/construction-loop/*.json. No clock, no network.

import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { readJson, round, sum } from '../../lib/core.mjs';
import { categories, change } from '../../lib/schema-fields.mjs';
import { drawYear, gapDays, matchYear, orderLead, pairProbability } from './model.mjs';

const ID = 'construction-loop';
const ROOT = join(import.meta.dirname, '..', '..');
const FIXTURES = {
  removals: ['Building removals by Land', 'removals-2025.json'],
  permits: ['Building permits, new residential buildings', 'permits-2025.json'],
  completions: ['Building completions, new residential buildings', 'completions-2023.json'],
  ewc: ['Rubble-processing plants by waste code', 'mineral-processing-ewc-2024.json'],
  laender: ['Rubble-processing plants by Land', 'mineral-processing-laender-2024.json'],
};
const CITIES = ['Berlin', 'Hamburg'];
export const LEAD_DAYS = [14, 21, 91, 182, 365];
const SEEDS = Array.from({ length: 40 }, (_, i) => i + 1);

// Declared placeholders. No open source for kg/m2 or recoverable shares was found in the data research.
export const CLASSES = [
  { key: 'building-structural', kg_per_m2: 60, share: 0.05, kg_range: [20, 150], share_range: [0.01, 0.15], example: 'steel beams, timber beams, facade panels' },
  { key: 'building-fixture', kg_per_m2: 25, share: 0.2, kg_range: [10, 50], share_range: [0.05, 0.4], example: 'doors, windows, raised floors, sanitary ware' },
  { key: 'building-hvac', kg_per_m2: 8, share: 0.1, kg_range: [3, 20], share_range: [0.02, 0.25], example: 'radiators, air handling units, ducts' },
  { key: 'building-electrical', kg_per_m2: 4, share: 0.15, kg_range: [1, 10], share_range: [0.05, 0.3], example: 'luminaires, cable trays, distribution boards' },
];
export const BASE = { order_lead_min_days: 30, order_lead_max_days: 270, storage_days: 30, willing_share: 0.1, fit_share: 0.2 };

const LABELS_EN = {
  '010413': 'waste from stone cutting', 100101: 'bottom ash, slag and boiler dust', 100903: 'furnace slag (iron and steel casting)',
  100908: 'used casting moulds and sands', 101006: 'unused casting moulds and sands', 101314: 'waste concrete and concrete sludge',
  161106: 'refractories, non-metallurgical', 170101: 'concrete', 170102: 'bricks', 170103: 'tiles and ceramics',
  170106: 'concrete, brick, tile mixtures (hazardous)', 170107: 'mixtures of concrete, bricks, tiles', 170201: 'wood', 170202: 'glass',
  170204: 'glass, plastic, wood (hazardous)', 170301: 'coal-tar bituminous mixtures (hazardous)', 170302: 'bituminous mixtures (asphalt)',
  170303: 'coal tar products (hazardous)', 170405: 'iron and steel', 170503: 'soil and stones (hazardous)', 170504: 'soil and stones',
  170506: 'dredging spoil', 170507: 'track ballast (hazardous)', 170508: 'track ballast', 170603: 'other insulation (hazardous)',
  170605: 'asbestos construction materials (hazardous)', 170802: 'gypsum-based construction materials', 170904: 'mixed construction and demolition waste',
  190112: 'incineration bottom ash and slag', 191202: 'ferrous metal from sorting', 19120500: 'glass from sorting', 19120900: 'minerals (sand, stones) from sorting',
  191212: 'other sorting residues', 200201: 'biodegradable garden and park waste', 200202: 'soil and stones (municipal)', 200303: 'street sweepings', 200306: 'sewer cleaning waste',
};
// The only waste codes in the plants' input that a category of schema 0.2.0 can describe.
const EXISTING_CATEGORY = { 170201: 'organic-wood', 170202: 'glass-mixed', 170405: 'metal-steel', 191202: 'metal-steel', 19120500: 'glass-mixed', 200201: 'organic-garden' };
// Described by the mineral categories that came with schema 0.3.0. Hazardous and minor codes stay without one.
const ADDED = {
  170101: 'mineral-concrete', 101314: 'mineral-concrete', 170102: 'mineral-masonry', 170103: 'mineral-masonry', 170107: 'mineral-mixed',
  170302: 'mineral-asphalt', 170504: 'mineral-soil', 200202: 'mineral-soil', 170508: 'mineral-ballast',
};
const PRODUCT_CODES = { 19120901: 'road_building', 19120902: 'other_earthworks', 19120903: 'concrete_mixing', 19120904: 'asphalt_mixing', 19120905: 'other_uses' };

const mean = (xs) => sum(xs) / xs.length;
const quantile = (xs, q) => [...xs].sort((a, b) => a - b)[Math.round(q * (xs.length - 1))];
/** kg per m2 of floor area that could come out reusable = component mass x recoverable share. */
export const reusableKgPerM2 = (classes) => sum(classes.map((c) => c.kg_per_m2 * c.share));
const withClasses = (f) => CLASSES.map((c) => ({ ...c, ...f(c) }));

/** Adds the four owner groups of one Land and building type; suppressed cells make the result a lower bound. */
export function addRemovals(rows) {
  const cells = rows.flatMap((r) => [r.usable_1000m2, r.living_1000m2]);
  return {
    buildings_at_least: sum(rows.map((r) => r.buildings ?? 0)),
    floor_area_1000m2_at_least: sum(cells.map((c) => c ?? 0)),
    suppressed_cells: rows.filter((r) => r.buildings === null).length + cells.filter((c) => c === null).length,
    rounding_1000m2: 0.5 * cells.filter((c) => c !== null).length,
  };
}

function categoryGap(ewc) {
  const [old, current] = [categories('0.2.0'), categories('0.3.0')];
  const inSchema = (set, name) => (name && set.has(name) ? name : null);
  const pretty = (code) => code.slice(0, 6).replace(/(..)(..)(..)/, '$1 $2 $3');
  const codes = ewc.codes
    .filter((c) => c.input_kt > 0)
    .map((c) => ({
      ewc_code: pretty(c.code), national_code: c.code, label: LABELS_EN[c.code], hazardous: c.hazardous, input_kt: c.input_kt,
      category_0_2_0: inSchema(old, EXISTING_CATEGORY[c.code]), category_0_3_0: inSchema(current, EXISTING_CATEGORY[c.code] ?? ADDED[c.code]),
    }))
    .sort((a, b) => b.input_kt - a.input_kt || a.national_code.localeCompare(b.national_code));
  const kt = (f) => round(sum(codes.filter(f).map((c) => c.input_kt)), 1);
  const chapters = round(sum(ewc.chapters.map((c) => c.input_kt)), 1);
  const listed = kt(() => true);
  const described = kt((c) => c.category_0_2_0);
  const describedNow = kt((c) => c.category_0_3_0);
  const added = {};
  for (const c of codes) if (c.category_0_3_0 && !c.category_0_2_0) added[c.category_0_3_0] = round((added[c.category_0_3_0] ?? 0) + c.input_kt, 1);
  return {
    codes,
    chapter_total_kt: chapters,
    listed_codes_kt: listed,
    not_attributable_to_a_listed_code_kt: round(chapters - listed, 1),
    with_category_0_2_0_kt: described,
    without_category_0_2_0_kt: round(listed - described, 1),
    with_category_0_3_0_kt: describedNow,
    without_category_0_3_0_kt: round(listed - describedNow, 1),
    share_with_category_0_3_0: round(describedNow / listed, 4),
    hazardous_without_category_kt: kt((c) => c.hazardous && !c.category_0_3_0),
    added_categories_kt: added,
  };
}

const MS_PER_DAY = 86_400_000;
const EPOCH = Date.UTC(2027, 0, 1); // day 0 of the synthetic year
const isoDay = (day, hour = 8) => new Date(EPOCH + day * MS_PER_DAY + hour * 3_600_000).toISOString().replace('.000Z', 'Z');
const hash6 = (text) => createHash('sha256').update(`${ID}|${text}`).digest('hex').slice(0, 6).toUpperCase();

/** Real v0.3.0 documents for one matched and one unmatched lot, and one lot of crushed concrete, of synthetic year `year`. */
function buildPayloads(year, leadDays) {
  const head = (type) => ({ '@context': 'https://loop.urbnia.com/projects/loop-protocol/contexts/loop-v0.3.0.jsonld', '@type': type, schema_version: '0.3.0' });
  const note = { synthetic: true, scenario: ID, label: 'modelled scenario, lab demo only' };
  const node = (city) => `DEMO ${city}`;
  const pooled = matchYear(year, CLASSES, leadDays, BASE, 'pooled');
  const k = CLASSES.findIndex((c) => c.key === 'building-fixture');
  const crossCity = ({ lot, buyer }) => year.demolitions[lot].city !== year.buyers[buyer].city;
  // Show the largest lot that moves between the two demo nodes (or the largest one at all).
  const candidates = pooled[k].pairs.some(crossCity) ? pooled[k].pairs.filter(crossCity) : pooled[k].pairs;
  const pair = candidates.reduce((best, x) => (year.demolitions[x.lot].area_m2 > year.demolitions[best.lot].area_m2 ? x : best));
  const matchedLots = new Set(pooled[0].pairs.map((x) => x.lot));
  const open = year.demolitions.find((d) => d.city === 'Hamburg' && d.building === 'non-residential' && !matchedLots.has(d.index));

  const documents = (d, cls, name, word, offerStatus, toCity) => {
    const key = `${d.city}|${d.index}|${cls.key}`;
    const shown = d.day - leadDays;
    const code = { Berlin: 'BER', Hamburg: 'HAM' }[d.city];
    const quantity = { value: Math.floor(d.area_m2 * cls.kg_per_m2 * cls.share), unit: 'kg' };
    const product = {
      ...head('ProductDNA'), id: `PRD-DE-${code}-${isoDay(shown).slice(0, 4)}-${word}-${hash6(key)}`, product_category: cls.key, name, condition: 'fair', quantity,
      origin_city: node(d.city), current_city: node(d.city), available_from: isoDay(d.day), expires: isoDay(d.day + BASE.storage_days),
      functional_status: 'untested', lifecycle_stage: 'in-use',
      reuse_potential: 'Synthetic inventory entry. Mass = floor area x assumed kg/m2 x assumed recoverable share; no real building is described.',
      metadata: { ...note, inventory_published_at: isoDay(shown), floor_area_m2: Math.round(d.area_m2) },
    };
    const offer = {
      ...head('Offer'), id: `OFR-${hash6(`offer|${key}`)}-${code}`, product_id: product.id, from_city: node(d.city), to_city: toCity, quantity,
      status: offerStatus, available_until: isoDay(d.day + BASE.storage_days), terms: 'Whole lot, collection after dismantling. Demo data.', metadata: note,
    };
    return [product, offer];
  };

  const d = year.demolitions[pair.lot];
  const b = year.buyers[pair.buyer];
  const install = d.day + gapDays(d, b);
  const [product, offer] = documents(d, CLASSES[k], 'Interior doors, windows and sanitary ware (demo lot)', 'FIXTURE', 'reserved', node(b.city));
  const route = { from_city: node(d.city), to_city: node(b.city) };
  const match = {
    ...head('Match'), id: `MCH-${hash6(`match|${offer.id}|${b.index}`)}-DEMO`, offer_id: offer.id, product_id: product.id, ...route,
    status: 'accepted', matched_at: isoDay(install - orderLead(b, BASE), 12), metadata: note,
  };
  const transfer = {
    ...head('Transfer'), id: `TRF-${hash6(`transfer|${match.id}`)}-DEMO`, match_id: match.id, product_id: product.id, status: 'scheduled',
    handoff_at: isoDay(install), route: { ...route, mode: 'road' }, metadata: note,
  };
  const concrete = {
    ...head('MaterialDNA'), id: `MAT-DE-BER-${isoDay(d.day).slice(0, 4)}-MINERAL-${hash6(`concrete|${d.index}`)}`, category: 'mineral-concrete',
    quantity: { value: 250, unit: 't' }, origin_city: node('Berlin'), current_city: node('Berlin'), available_from: isoDay(d.day),
    classification: { ewc_code: '17 01 01' }, waste_status: 'waste', metadata: { ...note, notes: 'Invented lot. Mineral waste could not be named before schema 0.3.0.' },
  };
  return [product, offer, match, transfer, concrete, ...documents(open, CLASSES[0], 'Steel and timber beams (demo lot)', 'BEAM', 'open', 'any')];
}

export async function run() {
  const data = Object.fromEntries(Object.entries(FIXTURES).map(([k, [, file]]) => [k, readJson(join(ROOT, 'fixtures', ID, file))]));
  const inputs = Object.entries(FIXTURES).map(([k, [name, file]]) => {
    const { publisher, table, year, url, licence, attribution, retrieved, source_sha256, changes } = data[k].source;
    return { name, publisher, table, year, url, licence, attribution, retrieved, source_sha256, changes, fixture: `fixtures/${ID}/${file}` };
  });
  const landRow = (set, land) => data[set].rows.find((r) => r.land === land);
  const laender = data.permits.rows.filter((r) => r.land !== 'Deutschland').map((r) => r.land);

  // ---- Derived: supply area, scale against permits, audit threshold ----
  const removalOf = (land, building) => addRemovals(data.removals.rows.filter((r) => (!land || r.land === land) && (!building || r.building === building)));
  const removals = [...laender, null].map((land) => {
    const all = removalOf(land);
    const permits = landRow('permits', land ?? 'Deutschland');
    return {
      land: land ?? 'Sum of 16 Länder', ...all,
      residential: removalOf(land, 'residential'), non_residential: removalOf(land, 'non-residential'),
      permitted_living_1000m2: permits.living_1000m2,
      removed_to_permitted_area: round(all.floor_area_1000m2_at_least / permits.living_1000m2, 3),
    };
  });
  const removalRow = (land) => removals.find((r) => r.land === land);
  const auditThreshold = ['Berlin', 'Hamburg', 'Sum of 16 Länder'].flatMap((land) =>
    ['residential', 'non_residential'].map((building) => {
      const r = removalRow(land)[building];
      // n buildings of >= 1000 m2 need n x 1000 m2, so the area caps their number.
      const cap = Math.min(r.buildings_at_least, Math.floor(r.floor_area_1000m2_at_least + r.rounding_1000m2));
      return {
        land, building, buildings_at_least: r.buildings_at_least, mean_floor_area_m2: Math.round((1000 * r.floor_area_1000m2_at_least) / r.buildings_at_least),
        max_buildings_of_1000m2_or_more: cap, max_share_of_buildings: round(cap / r.buildings_at_least, 3),
      };
    }),
  );
  const gap = categoryGap(data.ewc);
  const products = Object.fromEntries(Object.entries(PRODUCT_CODES).map(([code, use]) => [use, data.ewc.codes.find((c) => c.code === code).output_kt]));

  // ---- Modelled: reusable component mass ----
  const LOW = withClasses((c) => ({ kg_per_m2: c.kg_range[0], share: c.share_range[0] }));
  const HIGH = withClasses((c) => ({ kg_per_m2: c.kg_range[1], share: c.share_range[1] }));
  const massT = (land, classes) => removalRow(land).floor_area_1000m2_at_least * reusableKgPerM2(classes); // 1000 m2 x kg/m2 = t
  const componentMass = removals.map((r) => ({
    land: r.land, floor_area_1000m2: r.floor_area_1000m2_at_least, low_t: Math.round(massT(r.land, LOW)), base_t: Math.round(massT(r.land, CLASSES)), high_t: Math.round(massT(r.land, HIGH)),
    by_category_t: Object.fromEntries(CLASSES.map((c) => [c.key, Math.round(r.floor_area_1000m2_at_least * c.kg_per_m2 * c.share)])),
  }));
  const coverage = CITIES.map((city) => ({
    city,
    // Same kg/m2 in the old and the new building, so the intensity cancels out.
    max_share_of_new_housing_need: Object.fromEntries(CLASSES.map((c) => [c.key, round(removalRow(city).removed_to_permitted_area * c.share, 4)])),
  }));

  // ---- Modelled: match window ----
  const cityInput = CITIES.map((city) => {
    const p = landRow('permits', city);
    const perDwelling = (1000 * p.living_1000m2) / p.dwellings;
    return {
      city,
      removals: ['residential', 'non_residential'].map((building) => ({
        building: building.replace('_', '-'), buildings: removalRow(city)[building].buildings_at_least, area_m2: 1000 * removalRow(city)[building].floor_area_1000m2_at_least,
      })),
      housing: [
        { count: p.buildings_1_dwelling, area_m2: perDwelling },
        { count: p.buildings_2_dwellings, area_m2: 2 * perDwelling },
        { count: p.buildings_3plus_dwellings, area_m2: (perDwelling * p.dwellings_in_3plus) / p.buildings_3plus_dwellings },
      ],
    };
  });
  const years = SEEDS.map((seed) => drawYear(cityInput, seed));
  const bothT = (classes) => sum(CITIES.map((c) => massT(c, classes)));

  /** Matched tonnes per seed, in total and per city of origin. */
  const simulate = (classes, p, leadDays, scope) =>
    years.map((year) => {
      const per = Object.fromEntries(CITIES.map((c) => [c, 0]));
      let lots = 0;
      matchYear(year, classes, leadDays, p, scope).forEach(({ pairs }, k) => {
        lots += pairs.length;
        for (const { lot } of pairs) per[year.demolitions[lot].city] += (year.demolitions[lot].area_m2 * classes[k].kg_per_m2 * classes[k].share) / 1000;
      });
      return { ...per, total: sum(Object.values(per)), lots };
    });
  const windowRow = (runs, leadDays, key, supply) => {
    const t = runs.map((r) => r[key]);
    return { lead_days: leadDays, matched_t_mean: round(mean(t), 1), matched_t_p05: round(quantile(t, 0.05), 1), matched_t_p95: round(quantile(t, 0.95), 1), matched_share_mean: round(mean(t) / supply, 4) };
  };
  const base = LEAD_DAYS.map((leadDays) => ({ leadDays, local: simulate(CLASSES, BASE, leadDays, 'local'), pooled: simulate(CLASSES, BASE, leadDays, 'pooled') }));
  const matchWindow = [
    ...CITIES.map((city) => ({ scope: `${city} only`, reusable_t: round(massT(city, CLASSES), 1), rows: base.map((b) => windowRow(b.local, b.leadDays, city, massT(city, CLASSES))) })),
    { scope: 'both cities, each matching locally', reusable_t: round(bothT(CLASSES), 1), rows: base.map((b) => windowRow(b.local, b.leadDays, 'total', bothT(CLASSES))) },
    { scope: 'both cities, pooled offers', reusable_t: round(bothT(CLASSES), 1), rows: base.map((b) => windowRow(b.pooled, b.leadDays, 'total', bothT(CLASSES))) },
  ];
  const offersPerYear = CLASSES.length * years[0].demolitions.length;

  // ---- Sensitivity: every setting at every lead time, both cities, local matching ----
  const settings = [
    ['base', 'base case', 'base', CLASSES, {}],
    ['components per m2', 'low', 'low end of all four ranges', withClasses((c) => ({ kg_per_m2: c.kg_range[0] })), {}],
    ['components per m2', 'high', 'high end of all four ranges', withClasses((c) => ({ kg_per_m2: c.kg_range[1] })), {}],
    ['recoverable share', 'low', 'low end of all four ranges', withClasses((c) => ({ share: c.share_range[0] })), {}],
    ['recoverable share', 'high', 'high end of all four ranges', withClasses((c) => ({ share: c.share_range[1] })), {}],
    ['buyer order lead', 'low', '0 to 60 days', CLASSES, { order_lead_min_days: 0, order_lead_max_days: 60 }],
    ['buyer order lead', 'high', '90 to 540 days', CLASSES, { order_lead_min_days: 90, order_lead_max_days: 540 }],
    ['storage after demolition', 'low', '7 days', CLASSES, { storage_days: 7 }],
    ['storage after demolition', 'mid', '90 days', CLASSES, { storage_days: 90 }],
    ['storage after demolition', 'high', '180 days', CLASSES, { storage_days: 180 }],
    ['builders open to used parts', 'low', '2 %', CLASSES, { willing_share: 0.02 }],
    ['builders open to used parts', 'high', '30 %', CLASSES, { willing_share: 0.3 }],
    ['technical fit of a pair', 'low', '5 %', CLASSES, { fit_share: 0.05 }],
    ['technical fit of a pair', 'high', '50 %', CLASSES, { fit_share: 0.5 }],
    ['all four matching assumptions', 'low', 'order lead 90 to 540 days, storage 7 days, 2 % open, 5 % fit', CLASSES, { order_lead_min_days: 90, order_lead_max_days: 540, storage_days: 7, willing_share: 0.02, fit_share: 0.05 }],
    ['all four matching assumptions', 'high', 'order lead 0 to 60 days, storage 180 days, 30 % open, 50 % fit', CLASSES, { order_lead_min_days: 0, order_lead_max_days: 60, storage_days: 180, willing_share: 0.3, fit_share: 0.5 }],
  ];
  const sensitivity = settings.flatMap(([parameter, end, setting, classes, patch]) =>
    LEAD_DAYS.map((leadDays) => {
      const t = mean(simulate(classes, { ...BASE, ...patch }, leadDays, 'local').map((r) => r.total));
      return { parameter, end, setting, lead_days: leadDays, reusable_t: Math.round(bothT(classes)), matched_t: round(t, 1), matched_share: round(t / bothT(classes), 4) };
    }),
  );

  const local = matchWindow[2].rows;
  const at = (rows, days) => rows.find((r) => r.lead_days === days);
  const pct = (x) => `${Math.round(100 * x)} percent`;
  const n = (x) => String(Math.round(x)).replace(/\B(?=(\d{3})+$)/g, ',');
  const hundreds = (x) => n(Math.round(x / 100) * 100);
  const setting = (parameter, end, days) => sensitivity.find((s) => s.parameter === parameter && s.end === end && s.lead_days === days).matched_share;
  const finding = [
    `In 2025 at least ${removalRow('Berlin').buildings_at_least + removalRow('Hamburg').buildings_at_least} buildings or parts of buildings were removed in Berlin and Hamburg, but the statistics do not say what reusable parts they held.`,
    `With our unsourced placeholder factors it is about ${hundreds(bothT(CLASSES))} t, and our own ranges run from about ${hundreds(bothT(LOW))} to ${hundreds(bothT(HIGH))} t, so the first benefit of a shared inventory would be to replace a guess.`,
    `In a model with invented dates and the best possible matching, about ${pct(at(local, 21).matched_share_mean)} of that mass finds a buyer in its own city when offers appear 3 weeks before demolition (the minimum in an EU proposal that is not law), against ${pct(at(local, 91).matched_share_mean)} at 3 months and ${pct(at(local, 365).matched_share_mean)} at 12 months.`,
    `This gain comes from our assumption that builders order 1 to 9 months ahead, not from LOOP: if they order within 2 months, 3 weeks of notice already gives ${pct(setting('buyer order lead', 'low', 21))}, and any public register with the same notice would do as well.`,
    `The model also exposed a gap in LOOP: schema 0.2.0 had no material category for concrete, bricks, asphalt or soil, so about ${round(gap.without_category_0_2_0_kt / 1000, 1)} of the ${round(landRow('laender', 'Deutschland').input_kt / 1000, 1)} million tonnes that German rubble plants took in during 2024 fitted none; the six mineral categories of schema 0.3.0 leave ${round(gap.without_category_0_3_0_kt / 1000, 1)} million tonnes without one, although most of the plants' output already leaves as products and is not spare supply.`,
  ].join(' ');

  return {
    id: ID,
    title: 'Construction loop: what an early demolition inventory would show',
    question: 'What would a pre-demolition inventory shared as LOOP ProductDNA offers make visible in Berlin and Hamburg, and how much does the reusable mass depend on assumptions?',
    status: 'modelled scenario, lab demo only',
    finding,
    inputs,
    assumptions: [
      ...CLASSES.map((c) => ({ name: `${c.key}: component mass, kg per m2 floor area`, value: c.kg_per_m2, range: c.kg_range, why: `Placeholder set by the authors for ${c.example}. No open source for this factor was found, and the statistics contain no tonnages.` })),
      ...CLASSES.map((c) => ({ name: `${c.key}: recoverable share`, value: c.share, range: c.share_range, why: 'Placeholder set by the authors: part of the component mass that could be removed intact. No open source was found.' })),
      { name: 'lead time: days between publishing the offer and demolition', value: LEAD_DAYS, range: [14, 365], why: 'The question under test. 21 days is the minimum in the EU proposal COM(2026) 1162; the others are round comparison points, not observed practice.' },
      { name: 'shortest order lead of a builder, days', value: BASE.order_lead_min_days, range: [0, 90], why: 'Synthetic. A builder must fix the part this many days before installing it. This assumption creates the value of early visibility.' },
      { name: 'longest order lead of a builder, days', value: BASE.order_lead_max_days, range: [60, 540], why: 'Synthetic. Order leads are spread evenly between the shortest and the longest value.' },
      { name: 'storage after demolition, days', value: BASE.storage_days, range: [7, 180], why: 'Synthetic. Storage replaces part of the lead time, but its cost is not modelled.' },
      { name: 'share of new housing projects open to used parts', value: BASE.willing_share, range: [0.02, 0.3], why: 'Synthetic. No data on willingness was found.' },
      { name: 'chance that one lot technically fits one project', value: BASE.fit_share, range: [0.05, 0.5], why: 'Synthetic. Stands for dimensions, fire and sound rules, and proof of performance.' },
      { name: 'demolition and installation dates', value: 'uniform over one circular synthetic year, seeds 1 to 40', range: [1, 40], why: 'Synthetic. The statistics give only yearly totals. The range lists the seeds; the spread over the seeds is reported as p05 and p95.' },
      { name: 'size of single buildings', value: 'skewed synthetic split of the published area', range: [0.1, 3.1], why: 'Synthetic. The range is the relative weight of one building. Only totals are published. The split always adds up to the published building count and floor area.' },
      { name: 'floor area of new dwellings', value: 'the city average for every dwelling', range: [1, 1], why: 'Living area is published only as one total per city, so houses and flats get the same area per dwelling (about 65 m2 in Berlin, 75 m2 in Hamburg). This understates houses and overstates flats, and it decides which lots fit which project.' },
      { name: 'how much of a project one lot may cover', value: 1, range: [1, 1], why: 'One lot may cover up to the whole need of a project in its category, with the same kg per m2 in the old and the new building. A project takes at most one lot per category. The first point favours matching, the second limits it.' },
      { name: 'lots are not split', value: 1, range: [1, 1], why: 'One offer per building and category goes to one buyer: section 3.6.1 allows one active Match per Offer, and a Match has no quantity field.' },
    ],
    results: {
      published: {
        permits_2025: data.permits.rows.map(({ land, buildings, dwellings, living_1000m2 }) => ({ land, buildings, dwellings, living_1000m2 })),
        completions_2023: data.completions.rows.map(({ land, buildings, dwellings, living_1000m2 }) => ({ land, buildings, dwellings, living_1000m2 })),
        mineral_processing_2024_by_land: data.laender.rows,
        recycled_products_2024_kt: products,
      },
      derived: {
        removals_2025_by_land: removals,
        audit_threshold_1000m2: auditThreshold,
        category_gap_2024: gap,
        before_after: [change('Input of German rubble plants in 2024 that fits a LOOP category', 'million tonnes', round(gap.listed_codes_kt / 1000, 1), round(gap.with_category_0_2_0_kt / 1000, 2), round(gap.with_category_0_3_0_kt / 1000, 1))],
        recycled_products_2024_total_kt: round(sum(Object.values(products)), 1),
      },
      modelled: {
        reusable_kg_per_m2: { low: round(reusableKgPerM2(LOW), 2), base: round(reusableKgPerM2(CLASSES), 2), high: round(reusableKgPerM2(HIGH), 2) },
        component_mass_t_by_land: componentMass,
        share_of_new_housing_need_if_everything_matched: coverage,
        offers_published_per_year: offersPerYear,
        match_window: matchWindow,
        pair_probability_exact: LEAD_DAYS.map((d) => ({ lead_days: d, probability: round(pairProbability(d, BASE), 6) })),
        gain_12_months_over_3_weeks_t: round(at(local, 365).matched_t_mean - at(local, 21).matched_t_mean, 1),
      },
    },
    sensitivity,
    limits: [
      'No city or company takes part. Dates, building sizes, order leads, willingness and fit are synthetic; only building counts and floor areas are published figures.',
      'The scenario does not show that LOOP raises reuse. The effect of early publication is assumed through the order lead, and any register with the same lead time would show the same effect.',
      'The kg per m2 factors and recoverable shares are placeholders without a source. The tonnages show sensitivity, not a forecast.',
      'The matching picks the best possible assignment with full knowledge. Real matching would find less. Price, dismantling cost, storage cost, transport, liability and testing are not modelled.',
      `At 12 months of notice the matched share runs from ${pct(setting('all four matching assumptions', 'low', 365))} to ${pct(setting('all four matching assumptions', 'high', 365))} when all four matching assumptions sit at their low or high end. At the high end, earlier publication brings no gain at all. Storing parts for 6 months would lift the 3-week case to ${pct(setting('storage after demolition', 'high', 21))}, at a cost not modelled.`,
      'Pooling both cities raises the matched share only because every lot then has more possible buyers. Distance and transport cost between Berlin and Hamburg count as zero, so this is not evidence for long-distance reuse.',
      'Demand covers permits for new residential buildings only, while most of the removed floor area in both cities is non-residential. A permit is not a purchase decision, and its year is not the year of installation.',
      'Removals are lower bounds: suppressed cells count as zero, and floor areas are rounded to 1,000 m2 per cell. The table counts buildings and parts of buildings together and gives no cause, so an entry need not be a whole building or a demolition. The model treats each one as a demolished building.',
      'Completions are from 2023 and permits from 2025. They are listed separately and must not be read as one flow or as a ratio.',
      'The comparison of removed and permitted floor area sets usable plus living area against living area only. It is a scale, not a balance.',
      'Mineral processing figures are for 2024 and for the location of the plant, not the origin of the waste. They include road and soil works. They must not be divided by the 2025 component figures. Processed tonnage is not tradeable surplus.',
      'A category names a material and says nothing about its quality or legal status. Hazardous and rare codes still have no category. Waste codes describe the source stream and do not show whether a load is suitable for reuse.',
      'Two Destatis tables differ slightly in the total input (61,911.4 and 61,911.9 thousand t), and about 160 thousand t cannot be assigned to a listed waste code.',
      'The cap on buildings above 1,000 m2 covers only entries with published figures; suppressed entries could add more. It uses single entries. The proposed threshold refers to the affected floor area of the works, which may join several buildings.',
    ],
    regulation: [
      {
        instrument: 'Circular Economy Act, Commission proposal COM(2026) 1162, 2026/0399(COD)',
        status_today: 'Proposal of 15 December 2026, not law.',
        relevance: 'As proposed, clients of large construction works (generally at least 1,000 m2 of affected floor area) would upload pre-demolition audits to national digital platforms at least three weeks before works start. The data would be public, machine-readable and searchable until six months after the estimated completion. The duty for demolition would start three years after entry into force. In this model three weeks is too short for most orders, but only because we assume that builders order 1 to 9 months ahead.',
        source_url: 'https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:52026PC1162',
      },
      {
        instrument: 'Ersatzbaustoffverordnung (EBV), section 25',
        status_today: 'In force since 1 August 2023, last technical change of 19 November 2026. A wider amendment is only a ministry draft of July 2026.',
        relevance: 'A signed delivery note must travel with mineral substitute building materials (material and class, waste code, testing body, tonnes, date). It may be omitted for certain low-risk classes up to 200 t in total. A LOOP record could supplement the signed note but not replace it.',
        source_url: 'https://www.gesetze-im-internet.de/ersatzbaustoffv/__25.html',
      },
      {
        instrument: 'Construction Products Regulation (EU) 2024/3110',
        status_today: 'Applies generally since 8 January 2026. No delegated act for the construction passport system (Article 75) was found; the Commission indicates Q2 2027.',
        relevance: 'The regulation covers construction products, including used products. A ProductDNA record does not show that a used part may be placed on the market or installed. Whether a reuse operator has the duties of a manufacturer was not checked.',
        source_url: 'https://eur-lex.europa.eu/eli/reg/2024/3110/oj/eng',
      },
    ],
    payloads: buildPayloads(years[0], 182),
  };
}
