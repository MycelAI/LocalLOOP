// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT
//
// 52 DEMO nodes (districts and cities of North Rhine-Westphalia) offer part of
// their separately collected recyclables to each other. Only the rule a buyer
// uses to choose an offer changes between runs.

import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { haversineKm, loopCost, prng, readJson, round, sum } from '../../lib/core.mjs';
import { apportion, minCostFlow, sequentialMarket, shuffle } from './allocation.mjs';

const ID = 'recyclables-exchange-nrw';
const LABEL = 'modelled scenario, lab demo only';
const FIXTURES = join('fixtures', ID);
const fixture = (name) => readJson(join(import.meta.dirname, '..', '..', FIXTURES, name));

const data = {
  supply: fixture('supply-2025.json'),
  municipalities: fixture('municipalities.json'),
  gt14: fixture('gt14-unloaded.json'),
  cei: fixture('prices-cei-srm040.json'),
  trade: fixture('prices-env-wastrdmp.json'),
  haul: fixture('gt14-distance-de.json'),
  uba: fixture('uba-freight-2024.json'),
};

const tradeValue = (code, side) => {
  const t = data.trade.trade[code][side];
  return (t.thousand_eur * 1000) / t.tonnes;
};

/** Unit values in EUR/t. LVP has no price of its own: plastics value x lvpFactor. */
const PRICE = {
  paper: data.cei.eur_per_t.PAPER.TOTAL,
  glass: data.cei.eur_per_t.GLAS.TOTAL,
  plastics: data.cei.eur_per_t.PLAST.TOTAL,
  lvp: data.cei.eur_per_t.PLAST.TOTAL,
  metals: tradeValue('MT_FER', 'EXP'),
  wood: tradeValue('WD', 'EXP'),
  textiles: tradeValue('TEXT', 'EXP'),
};
const CATEGORY = {
  paper: 'paper-mixed', glass: 'glass-mixed', lvp: 'plastic-mixed', plastics: 'plastic-mixed',
  metals: 'metal-mixed', wood: 'organic-wood', textiles: 'textile-mixed',
};
export const MATERIALS = Object.keys(CATEGORY);

export const BASE = Object.freeze({
  tradeableShare: 0.1,
  lotTonnes: 25,
  priceSpread: 0.1,
  ratePerTkm: 0.1,
  flatPerKm: 2.5,
  signal: 0.05,
  detour: 1.3,
  localKm: 0,
  coverage: 1,
  weights: '2025',
  priceLevel: 1,
  lvpFactor: 0.25,
  materials: MATERIALS,
  truck: 'articulated_truck',
});
const SEEDS = 200;
const SWEEP_SEEDS = 20;
const BANDS = [[0, 'same node'], [50, 'under 50 km'], [100, '50 to 100 km'], [150, '100 to 150 km'], [Infinity, '150 km and more']];
const RULES = ['random_partner', 'price_only', 'spec', 'spec_signals', 'flat_higher', 'tonne_km'];

const shortName = (name) => name.replace(/, (krfr\. Stadt|Kreis)$/, '').replace(/ \(einschl.*$/, '');

/** District nodes: population-weighted centroids; the jointly reported pair is one node. */
export function buildNodes() {
  const centre = {};
  for (const [ags, , population, lon, lat] of data.municipalities.municipalities) {
    const c = (centre[ags.slice(0, 5)] ??= { population: 0, lon: 0, lat: 0 });
    c.population += population;
    c.lon += population * lon;
    c.lat += population * lat;
  }
  const gt14 = Object.fromEntries(data.gt14.districts.map((d) => [d.ags, d]));
  const joint = { '05374': ['05374', '05378'] };
  return data.supply.districts
    .filter((d) => d.ags !== '05378')
    .map((d) => {
      const parts = joint[d.ags] ?? [d.ags];
      const population = sum(parts.map((a) => centre[a].population));
      return {
        ags: parts.join('+'),
        name: d.ags === '05374' ? 'DEMO Oberberg/Rhein-Berg' : `DEMO ${shortName(d.name)}`,
        population,
        lat: round(sum(parts.map((a) => centre[a].lat)) / population, 5),
        lon: round(sum(parts.map((a) => centre[a].lon)) / population, 5),
        collected: d.tonnes,
        gt14: { 2024: sum(parts.map((a) => gt14[a]['2024'])), 2025: sum(parts.map((a) => gt14[a]['2025'])) },
      };
    });
}

const WEIGHTS = {
  2025: (n) => n.gt14['2025'],
  2024: (n) => n.gt14['2024'],
  mean_2024_2025: (n) => (n.gt14['2024'] + n.gt14['2025']) / 2,
  population: (n) => n.population,
  equal: () => 1,
};

export function buildWorld(config, nodes = buildNodes()) {
  const km = nodes.map((a, i) => nodes.map((b, j) => (i === j ? config.localKm : round(haversineKm(a, b) * config.detour, 3))));
  const weights = nodes.map(WEIGHTS[config.weights]);
  const markets = config.materials.map((material) => {
    const tonnes = nodes.map((n) => (n.collected[material] ?? 0) * config.tradeableShare);
    const lots = tonnes.map((t) => Math.ceil(t / config.lotTonnes));
    return {
      material,
      price: PRICE[material] * config.priceLevel * (material === 'lvp' ? config.lvpFactor : 1),
      lots,
      lotTonnes: tonnes.map((t, i) => (lots[i] ? t / lots[i] : 0)),
      demand: apportion(Math.round(sum(lots) * config.coverage), weights),
    };
  });
  return { nodes, km, weights, markets };
}

/** What one buyer compares, in LC per tonne, for each choice rule. */
export function buyerCost(rule, { price, premium, tonnes, km, sameNode }, config) {
  const basePrice = price * (1 + premium) * tonnes;
  if (rule === 'price_only') return basePrice / tonnes;
  const signal = rule === 'spec_signals' ? config.signal : 0;
  // Same flat form as the spec (per km and lot, whatever the lot weighs), only a higher rate.
  if (rule === 'flat_higher') return loopCost({ basePrice, km, tonnes: 1, sameNode, model: 'tonne-km', ratePerTkm: config.flatPerKm }).total / tonnes;
  const model = rule === 'tonne_km' ? 'tonne-km' : 'spec-0.2.0';
  return loopCost({ basePrice, originSignal: signal, destinationSignal: signal, km, tonnes, sameNode, model, ratePerTkm: config.ratePerTkm }).total / tonnes;
}

/** Everything random about one market in one ensemble member; shared by all rules. */
export function draw(market, seed, spread, index) {
  const random = prng(seed * 1009 + index);
  const n = market.lots.length;
  const matrix = (f) => Array.from({ length: n }, () => Array.from({ length: n }, f));
  return {
    premium: matrix(() => spread * (2 * random() - 1)),
    tie: matrix(random),
    buyers: shuffle(market.demand.flatMap((k, j) => new Array(k).fill(j)), random),
    offers: shuffle(market.lots.flatMap((k, i) => new Array(k).fill(i)), random),
  };
}

const zeros = (n) => Array.from({ length: n }, () => new Array(n).fill(0));

function costMatrix(rule, world, market, premium, config, scale) {
  return market.lots.map((_, i) => market.lots.map((_, j) => (market.lots[i] === 0 ? 0 : Math.round(scale(i) *
    buyerCost(rule, { price: market.price, premium: premium[i][j], tonnes: market.lotTonnes[i], km: world.km[i][j], sameNode: i === j }, config)))));
}

export function allocate(rule, world, market, random, config) {
  if (rule === 'random_partner') {
    const flow = zeros(market.lots.length);
    random.buyers.slice(0, random.offers.length).forEach((j, k) => flow[random.offers[k]][j]++);
    return flow;
  }
  return sequentialMarket(market.lots, random.buyers, costMatrix(rule, world, market, random.premium, config, () => 1e6), random.tie);
}

/** Exact lower bound on tonne-km for one market. */
export const shortestHaul = (world, market) =>
  minCostFlow(market.lots, market.demand, world.km.map((row, i) => row.map((d) => Math.round(market.lotTonnes[i] * d * 1000))));

function emptyTally(n) {
  return { tonnes: 0, tkm: 0, localTonnes: 0, value: 0, distanceLc: 0, pricePaid: 0, bands: BANDS.map(() => 0), byMaterial: {}, inbound: new Array(n).fill(0), inboundTkm: new Array(n).fill(0), tonnesByPair: zeros(n) };
}

function addFlow(tally, world, market, flow, premium) {
  const own = (tally.byMaterial[market.material] = { tonnes: 0, tkm: 0 });
  flow.forEach((row, i) => row.forEach((lots, j) => {
    if (lots === 0) return;
    const t = lots * market.lotTonnes[i];
    const km = world.km[i][j];
    tally.tonnes += t;
    tally.tkm += t * km;
    own.tonnes += t;
    own.tkm += t * km;
    if (i === j) tally.localTonnes += t;
    else tally.bands[BANDS.findIndex(([limit], k) => k > 0 && km < limit)] += t;
    tally.value += t * market.price;
    tally.pricePaid += t * market.price * (1 + (premium?.[i][j] ?? 0));
    tally.distanceLc += lots * loopCost({ basePrice: 0, km, tonnes: market.lotTonnes[i], sameNode: i === j }).distanceCost;
    tally.inbound[j] += t;
    tally.inboundTkm[j] += t * km;
    tally.tonnesByPair[i][j] += t;
  }));
  tally.bands[0] = tally.localTonnes;
}

export function runBound(world) {
  const tally = emptyTally(world.nodes.length);
  for (const market of world.markets) addFlow(tally, world, market, shortestHaul(world, market));
  return tally;
}

export function runMember(world, config, seed, rules, central = false) {
  const tallies = Object.fromEntries(rules.map((r) => [r, emptyTally(world.nodes.length)]));
  world.markets.forEach((market, index) => {
    const random = draw(market, seed, config.priceSpread, index);
    for (const rule of rules) {
      const flow = central
        ? minCostFlow(market.lots, market.demand, costMatrix(rule, world, market, random.premium, config, (i) => market.lotTonnes[i] * 1e4))
        : allocate(rule, world, market, random, config);
      addFlow(tallies[rule], world, market, flow, random.premium);
    }
  });
  return tallies;
}

const mean = (xs) => sum(xs) / xs.length;
const quantile = (xs, q) => [...xs].sort((a, b) => a - b)[Math.round(q * (xs.length - 1))];
const kmPerTonne = (t) => t.tkm / t.tonnes;
/** Share of tonnes that go to a different partner than in the reference run. */
const rerouted = (a, b) => sum(a.tonnesByPair.map((row, i) => sum(row.map((t, j) => Math.abs(t - b.tonnesByPair[i][j]))))) / 2 / a.tonnes;

function summarise(tallies, factor, reference) {
  const km = tallies.map(kmPerTonne);
  const m = (f, digits) => round(mean(tallies.map(f)), digits);
  return {
    km_per_tonne: round(mean(km), 1),
    km_per_tonne_p5_p95: [round(quantile(km, 0.05), 1), round(quantile(km, 0.95), 1)],
    kg_co2e_per_tonne: round((mean(km) * factor) / 1000, 2),
    tonnes_moved_between_or_within_nodes: m((t) => t.tonnes, 0),
    tonne_km: m((t) => t.tkm, 0),
    tonnes_co2e: m((t) => (t.tkm * factor) / 1e6, 0),
    share_staying_in_node_pct: m((t) => (100 * t.localTonnes) / t.tonnes, 1),
    price_paid_vs_average_pct: m((t) => 100 * (t.pricePaid / t.value - 1), 2),
    spec_distance_charge_pct_of_lot_value: m((t) => (100 * t.distanceLc) / t.value, 3),
    distance_bands_pct: Object.fromEntries(BANDS.map(([, name], k) => [name, m((t) => (100 * t.bands[k]) / t.tonnes, 1)])),
    km_per_tonne_by_material: Object.fromEntries(Object.keys(tallies[0].byMaterial).map((k) => [k, m((t) => t.byMaterial[k].tkm / t.byMaterial[k].tonnes, 1)])),
    ...(reference && { tonnes_rerouted_vs_price_only_pct: round(100 * mean(tallies.map((t, k) => rerouted(t, reference[k]))), 1) }),
  };
}

const change = (to, from) => round(100 * (to / from - 1), 1);

function sweepRow(parameter, value, config, nodes) {
  const world = buildWorld(config, nodes);
  const rules = ['price_only', 'spec', 'spec_signals', 'flat_higher', 'tonne_km'];
  const members = Array.from({ length: SWEEP_SEEDS }, (_, k) => runMember(world, config, k + 1, rules));
  const km = Object.fromEntries(rules.map((r) => [r, mean(members.map((m) => kmPerTonne(m[r])))]));
  km.shortest_possible = kmPerTonne(runBound(world));
  const factor = data.uba.g_co2e_per_tkm[config.truck];
  return {
    parameter, value,
    km_per_tonne: Object.fromEntries(Object.entries(km).map(([k, v]) => [k, round(v, 1)])),
    kg_co2e_per_tonne: Object.fromEntries(Object.entries(km).map(([k, v]) => [k, round((v * factor) / 1000, 2)])),
    spec_vs_price_only_pct: change(km.spec, km.price_only),
    tonne_km_vs_price_only_pct: change(km.tonne_km, km.price_only),
  };
}

const SWEEPS = [
  ['ratePerTkm', [0.0008, 0.005, 0.02, 0.05, 0.1, 0.2, 0.5]],
  ['priceSpread', [0, 0.001, 0.01, 0.03, 0.05, 0.1, 0.2, 0.3]],
  ['lotTonnes', [0.5, 5, 10, 25]],
  ['signal', [0, 0.05, 0.1, 0.3]],
  ['lvpFactor', [0.05, 0.25, 1]],
  ['priceLevel', [0.5, 1, 2]],
  ['weights', ['2025', '2024', 'mean_2024_2025', 'population', 'equal']],
  ['coverage', [0.8, 1, 1.25]],
  ['tradeableShare', [0.05, 0.1, 0.25]],
  ['detour', [1.2, 1.3, 1.4]],
  ['localKm', [0, 10, 19]],
  ['truck', ['articulated_truck', 'all_trucks', 'truck_over_12t']],
  ['materials', ['all', 'without lvp']],
];

/** Rate at which the tonne-km rule has closed half the gap between spec and the bound (log interpolation). */
function halfwayRate(rows) {
  const target = (rows[0].km_per_tonne.spec + rows[0].km_per_tonne.shortest_possible) / 2;
  for (let k = 1; k < rows.length; k++) {
    const [a, b] = [rows[k - 1], rows[k]];
    if (a.km_per_tonne.tonne_km > target && b.km_per_tonne.tonne_km <= target) {
      const f = (a.km_per_tonne.tonne_km - target) / (a.km_per_tonne.tonne_km - b.km_per_tonne.tonne_km);
      return round(Math.exp(Math.log(a.value) + f * Math.log(b.value / a.value)), 3);
    }
  }
  return null;
}

const CONTEXT = 'https://loop.urbnia.com/projects/loop-protocol/contexts/loop-v0.2.0.jsonld';
const token = (...parts) => createHash('sha256').update([ID, ...parts].join('|')).digest('hex').slice(0, 8).toUpperCase();
/** First three letters of the place name, ASCII only: the obvious way to fill the {CITY} part of an id. */
const cityCode = (name) => name.replace(/^DEMO /, '').normalize('NFD').replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase();

/** One buyer, one lot, two rules: the documents a node would exchange. */
function buildPayloads(world, config, rule, buyer, material) {
  const index = world.markets.findIndex((m) => m.material === material);
  const market = world.markets[index];
  const { premium } = draw(market, 1, config.priceSpread, index);
  const costOf = (i, model) => buyerCost(model, { price: market.price, premium: premium[i][buyer], tonnes: market.lotTonnes[i], km: world.km[i][buyer], sameNode: i === buyer }, config);
  const seller = market.lots.map((_, i) => i).filter((i) => market.lots[i] && i !== buyer).sort((a, b) => costOf(a, rule) - costOf(b, rule) || a - b)[0];
  const [from, to] = [world.nodes[seller], world.nodes[buyer]];
  const kg = Math.floor(market.lotTonnes[seller] * 1000);
  const tonnes = kg / 1000;
  const km = round(world.km[seller][buyer], 1);
  const basePrice = round(market.price * (1 + premium[seller][buyer]) * tonnes, 2);
  const cost = loopCost({ basePrice, km, tonnes, model: rule === 'tonne_km' ? 'tonne-km' : 'spec-0.2.0', ratePerTkm: config.ratePerTkm });
  const key = [rule, material, from.name, to.name];
  const head = (type) => ({ '@context': CONTEXT, '@type': type, schema_version: '0.2.0' });
  const material_id = `MAT-DE-${cityCode(from.name)}-2026-${material.toUpperCase()}-${token('mat', ...key)}`;
  const offer_id = `OFR-${token('ofr', ...key)}`;
  const match_id = `MCH-${token('mch', ...key)}`;
  const metadata = { label: LABEL, scenario: ID, choice_rule: rule };
  return [
    { ...head('MaterialDNA'), id: material_id, category: CATEGORY[material], quantity: { value: kg * market.lots[seller], unit: 'kg' }, origin_city: from.name, current_city: from.name,
      location: { lat: from.lat, lon: from.lon }, available_from: '2026-01-12T08:00:00Z',
      metadata: { ...metadata, source: 'municipal-collection', notes: 'Assumed tradeable share of a published annual total; no real stock.' } },
    { ...head('Offer'), id: offer_id, material_id, from_city: from.name, to_city: 'any', quantity: { value: kg, unit: 'kg' }, status: 'reserved', available_until: '2026-01-30T18:00:00Z',
      metadata: { ...metadata, base_price_lc: basePrice } },
    { ...head('Match'), id: match_id, material_id, offer_id, from_city: from.name, to_city: to.name, status: 'accepted', matched_at: '2026-01-14T10:00:00Z',
      metadata: { ...metadata, distance_km: km, loop_cost_lc: { base: basePrice, export_penalty: cost.exportPenalty, import_penalty: cost.importPenalty, distance: round(cost.distanceCost, 2), total: round(cost.total, 2) } } },
    { ...head('Transfer'), id: `TRF-${token('trf', ...key)}`, material_id, match_id, status: 'scheduled', handoff_at: '2026-01-19T07:00:00Z', route: { from_city: from.name, to_city: to.name, mode: 'road' },
      metadata: { ...metadata, distance_km: km, modelled_transport_kg_co2e: round((tonnes * km * data.uba.g_co2e_per_tkm[config.truck]) / 1000, 1) } },
  ];
}

function distanceWeight(material, config) {
  const price = PRICE[material] * (material === 'lvp' ? config.lvpFactor : 1);
  const lotValue = price * config.lotTonnes;
  const spec = loopCost({ basePrice: lotValue, km: 100, tonnes: config.lotTonnes });
  const tkm = loopCost({ basePrice: lotValue, km: 100, tonnes: config.lotTonnes, model: 'tonne-km', ratePerTkm: config.ratePerTkm });
  return {
    price_lc_per_t: round(price, 2),
    lot_value_lc: round(lotValue, 0),
    spec_charge_per_100_km_lc: round(spec.distanceCost, 2),
    spec_charge_per_100_km_pct_of_lot_value: round((100 * spec.distanceCost) / lotValue, 3),
    km_until_spec_charge_is_1_pct_of_lot_value: round((0.01 * lotValue) / 0.02, 0),
    tonne_km_charge_per_100_km_lc: round(tkm.distanceCost, 2),
    tonne_km_charge_per_100_km_pct_of_lot_value: round((100 * tkm.distanceCost) / lotValue, 1),
  };
}

const input = (name, file, d) => ({ name, ...d.source, fixture: join(FIXTURES, file) });

export async function run() {
  const nodes = buildNodes();
  const world = buildWorld(BASE, nodes);
  const factor = data.uba.g_co2e_per_tkm[BASE.truck];
  const bound = runBound(world);
  const members = Array.from({ length: SEEDS }, (_, k) => runMember(world, BASE, k + 1, RULES));
  const of = (rule) => members.map((m) => m[rule]);
  const rules = Object.fromEntries(RULES.map((r) => [r, summarise(of(r), factor, of('price_only'))]));
  rules.shortest_possible = summarise([bound], factor);
  delete rules.shortest_possible.price_paid_vs_average_pct;
  const kmOf = (rule) => mean(of(rule).map(kmPerTonne));
  const paired = members.map((m) => kmPerTonne(m.spec) - kmPerTonne(m.price_only));

  // Same costs, but one optimiser clears the whole market instead of buyers acting one by one.
  const central = Array.from({ length: SWEEP_SEEDS }, (_, k) => runMember(world, BASE, k + 1, ['spec', 'tonne_km'], true));
  const centralSpecNoSpread = runMember(world, { ...BASE, priceSpread: 0 }, 1, ['spec'], true).spec;

  const sensitivity = SWEEPS.flatMap(([parameter, values]) => values.map((value) => {
    const setting = parameter === 'materials' ? (value === 'all' ? MATERIALS : MATERIALS.filter((m) => m !== 'lvp')) : value;
    return sweepRow(parameter, value, { ...BASE, [parameter]: setting }, nodes);
  }));
  const rateRows = sensitivity.filter((r) => r.parameter === 'ratePerTkm');

  const pairFlow = (rule) => {
    const total = zeros(nodes.length);
    for (const t of of(rule)) t.tonnesByPair.forEach((row, i) => row.forEach((x, j) => { total[i][j] += x / SEEDS; }));
    return total;
  };
  const topFlows = (matrix) => matrix
    .flatMap((row, i) => row.map((t, j) => ({ from: nodes[i].name, to: nodes[j].name, tonnes: round(t, 0), km: round(world.km[i][j], 0) })))
    .filter((f) => f.from !== f.to && f.tonnes > 0)
    .sort((a, b) => b.tonnes - a.tonnes || a.from.localeCompare(b.from, 'en') || a.to.localeCompare(b.to, 'en'))
    .slice(0, 20);
  const inbound = (rule, j) => round(mean(of(rule).map((t) => (t.inbound[j] ? t.inboundTkm[j] / t.inbound[j] : 0))), 1);
  const shares = nodes.map((_, j) => world.weights[j] / sum(world.weights));

  const codes = nodes.map((n) => cityCode(n.name));
  const total = data.haul.by_distance_class.TOTAL;
  const under50 = data.haul.by_distance_class.KM_LT50;
  const population = sum(nodes.map((n) => n.population));
  const tkmGain = kmOf('price_only') - kmOf('tonne_km');
  const pctSpec = change(kmOf('spec'), kmOf('price_only'));
  const pctTkm = change(kmOf('tonne_km'), kmOf('price_only'));
  const paper = distanceWeight('paper', BASE);
  const halfway = halfwayRate(rateRows);
  const timesHigher = round((BASE.ratePerTkm * BASE.lotTonnes) / 0.02, 0);
  const realHaul = (1000 * total.mio_tkm) / total.ths_t;

  // Example buyer, picked by hand: here the two rules lead to different paper sellers.
  const buyer = nodes.findIndex((n) => n.name === 'DEMO Köln');
  const payloads = ['spec', 'tonne_km'].flatMap((rule) => buildPayloads(world, BASE, rule, buyer, 'paper'));

  return {
    id: ID,
    title: 'Recyclables exchange between 52 DEMO nodes in North Rhine-Westphalia: which LoopCost rule keeps material close?',
    question: 'When nodes can see each other\'s offers, how does the choice of LoopCost rule change where material goes, how far it travels and how much transport CO2e that causes?',
    status: LABEL,
    finding: `In this model, the distance charge in today's LoopCost rule (0.02 LC per km for a whole lot, with 1 LC assumed to equal 1 EUR) has little effect on truckload-sized lots: 100 km adds 2 LC to a 25-tonne lot of waste paper worth about ${paper.lot_value_lc.toLocaleString('en-US')} LC. Material travels ${rules.spec.km_per_tonne} km on average, against ${rules.price_only.km_per_tonne} km if buyers look only at price. `
      + `This holds if offers for the same material differ in price by a few percent or more, which we assume; with equal prices, even today's charge would lead buyers to nearby offers. `
      + `An assumed charge of ${BASE.ratePerTkm.toFixed(2)} LC per tonne and kilometre gives ${rules.tonne_km.km_per_tonne} km, mainly because it is ${timesHigher} times higher for a full truck: a flat charge of that size gives almost the same result (${rules.flat_higher.km_per_tonne} km). Counting tonnes matters when lots differ in size. `
      + `Community preference signals (LoopSignal), left out above, also shorten the trips, to ${rules.spec_signals.km_per_tonne} km at a signal of 5 %. `
      + `None of this is a saving against today's practice: real transports of waste and secondary raw materials by German trucks average ${round(realHaul, 0)} km. Between the price-only case and the higher charge lie about ${round((tkmGain * factor) / 1000, 0)} kg CO2e of transport per tonne moved.`,
    inputs: [
      input('Separately collected recyclables by district', 'supply-2025.json', data.supply),
      input('Municipalities: population and coordinates', 'municipalities.json', data.municipalities),
      input('Road freight unloaded per district, waste and secondary raw materials (proxy for absorption)', 'gt14-unloaded.json', data.gt14),
      input('Unit values: paper, glass, plastics', 'prices-cei-srm040.json', data.cei),
      input('Unit values: ferrous metal, wood, textiles', 'prices-env-wastrdmp.json', data.trade),
      input('Real haul distances of waste and secondary raw materials in Germany (plausibility check)', 'gt14-distance-de.json', data.haul),
      input('Truck emission factors', 'uba-freight-2024.json', data.uba),
    ],
    assumptions: [
      { name: 'tradeableShare', value: BASE.tradeableShare, why: 'Collected tonnage is not tradeable surplus: most of it is under contract. No source gives the free share, so 10 % is a placeholder; totals scale with it, km per tonne hardly does.', range: [0.05, 0.25] },
      { name: 'priceSpread', value: BASE.priceSpread, why: 'Offers for the same material differ in price and quality fit. Each buyer sees each seller\'s price at the EU unit value plus or minus up to 10 % (uniform, seeded). No source gives the spread between local sellers, so this is a placeholder, and the result depends on it: with equal prices every rule with a distance term gives short hauls. For scale only: 2025 EU unit values of one material differ by 4 to 53 % between trade directions.', range: [0, 0.3] },
      { name: 'ratePerTkm', value: BASE.ratePerTkm, why: 'LC per tonne-km in the variant rule. Not in the spec and not taken from a dataset (no open source for freight prices was found): a declared policy value. For a full lot it equals 2.50 LC per km, 125 times the spec charge.', range: [0.0008, 0.5] },
      { name: 'flatPerKm', value: BASE.flatPerKm, why: 'LC per km and lot in the comparison rule "flat_higher": the flat form of the spec at the level the variant reaches for a full lot. It separates the effect of a higher charge from the effect of counting tonnes.', range: [0.02, 2.5] },
      { name: 'lotTonnes', value: BASE.lotTonnes, why: 'Largest lot, about one articulated truck. The spec charge is per lot, so lot size decides how much it weighs. The worked example in §12 of the spec has a 0.5-tonne lot, for which the charge matters much more.', range: [0.5, 25] },
      { name: 'signal', value: BASE.signal, why: 'LoopSignal used only in the rule "spec_signals": 0.05 for all nodes, the "default" value in the §6.1 example. The other rules use 0 to isolate the distance term, so "spec" is the spec formula without community signals.', range: [0, 0.3] },
      { name: 'matching', value: 'sequential: buyers act one lot at a time in seeded random order, each takes the cheapest open offer', why: 'The spec has no central optimiser; §3.3 lets each node calculate its own LoopCost. The lower bound and a cross-check use an exact minimum-cost flow.', range: ['sequential', 'exact minimum-cost flow'] },
      { name: 'coverage', value: BASE.coverage, why: 'Total absorption equals total offers, so everything finds a taker.', range: [0.8, 1.25] },
      { name: 'weights', value: 'tonnes of GT14 goods unloaded in 2025', why: 'Proxy for where material can be absorbed. GT14 mixes municipal waste, other waste and secondary raw materials, covers national transport by German trucks only and is the same for every material here. It shows arrivals, not purchase demand, and is noisy from year to year.', range: ['equal weights', 'population'] },
      { name: 'detour', value: BASE.detour, why: 'Road km = straight line between population centres x 1.3.', range: [1.2, 1.4] },
      { name: 'localKm', value: BASE.localKm, why: 'Road km for a lot that stays in its own node. 0 follows the spec, which charges no distance there, but it flatters rules that keep more material local. 19 km is the real average in the "under 50 km" class.', range: [0, 19] },
      { name: 'lvpFactor', value: BASE.lvpFactor, why: 'Lightweight packaging is an unsorted mix, not plastic. No price source: set to 25 % of the plastics unit value. A low value gives distance more weight under every rule.', range: [0.05, 1] },
      { name: 'priceLevel', value: BASE.priceLevel, why: 'Unit values come from two Eurostat tables (cei_srm040 for paper, glass, plastics; env_wastrdmp intra-EU exports for ferrous metal, wood, textiles). Municipal metal is priced as ferrous scrap. 1 LC = 1 EUR as in the §5.1 example.', range: [0.5, 2] },
      { name: 'truck', value: `articulated truck, ${factor} g CO2e per tonne-km`, why: 'UBA fleet average 2024 at average load. Trucks over 12 t without trailer: 250 g.', range: [101, 250] },
    ],
    results: {
      published: {
        collected_tonnes_2025: data.supply.nrw_total,
        unit_values_eur_per_t: { paper: PRICE.paper, glass: PRICE.glass, plastics: PRICE.plastics },
        emission_factors_g_co2e_per_tkm: data.uba.g_co2e_per_tkm,
      },
      derived: {
        node_count: nodes.length,
        nodes_without_reported_tonnage: Object.fromEntries(MATERIALS.map((m) => [m, nodes.filter((n) => n.collected[m] === null).length])),
        population,
        unit_values_eur_per_t_from_trade: { metals: round(PRICE.metals, 0), wood: round(PRICE.wood, 0), textiles: round(PRICE.textiles, 0) },
        import_export_unit_value_gap_pct: Object.fromEntries([['metals', 'MT_FER'], ['wood', 'WD'], ['textiles', 'TEXT']].map(([k, c]) => [k, round(100 * (Math.max(tradeValue(c, 'IMP'), tradeValue(c, 'EXP')) / Math.min(tradeValue(c, 'IMP'), tradeValue(c, 'EXP')) - 1), 1)])),
        weight_of_distance_in_a_full_lot: Object.fromEntries(MATERIALS.map((m) => [m, distanceWeight(m, BASE)])),
        spec_charge_expressed_per_tonne_km_lc: round(0.02 / BASE.lotTonnes, 4),
        flat_charge_per_km_and_lot_equal_to_variant_lc: round(BASE.ratePerTkm * BASE.lotTonnes, 2),
        average_real_haul_gt14_germany_2025_km: round(realHaul, 1),
        average_real_haul_gt14_in_the_class_under_50_km: round((1000 * under50.mio_tkm) / under50.ths_t, 1),
        share_of_real_gt14_tonnes_under_50_km_pct: round((100 * under50.ths_t) / total.ths_t, 1),
        longest_node_distance_road_km: round(Math.max(...world.km.flat()), 0),
        nodes_sharing_a_three_letter_code: codes.filter((c) => codes.indexOf(c) !== codes.lastIndexOf(c)).length,
      },
      modelled: {
        ensemble_members: SEEDS,
        offered_tonnes: round(sum(world.markets.flatMap((m) => m.lots.map((k, i) => k * m.lotTonnes[i]))), 0),
        lots: sum(world.markets.flatMap((m) => m.lots)),
        rules,
        spec_minus_price_only_km_per_tonne: { mean: round(mean(paired), 2), p5_p95: [round(quantile(paired, 0.05), 2), round(quantile(paired, 0.95), 2)] },
        change_vs_price_only_pct: { spec: pctSpec, spec_signals: change(kmOf('spec_signals'), kmOf('price_only')), flat_higher: change(kmOf('flat_higher'), kmOf('price_only')), tonne_km: pctTkm, shortest_possible: change(kmPerTonne(bound), kmOf('price_only')) },
        co2e_gap_price_only_to_tonne_km: { kg_per_tonne: round((tkmGain * factor) / 1000, 1), tonnes_per_year_at_assumed_volume: rules.price_only.tonnes_co2e - rules.tonne_km.tonnes_co2e, kg_per_resident_and_year: round(((rules.price_only.tonnes_co2e - rules.tonne_km.tonnes_co2e) * 1000) / population, 2) },
        rate_that_closes_half_the_gap_to_the_bound_lc_per_tkm: halfway,
        central_clearing: {
          note: 'Cross-check: the same costs, but one exact optimiser clears the whole market. Terms that depend only on the seller or only on the buyer then cancel, so with no pair-specific price differences even the flat charge yields almost the shortest plan (it counts lot-km, the bound counts tonne-km).',
          ensemble_members: SWEEP_SEEDS,
          spec_km_per_tonne: round(mean(central.map((m) => kmPerTonne(m.spec))), 1),
          tonne_km_km_per_tonne: round(mean(central.map((m) => kmPerTonne(m.tonne_km))), 1),
          spec_without_price_differences_km_per_tonne: round(kmPerTonne(centralSpecNoSpread), 1),
          shortest_possible_km_per_tonne: round(kmPerTonne(bound), 1),
        },
        nodes: nodes.map((n, j) => ({
          name: n.name, ags: n.ags, lat: n.lat, lon: n.lon, population: n.population,
          offered_tonnes: round(sum(world.markets.map((m) => m.lots[j] * m.lotTonnes[j])), 0),
          absorption_share_pct: round(100 * shares[j], 2),
          inbound_km_per_tonne: { price_only: inbound('price_only', j), spec: inbound('spec', j), tonne_km: inbound('tonne_km', j), shortest_possible: round(bound.inbound[j] ? bound.inboundTkm[j] / bound.inbound[j] : 0, 1) },
        })),
        largest_flows_between_nodes: { spec: topFlows(pairFlow('spec')), tonne_km: topFlows(pairFlow('tonne_km')), shortest_possible: topFlows(bound.tonnesByPair) },
      },
    },
    sensitivity,
    limits: [
      'No district, city or company takes part. DEMO nodes only borrow published statistics.',
      'Collected tonnage is not tradeable surplus. The scenario does not show how much material is free to trade, who owns it or whether a trade would be allowed.',
      'The price-only case is a comparison case, not a description of today: it assumes buyers ignore distance. Real hauls of this kind of goods average about 71 km in Germany. The difference to the variant rule must not be quoted as a saving through LOOP.',
      'The variant rule shortens hauls because it is told to. The model shows how strong the rule must be, not that buyers would accept it.',
      'For full truckloads the model cannot tell a charge per tonne-km from a higher flat charge. The lot-size sweep shows the difference: the effect of a flat charge changes with lot size, the effect of a charge per tonne-km does not.',
      'The size of every effect depends on the assumed price differences between sellers, for which no data were found.',
      'Buyers in the model see no freight bill. In practice transport has to be paid for, so the price-only and spec cases probably overstate distances.',
      'Lots that stay in their node count as 0 km. This lowers the averages, most of all for the shortest possible plan, where about three quarters of the tonnes stay in place. The localKm sweep shows the effect.',
      'Absorption is a freight proxy, equal for all materials. Real paper mills, glassworks or sorting plants are not modelled, and most of their inputs cross district and state borders.',
      'Unit values are EU trade averages (value divided by weight), not quotes. Streams with a negative price, where the taker is paid, are not modelled.',
      'Straight lines times a factor replace routing. Collection rounds, empty return trips beyond the fleet average, storage and sorting are left out.',
      'No processing emissions, no avoided primary production and no effect on recycling rates are modelled.',
      'A dash in the source table is treated as no offer. It means nothing reported, not a measured zero.',
      'Some districts report little or no lightweight packaging but much plastic (for example Mettmann and Mönchengladbach), so the two streams are probably not separated in the same way everywhere. The data also contain some commercial waste collected together with household waste.',
    ],
    regulation: [
      { instrument: 'Kreislaufwirtschaftsgesetz (KrWG)', status_today: 'In force, last amended by the Act of 13 October 2026 (BGBl. 2026 I Nr. 304). Public waste authorities draw up waste concepts and balances (§ 21); waste disposal operators keep registers (§ 49); § 5 sets the criteria for the end of waste status.', relevance: 'Offered recyclables are normally still waste, so an exchange does not replace registers or the end-of-waste test.', source_url: 'https://www.gesetze-im-internet.de/krwg/BJNR021210012.html' },
      { instrument: 'Implementing Regulation (EU) 2026/2737 (when plastic waste ceases to be waste)', status_today: 'Published on 16 December 2026, applies from 1 July 2027. It covers plastic waste used for mechanical or solvent-based recycling (Art. 1). For each consignment of recyclate the producer or importer issues an electronic statement of conformity, passes it to the next operator and keeps it for at least five years (Art. 4).', relevance: 'The plastics in this scenario are collected, not recycled, so they stay waste. Recyclate made from them could stop being waste under these rules.', source_url: 'https://eur-lex.europa.eu/eli/reg_impl/2026/2737/oj/eng' },
      { instrument: 'Verpackungsrecht-Durchführungsgesetz (VerpackDG)', status_today: 'In force since 12 August 2026; it replaced the VerpackG. Producers must register before first making packaging available (§ 6) and submit data reports (§ 9).', relevance: 'Glass, lightweight packaging and part of the paper stream are packaging. The model does not check who may sell them.', source_url: 'https://www.gesetze-im-internet.de/verpackdg/BJNR0CF0B0026.html' },
      { instrument: 'Gewerbeabfallverordnung (GewAbfV)', status_today: 'In force, last changed by the Act of 13 July 2026 (BGBl. 2026 I Nr. 207). Commercial waste producers must collect fractions separately and document this, including a statement by the taker with name, address, mass, recovery type and intended destination (§ 3(3)).', relevance: 'If separately collected commercial waste were offered, the records would also have to name the taker, the recovery type and the intended destination.', source_url: 'https://www.gesetze-im-internet.de/gewabfv_2017/BJNR089600017.html' },
      { instrument: 'Directive (EU) 2025/1892 (textiles, food waste)', status_today: 'In force, to be transposed by 17 June 2027. Separately collected used textiles are waste on collection unless handed over directly by the end user and professionally assessed as fit for re-use at the collection point. Producer responsibility schemes for textiles must exist by 17 April 2028.', relevance: 'The textile lots in this scenario are waste, not second-hand goods.', source_url: 'https://eur-lex.europa.eu/eli/dir/2025/1892/oj/eng' },
      { instrument: 'Waste Shipment Regulation (EU) 2024/1157', status_today: 'Applies since 21 May 2026. The digital system DIWASS is mandatory for notified shipments. For green-listed waste the Commission announced on 25 November 2026 that its use stays voluntary until 1 September 2027. This is a transition agreed with the Member States, not an amendment; older German guidance still names 1 January 2027.', relevance: 'Not triggered here because all routes stay inside Germany. It would be as soon as a buyer in the Netherlands or Belgium joined.', source_url: 'https://environment.ec.europa.eu/news/eu-extends-digital-transition-waste-shipment-documents-2026-11-25_en' },
      { instrument: 'Zahlungsdiensteaufsichtsgesetz (ZAG)', status_today: 'In force. As drafted, LoopCoin could count as e-money under § 1(2) if units are issued against payment, are a claim on the issuer and are accepted by third parties. Issuing e-money without a licence is a criminal offence; municipalities are exempt from the licence requirement, so the licence risk concerns other node operators. LOOP currently issues nothing. This is an assessment, not legal advice.', relevance: 'LC is used here only as a unit of account to compare offers. No payment is modelled.', source_url: 'https://www.gesetze-im-internet.de/zag_2018/BJNR244610017.html' },
    ],
    payloads,
  };
}
