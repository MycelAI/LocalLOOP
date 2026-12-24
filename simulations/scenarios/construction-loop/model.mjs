// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT
//
// Match-window model of the construction-loop scenario. Every date, building
// size, order lead and fit in here is SYNTHETIC and seeded. Only the number of
// buildings and the floor-area totals come from the published tables.

import { prng, sum } from '../../lib/core.mjs';

export const YEAR_DAYS = 365;

/** One well-mixed uniform number per (seed, a, b, c), independent of draw order. */
function pairUniform(seed, a, b, c) {
  let h = Math.imul(seed + 1, 0x9e3779b1);
  for (const x of [a, b, c]) h = Math.imul(h ^ (x + 0x7f4a7c15), 0x85ebca6b) ^ (h >>> 13);
  return prng(h)();
}

/** Splits a published total over n buildings with skewed synthetic sizes; the total is preserved. */
export function splitArea(total, n, rand) {
  const weights = Array.from({ length: n }, () => 0.1 + 3 * rand() ** 3);
  const all = sum(weights);
  return weights.map((w) => (total * w) / all);
}

/**
 * One synthetic year for several cities.
 * cities: [{ city, removals: [{ building, buildings, area_m2 }], housing: [{ count, area_m2 }] }]
 * Buyers are shuffled per city, so "the first k" is a nested sample when the willing share changes.
 */
export function drawYear(cities, seed) {
  const demolitions = [];
  const buyers = [];
  cities.forEach((c, cityIndex) => {
    const rand = prng(seed * 1000 + cityIndex);
    for (const r of c.removals)
      for (const area of splitArea(r.area_m2, r.buildings, rand))
        demolitions.push({ index: demolitions.length, city: c.city, building: r.building, area_m2: area, day: Math.floor(rand() * YEAR_DAYS) });
    const areas = c.housing.flatMap((h) => Array(h.count).fill(h.area_m2));
    for (let i = areas.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [areas[i], areas[j]] = [areas[j], areas[i]];
    }
    areas.forEach((area_m2, rank) => {
      buyers.push({ index: buyers.length, city: c.city, rank, of: areas.length, area_m2, day: Math.floor(rand() * YEAR_DAYS), uOrder: rand() });
    });
  });
  return { seed, demolitions, buyers };
}

/** Days the buyer must fix the order before installation (uniform integer, synthetic). */
export const orderLead = (b, p) => p.order_lead_min_days + Math.floor(b.uOrder * (p.order_lead_max_days - p.order_lead_min_days + 1));

/** Days from demolition to installation; the synthetic year is circular, so there is no edge effect. */
export const gapDays = (d, b) => (b.day - d.day + YEAR_DAYS) % YEAR_DAYS;

/**
 * The match window:
 *  1. the part is on the shelf when it is needed:      0 <= gap <= storage
 *  2. the offer was visible when the buyer had to order: order day >= demolition day - lead time
 */
export const inWindow = (d, b, leadDays, p) => {
  const gap = gapDays(d, b);
  return gap <= p.storage_days && orderLead(b, p) - gap <= leadDays;
};

/** Exact probability that a random demolition/buyer pair is inside the window (no simulation). */
export function pairProbability(leadDays, p) {
  const n = p.order_lead_max_days - p.order_lead_min_days + 1;
  let hits = 0;
  for (let gap = 0; gap <= p.storage_days; gap++) hits += Math.min(n, Math.max(0, leadDays + gap - p.order_lead_min_days + 1));
  return hits / (n * YEAR_DAYS);
}

/**
 * Best possible assignment of whole lots to buyers (one lot per buyer and class).
 * Lots are tried from the largest down with augmenting paths: the matched lots form
 * a transversal matroid, so this greedy order gives the maximum matched mass.
 * Adding eligible pairs can therefore never lower the result.
 */
export function assign(lots, eligible) {
  const order = lots.map((_, i) => i).sort((a, b) => lots[b].size - lots[a].size || a - b);
  const lotOfBuyer = new Map();
  const tryLot = (i, seen) => {
    for (const b of eligible[i]) {
      if (seen.has(b)) continue;
      seen.add(b);
      if (!lotOfBuyer.has(b) || tryLot(lotOfBuyer.get(b), seen)) {
        lotOfBuyer.set(b, i);
        return true;
      }
    }
    return false;
  };
  for (const i of order) tryLot(i, new Set());
  return [...lotOfBuyer].map(([buyer, lot]) => ({ lot, buyer })).sort((a, b) => a.lot - b.lot);
}

/**
 * Matches one synthetic year. classes: [{ key, share }]. Returns matched pairs per class.
 * scope 'local' only allows buyers in the same city; 'pooled' allows all of them.
 */
export function matchYear(year, classes, leadDays, p, scope = 'local') {
  const willing = year.buyers.filter((b) => b.rank < Math.round(b.of * p.willing_share));
  const timely = year.demolitions.map((d) => willing.filter((b) => (scope === 'pooled' || b.city === d.city) && inWindow(d, b, leadDays, p)));
  return classes.map((cls, k) => {
    const eligible = year.demolitions.map((d, i) =>
      timely[i]
        // The whole lot must fit into the buyer's project, and the pair must be a technical fit.
        .filter((b) => d.area_m2 * cls.share <= b.area_m2 && pairUniform(year.seed, k, d.index, b.index) < p.fit_share)
        .map((b) => b.index),
    );
    const pairs = assign(year.demolitions.map((d) => ({ size: d.area_m2 })), eligible);
    return { key: cls.key, pairs };
  });
}
