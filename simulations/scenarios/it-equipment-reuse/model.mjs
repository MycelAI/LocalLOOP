// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT
//
// Matching model for used devices offered by municipal depots.
//
// Every node runs one depot and has its own local seekers. A depot books in a
// declared number of synthetic devices per year, spread evenly over the year.
// Each device is one of `kinds` equally likely device kinds and is usable with
// probability `usableShare`. A usable device becomes an open offer for
// `lifetimeDays`. Seekers arrive at random; each wants exactly one device of
// one kind. A seeker sees the offers of the own node and, with probability
// `remoteShare`, accepts a device from any other node as well. The own node
// comes first, then the oldest offer. A seeker who finds nothing leaves, unless
// `waitDays` keeps the request standing.

import { prng } from '../../lib/core.mjs';

export const YEAR = 365;

/**
 * Share of usable devices matched on ONE node, long-run average (exact).
 * First come, first served, two sides with fixed patience: offers arrive at rate
 * a per day and kind and stay L days, requests arrive at rate b and stay W days.
 * With X = age of the oldest unmatched offer (negative while the next one is
 * still to come), level crossing gives a density proportional to e^((a-b)x) on
 * (-W, L), and offers expire at the rate of that density at L. Only S = L + W
 * matters.
 */
export function matchedShareOneNode({ a, b, S }) {
  if (!(a > 0) || !(b > 0) || !(S > 0)) return 0;
  const d = a - b;
  if (Math.abs(d * S) < 1e-9) return (a * S) / (1 + a * S);
  // 1 - e^(dS) / (1 + a (e^(dS) - 1) / d), written so that large |dS| stays finite
  const e = Math.exp(-d * S);
  return 1 - 1 / (e + (a * (1 - e)) / d);
}

const ratesOf = (p) => ({
  a: (p.itemsPerNodeYear * p.usableShare) / p.kinds / YEAR,
  S: p.lifetimeDays + p.waitDays,
});

/** Expected matched share of ALL booked devices on one node. */
export const oneNodeShare = (p, requestsPerNodeYear) =>
  p.usableShare * matchedShareOneNode({ ...ratesOf(p), b: requestsPerNodeYear / p.kinds / YEAR });

/** Requests per node and year for which one node reproduces `target` (bisection on the exact formula). */
export function calibrateRequests(p, target) {
  if (!(target < p.usableShare)) throw new Error('target share must be below the usable share');
  let lo = 0;
  let hi = 1;
  while (oneNodeShare(p, hi) < target) {
    hi *= 2;
    if (hi > 1e9) throw new Error('no finite demand reaches the target');
  }
  for (let i = 0; i < 80; i++) {
    const mid = (lo + hi) / 2;
    if (oneNodeShare(p, mid) < target) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

const stream = (seed, node, side) => prng(Math.imul(seed + 1, 0x9e3779b1) ^ Math.imul(node + 1, 0x85ebca6b) ^ Math.imul(side, 0xc2b2ae35));

/**
 * One simulated year. Counts follow the cohort of devices booked in during days
 * 0-365; the run starts earlier (warm-up) and ends when the last offer of the
 * cohort has lapsed, so every device ends in exactly one class.
 * Random numbers belong to a node, so node 0 sees the same devices and seekers
 * whatever the network size (common random numbers).
 */
export function simulate(p, { nodes, requestsPerNodeYear, seed, onlyFirstNodeSupplies = false, trace = null }) {
  const { itemsPerNodeYear, usableShare, kinds, lifetimeDays, waitDays, remoteShare } = p;
  const start = -Math.max(60, 2 * (lifetimeDays + waitDays));
  const end = YEAR + lifetimeDays;
  const perDay = itemsPerNodeYear / YEAR;
  const events = [];
  const usable = new Array(nodes).fill(0);
  const booked = new Array(nodes).fill(0);
  const logSkip = Math.log(1 - usableShare);
  for (let n = 0; n < nodes; n++) {
    if (n === 0 || !onlyFirstNodeSupplies) {
      booked[n] = itemsPerNodeYear;
      const rnd = stream(seed, n, 1);
      // index i is booked in at (i + 0.5) / perDay; geometric gaps pick the usable ones
      let i = Math.ceil(start * perDay) - 1;
      const last = Math.floor(end * perDay);
      for (;;) {
        i += 1 + (usableShare >= 1 ? 0 : Math.floor(Math.log(1 - rnd()) / logSkip));
        if (i > last) break;
        const cohort = i >= 0 && i < itemsPerNodeYear;
        if (cohort) usable[n]++;
        events.push({ t: (i + 0.5) / perDay, offer: true, node: n, kind: Math.floor(rnd() * kinds), cohort });
      }
    }
    const rnd = stream(seed, n, 2);
    const rate = requestsPerNodeYear / YEAR;
    for (let t = start; rate > 0; ) {
      t += -Math.log(1 - rnd()) / rate;
      if (t > end) break;
      events.push({ t, offer: false, node: n, kind: Math.floor(rnd() * kinds), remote: rnd() < remoteShare, cohort: t >= 0 && t < YEAR });
    }
  }
  events.sort((x, y) => x.t - y.t || x.node - y.node || Number(x.offer) - Number(y.offer));

  const offers = Array.from({ length: kinds }, () => []);
  const waiting = Array.from({ length: kinds }, () => []);
  const local = new Array(nodes).fill(0);
  const remote = new Array(nodes).fill(0);
  let requests = 0;
  let requestsServed = 0;
  const take = (list, ok) => {
    const k = list.findIndex(ok);
    return k < 0 ? null : list.splice(k, 1)[0];
  };
  for (const e of events) {
    const open = offers[e.kind];
    const wait = waiting[e.kind];
    while (open.length && open[0].t + lifetimeDays <= e.t) open.shift();
    while (wait.length && wait[0].t + waitDays <= e.t) wait.shift();
    if (!e.offer && e.cohort) requests++;
    const partner = e.offer
      ? (take(wait, (r) => r.node === e.node) ?? take(wait, (r) => r.remote))
      : (take(open, (o) => o.node === e.node) ?? (e.remote ? take(open, () => true) : null));
    if (!partner) {
      if (e.offer) open.push(e);
      else if (waitDays > 0) wait.push(e);
      continue;
    }
    const [offer, request] = e.offer ? [e, partner] : [partner, e];
    offer.matched = { t: e.t, node: request.node };
    if (offer.cohort) (offer.node === request.node ? local : remote)[offer.node]++;
    if (request.cohort) requestsServed++;
  }
  if (trace) trace.push(...events.filter((e) => e.offer && e.cohort));
  const add = (xs) => xs.reduce((s, x) => s + x, 0);
  const total = { booked: add(booked), usable: add(usable), local: add(local), remote: add(remote) };
  return {
    booked: total.booked,
    unusable: total.booked - total.usable,
    matchedLocal: total.local,
    matchedRemote: total.remote,
    expired: total.usable - total.local - total.remote,
    requests,
    requestsServed,
    share: (total.local + total.remote) / total.booked,
    firstNodeShare: (local[0] + remote[0]) / booked[0],
  };
}

/** Type-7 quantile of a sorted array. */
export function quantile(sorted, q) {
  const h = (sorted.length - 1) * q;
  const i = Math.floor(h);
  return sorted[i] + (h - i) * ((sorted[i + 1] ?? sorted[i]) - sorted[i]);
}

/** Many seeds of one setting. */
export function ensemble(p, options, { seeds, firstSeed = 1 }) {
  const runs = [];
  for (let s = 0; s < seeds; s++) runs.push(simulate(p, { ...options, seed: firstSeed + s }));
  const mean = (f) => runs.reduce((x, r) => x + f(r), 0) / seeds;
  const shareMean = mean((r) => r.share);
  const sd = Math.sqrt(runs.reduce((x, r) => x + (r.share - shareMean) ** 2, 0) / (seeds - 1));
  const shares = runs.map((r) => r.share).sort((x, y) => x - y);
  const first = runs.map((r) => r.firstNodeShare).sort((x, y) => x - y);
  return { runs, seeds, mean, shareMean, standardError: sd / Math.sqrt(seeds), p05: quantile(shares, 0.05), p50: quantile(shares, 0.5), p95: quantile(shares, 0.95), firstP05: quantile(first, 0.05), firstP95: quantile(first, 0.95) };
}
