// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT
//
// Does it help reuse if other depots' users can see a municipal depot's used IT
// devices? Published anchor: Eurostat ENV_WASELEEOS, small IT, Germany 2024.
// Everything about single devices and seekers is synthetic; see `assumptions`.

import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { loopCost, prng, readJson, round } from '../../lib/core.mjs';
import { calibrateRequests, ensemble, oneNodeShare, quantile, simulate } from './model.mjs';

const ID = 'it-equipment-reuse';
const FIXTURE = 'fixtures/it-equipment-reuse/weee-small-it.json';
export const NETWORK_SIZES = [1, 2, 5, 10, 25];

/** Declared synthetic central case. None of these values is measured. */
export const CENTRAL = { itemsPerNodeYear: 2000, usableShare: 0.1, kinds: 100, lifetimeDays: 60, waitDays: 0, remoteShare: 0.5 };

const SEEDS = 500;
const SWEEP_SEEDS = 60;
const MAP_SEEDS = 40;
const DRAWS = 300;
const EVENT_BUDGET = 1e6;
const NO_BENEFIT = 1.1;

const pct = (x, digits = 2) => round(100 * x, digits);

export function loadFixture() {
  const doc = readJson(join(import.meta.dirname, '..', '..', FIXTURE));
  const cells = new Map(doc.rows.map(([geo, year, operation, tonnes, flag]) => [`${geo}|${year}|${operation}`, { tonnes, flag }]));
  return { source: doc.source, rows: doc.rows, cell: (geo, year, op) => cells.get(`${geo}|${year}|${op}`) };
}

const NOT_EU = new Set(['NO', 'IS', 'LI', 'BA', 'EU27_2020']);

function published(fx) {
  const t = (geo, year, op) => fx.cell(geo, year, op)?.tonnes ?? null;
  const country = (geo) => ({
    geo,
    years: [2022, 2023, 2024].map((year) => {
      const collected = fx.cell(geo, year, 'COL');
      const prepared = fx.cell(geo, year, 'PRP_REU');
      return {
        year,
        placed_on_market_t: t(geo, year, 'MKT'),
        collected_t: collected?.tonnes ?? null,
        prepared_for_reuse_t: prepared?.tonnes ?? null,
        flags: [collected?.flag, prepared?.flag].filter(Boolean).join(',') || null,
        share_pct: collected && prepared ? pct(prepared.tonnes / collected.tonnes) : null,
      };
    }),
  });
  // Rule instead of hand-picking: EU members with both values unflagged in 2024 and at least 5,000 t collected.
  const geos = [...new Set(fx.rows.map((r) => r[0]))].filter((g) => {
    const collected = fx.cell(g, 2024, 'COL');
    const prepared = fx.cell(g, 2024, 'PRP_REU');
    return !NOT_EU.has(g) && collected && prepared && !collected.flag && !prepared.flag && collected.tonnes >= 5000;
  });
  return { t, countries: geos.map(country), eu27: country('EU27_2020') };
}

/** Which limit binds when visibility is perfect: usable devices or requests? */
const ceilingOf = (p, requests) => ({
  ceiling: Math.min(p.usableShare, requests / p.itemsPerNodeYear),
  binds: p.usableShare <= requests / p.itemsPerNodeYear ? 'usable condition' : 'number of requests',
});

/** Fewer seeds where one run already holds very many requests; at least four. */
const affordable = (seeds, nodes, requests) => Math.max(4, Math.min(seeds, Math.round(EVENT_BUDGET / (nodes * requests))));

function row(p, requests, nodes, seeds) {
  const e = ensemble(p, { nodes, requestsPerNodeYear: requests }, { seeds: affordable(seeds, nodes, requests) });
  return { nodes, share: e.shareMean, e };
}

const sweepRow = (parameter, value, mode, p, requests, seeds = SWEEP_SEEDS) => {
  const [one, five, many] = [1, 5, 25].map((n) => row(p, requests, n, seeds));
  const { ceiling, binds } = ceilingOf(p, requests);
  const exact = oneNodeShare(p, requests);
  return {
    parameter,
    value,
    mode,
    requests_per_node_year: round(requests, 1),
    share_1_node_pct: pct(exact),
    share_1_node_simulated_pct: pct(one.share),
    share_5_nodes_pct: pct(five.share),
    share_25_nodes_pct: pct(many.share),
    share_25_nodes_p05_pct: pct(many.e.p05),
    share_25_nodes_p95_pct: pct(many.e.p95),
    factor_25_nodes_vs_1: round(many.share / exact, 2),
    ceiling_pct: pct(ceiling),
    ceiling_set_by: binds,
  };
};

export function hashId(prefix, ...parts) {
  return prefix + createHash('sha256').update([ID, ...parts].join('|')).digest('hex').slice(0, 8).toUpperCase();
}

// Small IT = WEEE category 6. Laptops and tablets belong to category 2 (screens) and are left out on purpose.
const PRODUCTS = [
  { word: 'DESKTOP', name: 'Desktop PC', category: 'electronics-computing' },
  { word: 'ROUTER', name: 'Network router', category: 'electronics-computing' },
  { word: 'PRINTER', name: 'Desktop printer', category: 'electronics-computing' },
  { word: 'PHONE', name: 'Smartphone', category: 'electronics-mobile' },
  { word: 'TELEPHONE', name: 'Desk telephone', category: 'electronics-mobile' },
];
const DEMO_NODES = [
  { name: 'DEMO Munich', code: 'MUC' },
  { name: 'DEMO Berlin', code: 'BER' },
  { name: 'DEMO Hamburg', code: 'HAM' },
  { name: 'DEMO Cologne', code: 'CGN' },
  { name: 'DEMO Leipzig', code: 'LEJ' },
];
const BASE = { '@context': 'https://loop.urbnia.com/projects/loop-protocol/contexts/loop-v0.2.0.jsonld', schema_version: '0.2.0' };
const SYNTHETIC = 'Synthetic record from a seeded lab simulation. No real device, offer or city.';
/** Model day 0 is written as 2026-01-01T00:00Z; a label for the synthetic year, not an observation date. */
const at = (day) => new Date(Date.UTC(2026, 0, 1) + Math.round(day * 1440) * 60000).toISOString().replace('.000Z', 'Z');

function payloads(p, requests, seed = 1) {
  const devices = [];
  simulate(p, { nodes: DEMO_NODES.length, requestsPerNodeYear: requests, seed, trace: devices });
  const shared = devices.find((d) => d.matched && d.matched.node !== d.node);
  const lapsed = devices.find((d) => !d.matched);
  const product = (d, condition, functional, note) => {
    const node = DEMO_NODES[d.node];
    const type = PRODUCTS[d.kind % PRODUCTS.length];
    return {
      ...BASE,
      '@type': 'ProductDNA',
      id: hashId(`PRD-DE-${node.code}-2026-${type.word}-`, seed, d.node, d.t),
      product_category: type.category,
      name: `${type.name}, synthetic kind ${d.kind + 1} of ${p.kinds}`,
      condition,
      functional_status: functional,
      lifecycle_stage: functional === 'non-functional' ? 'end-of-life' : 'end-of-first-use',
      quantity: { value: 1, unit: 'piece' },
      origin_city: node.name,
      current_city: node.name,
      available_from: at(d.t),
      reuse_potential: note,
      metadata: { synthetic: true, note: SYNTHETIC },
    };
  };
  const offer = (d, prd, status) => ({
    ...BASE,
    '@type': 'Offer',
    id: hashId('OFR-', seed, d.node, d.t),
    product_id: prd.id,
    from_city: prd.current_city,
    to_city: 'any',
    quantity: { value: 1, unit: 'piece' },
    status,
    available_until: at(d.t + p.lifetimeDays),
    metadata: { synthetic: true, scenario: ID },
  });
  const a = product(shared, 'good', 'fully-functional', 'Handed in as a used device, not as waste. Data removal has to be confirmed before hand-over; the schema has no field for either fact.');
  const offerA = offer(shared, a, 'reserved');
  const to = DEMO_NODES[shared.matched.node].name;
  const match = {
    ...BASE,
    '@type': 'Match',
    id: hashId('MCH-', offerA.id, shared.matched.t),
    offer_id: offerA.id,
    product_id: a.id,
    from_city: a.current_city,
    to_city: to,
    status: 'accepted',
    matched_at: at(shared.matched.t),
    metadata: { synthetic: true, seen_through: 'offer published to other nodes' },
  };
  const transfer = {
    ...BASE,
    '@type': 'Transfer',
    id: hashId('TRF-', match.id),
    match_id: match.id,
    product_id: a.id,
    status: 'completed',
    handoff_at: at(shared.matched.t + 2),
    received_at: at(shared.matched.t + 3),
    route: { from_city: a.current_city, to_city: to, mode: 'road' },
    metadata: { synthetic: true, note: 'Two days to hand-over and one day of transport are illustrative; the model has no transport step.' },
  };
  const b = product(lapsed, 'fair', 'fully-functional', 'Usable, but nobody asked for this kind before the offer ended.');
  const offerB = offer(lapsed, b, 'withdrawn');
  const c = product({ node: 0, kind: 0, t: 0.5 }, 'for-parts', 'non-functional', 'Not usable, so no offer is published. Most devices in the central case end here, whatever the network size.');
  return [a, offerA, match, transfer, b, offerB, c];
}

const LAW = [
  {
    instrument: 'Kreislaufwirtschaftsgesetz (KrWG) § 20, last amended by the Act of 13 October 2026 (BGBl. 2026 I Nr. 304)',
    status_today: 'In force.',
    relevance: 'Public waste authorities must collect bulky waste so that preparation for reuse and recycling stay possible (§ 20(2)). This is a duty about careful collection. It contains no duty to publish offers or to share them with other cities.',
    source_url: 'https://www.gesetze-im-internet.de/krwg/BJNR021210012.html',
  },
  {
    instrument: 'KrWG § 20a, ministry draft (Referentenentwurf) of June 2026',
    status_today: 'DRAFT only, not adopted and not law. Hearing closed on 7 August 2026; a further developed draft is to reach the cabinet by January 2027.',
    relevance: 'As drafted, public waste authorities would from 1 January 2033 accept usable items, keep them apart from waste, offer them for reuse and provide or link to a digital offer; yearly quantities would be reported from 1 January 2034. A shared offer list between depots would be one possible way to do this, not a requirement of the draft. The list of items does not exist yet.',
    source_url: 'https://www.bundesumweltministerium.de/fileadmin/Daten_BMU/Download_PDF/Glaeserne_Gesetze/21._LP/krwg/refe_krwg_bf.pdf',
  },
  {
    instrument: 'KrWG amendment, revised ministry draft, version of 11 November 2026',
    status_today: 'DRAFT, known only through a law-firm analysis; the text is not on the ministry page.',
    relevance: 'According to that analysis the § 20a duties stay (2033 and 2034), but the yearly report would count the mass actually put to reuse. In this model that is the matched share, not the offered share.',
    source_url: 'https://www.gleisslutz.com/de/know-how/novelle-des-kreislaufwirtschaftsgesetzes-ueberarbeiteter-referentenentwurf-neue-recyclingoptionen-abgeschwaechte',
  },
  {
    instrument: 'Elektro- und Elektronikgerätegesetz (ElektroG) § 14, last amended by the Act of 25 November 2025 (BGBl. 2025 I Nr. 286)',
    status_today: 'In force. A new collection group for battery-powered devices was passed by the Bundestag on 17 December 2026 and is not yet promulgated.',
    relevance: 'Waste devices may not be separated at the collection point or taken out of the containers later (§ 14(4)). Used devices that are not waste may be separated for reuse. The model therefore only covers devices caught before they become waste; the two other routes (cooperation with an approved first-treatment facility under § 17b, own management of a collection group under § 14(5)) are not modelled.',
    source_url: 'https://www.gesetze-im-internet.de/elektrog_2015/__14.html',
  },
  {
    instrument: 'Directive (EU) 2024/1799 on the repair of goods (right to repair)',
    status_today: 'In force; national rules apply from 31 July 2026.',
    relevance: 'Duties fall on manufacturers and repairers, not on depots. National online repair platforms are due by 31 July 2027 and Member States may open them to sellers of refurbished goods and community repair.',
    source_url: 'https://eur-lex.europa.eu/eli/dir/2024/1799/oj/eng',
  },
  {
    instrument: 'German act transposing Directive (EU) 2024/1799 (BGBl. 2026 I Nr. 212), §§ 479a ff. BGB',
    status_today: 'In force since 23 July 2026; sales contracts concluded before 31 July 2026 stay under the old rules.',
    relevance: 'Manufacturers must repair listed product groups at the request of consumers. More repair could raise the usable share, which this model treats as an assumption, not as an effect of the act.',
    source_url: 'https://www.gesetze-im-internet.de/bgb/__479a.html',
  },
  {
    instrument: 'Proposal for a Regulation on waste electrical and electronic equipment, COM(2026) 1163, 2026/0398(COD), of 15 December 2026',
    status_today: 'PROPOSAL only, not law. Directive 2012/19/EU remains in force.',
    relevance: 'Would replace the Directive two years after entry into force. It would bring targets for preparation for reuse by equipment category; see results.derived.proposed_target_context.',
    source_url: 'https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:52026PC1163',
  },
];

export async function run() {
  const fx = loadFixture();
  const { t, countries, eu27 } = published(fx);
  const collected = t('DE', 2024, 'COL');
  const prepared = t('DE', 2024, 'PRP_REU');
  const baseline = prepared / collected;

  // 1. Calibrate the number of requests so that ONE node reproduces the published share exactly.
  const requests = calibrateRequests(CENTRAL, baseline);
  const single = ensemble(CENTRAL, { nodes: 1, requestsPerNodeYear: requests }, { seeds: SEEDS });

  // 2. Network size.
  const describe = (nodes, options = {}) => {
    const e = nodes === 1 ? single : ensemble(CENTRAL, { nodes, requestsPerNodeYear: requests, ...options }, { seeds: SEEDS });
    const booked = e.runs[0].booked;
    return {
      nodes,
      share_mean_pct: pct(e.shareMean),
      share_p05_pct: pct(e.p05),
      share_p50_pct: pct(e.p50),
      share_p95_pct: pct(e.p95),
      one_depot_p05_pct: pct(e.firstP05),
      one_depot_p95_pct: pct(e.firstP95),
      standard_error_pct_points: round(100 * e.standardError, 3),
      factor_vs_published: round(e.shareMean / baseline, 2),
      unusable_pct: pct(e.mean((r) => r.unusable) / booked),
      matched_own_node_pct: pct(e.mean((r) => r.matchedLocal) / booked),
      matched_other_node_pct: pct(e.mean((r) => r.matchedRemote) / booked),
      lapsed_unmatched_pct: pct(e.mean((r) => r.expired) / booked),
      requests_served_pct: pct(e.mean((r) => r.requestsServed) / e.mean((r) => r.requests), 1),
      seeds: SEEDS,
    };
  };
  const networkSize = NETWORK_SIZES.map((n) => describe(n));
  const onlySeekersJoin = NETWORK_SIZES.filter((n) => n > 1).map((n) => describe(n, { onlyFirstNodeSupplies: true }));

  // Cross-check: 25 nodes whose seekers all accept every node are one market 25 times the size.
  const pooled = ensemble({ ...CENTRAL, remoteShare: 1 }, { nodes: 25, requestsPerNodeYear: requests }, { seeds: SWEEP_SEEDS });
  const pooledExact = oneNodeShare({ ...CENTRAL, itemsPerNodeYear: 25 * CENTRAL.itemsPerNodeYear }, 25 * requests);

  // 3. The published share fits many worlds. Same 1-node result, different hidden condition and variety.
  const regimeMap = [];
  for (const usableShare of [0.017, 0.02, 0.03, 0.05, 0.1, 0.2, 0.3])
    for (const kinds of [10, 30, 100, 300, 1000]) {
      const p = { ...CENTRAL, usableShare, kinds };
      const need = calibrateRequests(p, baseline);
      const { share, e } = row(p, need, 25, MAP_SEEDS);
      const { ceiling, binds } = ceilingOf(p, need);
      const factor = share / baseline;
      regimeMap.push({
        usable_share_pct: pct(usableShare, 1),
        kinds,
        requests_per_node_year: round(need, 1),
        share_1_node_pct: pct(oneNodeShare(p, need)),
        share_25_nodes_pct: pct(share),
        factor_25_nodes_vs_1: round(factor, 2),
        ceiling_pct: pct(ceiling),
        limited_by: factor < NO_BENEFIT ? binds : 'visibility',
        seeds: e.seeds,
      });
    }

  // 4. All uncertain values at once, each draw refitted to the published share.
  const rnd = prng(20261224);
  const logUniform = (lo, hi) => lo * (hi / lo) ** rnd();
  const joint = [];
  for (let i = 0; i < DRAWS; i++) {
    // Kinds do not interact, so a depot with 1,000 kinds is simulated as 100 kinds with a tenth of the
    // devices and requests: same expected share, less computing.
    const kinds = Math.round(logUniform(10, 1000));
    const slice = Math.min(1, 100 / kinds);
    const p = {
      itemsPerNodeYear: Math.round(logUniform(500, 5000) * slice),
      usableShare: logUniform(0.017, 0.3),
      kinds: Math.round(kinds * slice),
      lifetimeDays: logUniform(14, 180),
      waitDays: 0,
      remoteShare: 0.1 + 0.9 * rnd(),
    };
    joint.push(ensemble(p, { nodes: 25, requestsPerNodeYear: calibrateRequests(p, baseline) }, { seeds: 2, firstSeed: 1000 + 2 * i }).shareMean);
  }
  const jointSorted = [...joint].sort((a, b) => a - b);

  // 5. What else could a depot change? Demand stays at the calibrated level unless it is the lever.
  const lever = (name, p, req, nodes = 1) => {
    const r = row(p, req, nodes, SWEEP_SEEDS * 2);
    return { lever: name, nodes, exact_share_pct: nodes === 1 ? pct(oneNodeShare(p, req)) : null, share_mean_pct: pct(r.share), share_p05_pct: pct(r.e.p05), share_p95_pct: pct(r.e.p95), factor_vs_published: round(r.share / baseline, 2) };
  };
  const levers = [
    lever('no change', CENTRAL, requests),
    lever('offers stay open twice as long (120 days)', { ...CENTRAL, lifetimeDays: 120 }, requests),
    lever('twice as many usable devices (20 %)', { ...CENTRAL, usableShare: 0.2 }, requests),
    lever('twice as many local requests', CENTRAL, 2 * requests),
    lever('unserved requests stay on file for 60 days', { ...CENTRAL, waitDays: 60 }, requests),
    lever('2 nodes see each other', CENTRAL, requests, 2),
    lever('5 nodes see each other', CENTRAL, requests, 5),
    lever('25 nodes see each other', CENTRAL, requests, 25),
    lever('25 nodes and requests on file for 60 days', { ...CENTRAL, waitDays: 60 }, requests, 25),
  ];

  // 6. Sweeps. "refitted": one node still gives the published share. "requests held": it does not, by design.
  const refit = (parameter, key, values) =>
    values.map((v) => {
      const p = { ...CENTRAL, [key]: v };
      return sweepRow(parameter, v, 'refitted to the published share', p, calibrateRequests(p, baseline));
    });
  const held = (parameter, key, values) => values.map((v) => sweepRow(parameter, v, 'requests held at the central level', { ...CENTRAL, [key]: v }, requests));
  const sensitivity = [
    ...refit('usable share', 'usableShare', [0.017, 0.02, 0.03, 0.05, 0.1, 0.2, 0.3]),
    ...refit('device kinds', 'kinds', [10, 30, 100, 300, 1000]),
    ...refit('offer lifetime (days)', 'lifetimeDays', [14, 30, 60, 120, 180]),
    ...refit('devices per node and year', 'itemsPerNodeYear', [500, 1000, 2000, 5000]),
    ...refit('share of seekers accepting another node', 'remoteShare', [0, 0.1, 0.25, 0.5, 1]),
    ...refit('days a request stays on file', 'waitDays', [0, 14, 60]),
    ...[2019, 2020, 2021, 2022, 2023, 2024].map((year) => {
      const share = t('DE', year, 'PRP_REU') / t('DE', year, 'COL');
      return sweepRow('published share used as anchor (Germany, year)', year, 'refitted to that year', CENTRAL, calibrateRequests(CENTRAL, share));
    }),
    ...held('usable share', 'usableShare', [0.02, 0.05, 0.1, 0.2, 0.3]),
    ...held('offer lifetime (days)', 'lifetimeDays', [14, 30, 60, 120, 180]),
    ...[0.25, 0.5, 1, 2, 4].map((m) => sweepRow('demand density (multiple of central requests)', m, 'requests changed', CENTRAL, m * requests)),
  ];

  const at25 = networkSize.at(-1);
  const mapShares = regimeMap.map((r) => r.share_25_nodes_pct);
  const noBenefit = regimeMap.filter((r) => r.limited_by !== 'visibility');
  const p95 = quantile(jointSorted, 0.95);
  const distance = [100, 300, 500].map((km) => ({
    km,
    one_device_2_kg_lc: loopCost({ basePrice: 0, km, tonnes: 0.002 }).distanceCost,
    pallet_of_100_devices_lc: loopCost({ basePrice: 0, km, tonnes: 0.2 }).distanceCost,
  }));

  return {
    id: ID,
    title: 'Used IT devices: does it help if other cities can see the offer?',
    question: 'If a municipal depot publishes offers for used IT devices that other nodes can see, how does the share that finds a new user depend on network size, device condition, offer lifetime and demand?',
    status: 'modelled scenario, lab demo only',
    finding:
      `In Germany, ${(100 * baseline).toFixed(1)} % of collected small IT equipment was prepared for reuse in 2024 (${prepared.toLocaleString('en-US')} of ${collected.toLocaleString('en-US')} tonnes). ` +
      `In a model with invented devices and requests, set to match that share for a depot working alone, it rises to about ${at25.share_mean_pct.toFixed(0)} % when 25 depots see each other's offers; this assumes that one device in ten is usable and that half of those looking accept a device from another city. ` +
      `We found no published figures on either point, and other assumed values give anything from no gain at all, when almost no device is usable or few people ask, to about ${(100 * p95).toFixed(0)} %, in single cases more. ` +
      `Keeping offers open twice as long already gives ${levers[1].exact_share_pct.toFixed(1)} % without any network, and any shared list would work as well as LOOP here, so a city should first count its usable devices and unserved requests.`,
    inputs: [{ ...fx.source, fixture: FIXTURE }],
    assumptions: [
      { name: 'devices booked in per depot and year', value: CENTRAL.itemsPerNodeYear, why: 'Synthetic. The statistics give tonnes, not devices. Only the ratio of devices to device kinds matters for the result.', range: [500, 5000] },
      { name: 'usable share of booked devices', value: CENTRAL.usableShare, why: 'Synthetic. No open source gives the condition of collected devices. It must exceed the published 1.65 %; France and Poland report 2024 shares of 12.7 % and 9.2 %, so 10 % is not out of reach, but national reporting differs.', range: [0.017, 0.3] },
      { name: 'device kinds a seeker distinguishes', value: CENTRAL.kinds, why: 'Synthetic. A seeker wants one kind and takes no substitute; all kinds are equally common. More kinds mean thinner local markets and a larger network effect.', range: [10, 1000] },
      { name: 'offer lifetime in days', value: CENTRAL.lifetimeDays, why: 'Synthetic. Stands for storage space and patience of a depot; afterwards the device leaves the model unmatched.', range: [14, 180] },
      { name: 'days an unserved request stays on file', value: CENTRAL.waitDays, why: 'LOOP v0.2.0 has offers but no request document, so an unserved seeker leaves.', range: [0, 60] },
      { name: 'share of seekers who accept a device from another node', value: CENTRAL.remoteShare, why: 'Synthetic. This is the assumption that turns visibility into matches; at 0 the network has no effect at all.', range: [0, 1] },
      { name: 'requests per node and year', value: round(requests, 1), why: 'Not observed. Solved so that the exact one-node formula gives 1,492 / 90,304. Changes with every other assumption.', range: [round(Math.min(...regimeMap.map((r) => r.requests_per_node_year)), 1), round(Math.max(...regimeMap.map((r) => r.requests_per_node_year)), 1)] },
      { name: 'depots work alone today', value: true, why: 'Assumed, not observed. The published share is read as the result of local visibility only. Where used devices are already offered on national platforms, part of the modelled gain exists today and the remaining effect is smaller.', range: [false, true] },
      { name: 'every added node brings the same supply and the same demand', value: true, why: 'Conservative symmetric case. If only seekers join and no further depot competes, the effect is larger; see results.modelled.only_seekers_join.', range: [false, true] },
      { name: 'devices have equal mass', value: true, why: 'Needed to set a share of devices equal to a published share of tonnes. If usable devices are lighter or heavier than average, the anchor shifts.', range: [false, true] },
    ],
    results: {
      published: {
        germany_2024_t: {
          placed_on_market: t('DE', 2024, 'MKT'),
          collected,
          collected_households: t('DE', 2024, 'COL_HH'),
          collected_other: t('DE', 2024, 'COL_OTH'),
          recycled: t('DE', 2024, 'RCY'),
          prepared_for_reuse: prepared,
          recycled_plus_prepared: t('DE', 2024, 'RCY_PRP_REU'),
        },
        germany_series_t: [2019, 2020, 2021, 2022, 2023, 2024].map((year) => ({ year, collected: t('DE', year, 'COL'), prepared_for_reuse: t('DE', year, 'PRP_REU') })),
      },
      derived: {
        germany_2024_share_pct: pct(baseline, 3),
        germany_series_share_pct: [2019, 2020, 2021, 2022, 2023, 2024].map((year) => ({ year, share_pct: pct(t('DE', year, 'PRP_REU') / t('DE', year, 'COL')) })),
        countries,
        countries_rule: 'EU members with unflagged 2024 values for collection and preparation for reuse and at least 5,000 t collected. tonnes are published, share_pct is derived.',
        countries_note: 'Not a ranking. France moved from 0.44 % to 12.69 % in two years and Belgium from 9.47 % to 3.43 %, which points to changes in reporting as much as to changes in reuse. The Netherlands report 0 t, which does not mean that nothing is reused. Italy has no 2024 value in this file.',
        eu27: { ...eu27, note: 'Flag i: contains values imputed by Eurostat.' },
        proposed_target_context: {
          proposed_share_pct: 4,
          by: '2035-01-01',
          text: 'Annex IV Part A of COM(2026) 1163 proposes at least 4 % preparation for reuse for small IT (category 6). Own reading of the proposal text, not law; the calculation method would follow in a later act, so the published share and the target may not be comparable. The modelled value for 25 depots is also near 4 %; that is a coincidence of invented inputs and says nothing about reaching the target.',
          published_share_times_needed: round(0.04 / baseline, 2),
        },
        distance_cost_spec_section_7: distance,
      },
      modelled: {
        calibration: {
          target_share_pct: pct(baseline, 4),
          requests_per_node_year: round(requests, 3),
          exact_one_node_share_pct: pct(oneNodeShare(CENTRAL, requests), 4),
          simulated_one_node_share_pct: pct(single.shareMean, 3),
          simulated_standard_error_pct_points: round(100 * single.standardError, 3),
          ceiling_pct: pct(ceilingOf(CENTRAL, requests).ceiling),
          ceiling_set_by: ceilingOf(CENTRAL, requests).binds,
        },
        cross_check_full_pooling_25_nodes: { exact_share_pct: pct(pooledExact, 3), simulated_share_pct: pct(pooled.shareMean, 3), simulated_standard_error_pct_points: round(100 * pooled.standardError, 3) },
        network_size: networkSize,
        only_seekers_join: onlySeekersJoin,
        regime_map: regimeMap,
        regime_summary: {
          rule: `limited_by is "visibility" when 25 nodes reach at least ${NO_BENEFIT} times the one-node share; otherwise it names the limit that binds.`,
          cells: regimeMap.length,
          cells_without_benefit: noBenefit.length,
          without_benefit_usable_condition: noBenefit.filter((r) => r.limited_by === 'usable condition').length,
          without_benefit_number_of_requests: noBenefit.filter((r) => r.limited_by === 'number of requests').length,
          share_25_nodes_min_pct: Math.min(...mapShares),
          share_25_nodes_max_pct: Math.max(...mapShares),
        },
        all_assumptions_varied: {
          draws: DRAWS,
          note: 'Every draw picks devices, usable share, kinds, lifetime (log-uniform) and remote acceptance (uniform) from the declared ranges and is refitted to the published share. The spread shows our ignorance, not a probability forecast. It is far wider than the seed bands in network_size.',
          share_25_nodes_p05_pct: pct(quantile(jointSorted, 0.05)),
          share_25_nodes_p50_pct: pct(quantile(jointSorted, 0.5)),
          share_25_nodes_p95_pct: pct(p95),
          share_25_nodes_max_pct: pct(jointSorted.at(-1)),
          draws_below_1_1_times_published_pct: round((100 * joint.filter((x) => x < NO_BENEFIT * baseline).length) / DRAWS, 1),
        },
        levers,
      },
      emissions: null,
      emissions_note: 'Left out. No factor for reusing small IT equipment was verified for this project. The UK 2026 factor file has no closed-loop value for electricals, and its publisher rules out using it to compare waste options.',
    },
    sensitivity,
    limits: [
      'Devices, their condition, their kinds and all requests are synthetic. Only the tonnes are published values.',
      'The published 1.65 % is preparation for reuse of WASTE, by mass, for a whole country. The model counts used devices caught before they become waste at a depot. The figure is an anchor for the order of magnitude, not the same quantity.',
      'The modelled shares must not be multiplied by the 90,304 tonnes. Collected tonnage is not tradeable surplus.',
      'The effect comes from the assumption that seekers see and accept offers of other nodes. Any shared list or marketplace would have it; the model does not show an advantage of LOOP over existing platforms.',
      'The calibration puts the whole gap between usable and reused devices down to missed matches. Reasons such as the ban on taking waste devices out of the containers, missing testing or data removal are not in the model, so only levers that help people find a device can move the result.',
      'Seed bands show chance in arrivals only. The larger uncertainty is in the assumptions; see results.modelled.all_assumptions_varied and regime_map.',
      'A match is not yet a reuse: testing, repair, data removal, transport, price, warranty and no-shows are not modelled, and each would lower the share.',
      'Sharing also moves devices away: in the central case slightly fewer devices reach people at the own node than without a network, because other nodes take some of them first.',
      'All kinds are equally common and all depots are alike. Regional shortages or surpluses, which could raise or lower the benefit, are not modelled.',
      'Small IT is WEEE category 6 (phones, routers, desktop PCs, printers). Laptops, tablets and monitors fall under category 2 and are not covered.',
      'National shares differ in reporting practice and jump between years; the country comparison is context, not a benchmark.',
      'No city takes part. DEMO node names are labels; no distances or real locations enter the matching.',
      'Emissions are left out because no verified factor for reusing small IT was available.',
    ],
    regulation: LAW,
    payloads: payloads(CENTRAL, requests),
  };
}
