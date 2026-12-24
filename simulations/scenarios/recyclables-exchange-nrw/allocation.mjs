// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT
//
// The two allocators of this scenario. Both work on whole lots and integer
// costs, so the result does not depend on floating-point ties.

/** Split `total` whole units over `weights` (largest remainder, index breaks ties). */
export function apportion(total, weights) {
  const all = weights.reduce((a, b) => a + b, 0);
  const exact = weights.map((w) => (total * w) / all);
  const out = exact.map(Math.floor);
  const rest = total - out.reduce((a, b) => a + b, 0);
  exact
    .map((x, i) => [x - out[i], i])
    .sort((a, b) => b[0] - a[0] || a[1] - b[1])
    .slice(0, rest)
    .forEach(([, i]) => out[i]++);
  return out;
}

export function shuffle(list, random) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

/**
 * Decentralised market: buyers act one lot at a time in the given order; each
 * takes the open lot that is cheapest for it. cost[i][j] is an integer,
 * tie[i][j] decides between exactly equal costs. Returns flow[i][j] in lots.
 */
export function sequentialMarket(supply, buyerOrder, cost, tie) {
  const n = supply.length;
  const left = supply.slice();
  const flow = supply.map(() => new Array(n).fill(0));
  const ranking = supply.map((_, j) =>
    supply.map((_, i) => i).sort((a, b) => cost[a][j] - cost[b][j] || tie[a][j] - tie[b][j] || a - b));
  const next = new Array(n).fill(0);
  for (const j of buyerOrder) {
    while (next[j] < n && left[ranking[j][next[j]]] === 0) next[j]++;
    if (next[j] === n) break; // nothing left to buy
    const i = ranking[j][next[j]];
    left[i]--;
    flow[i][j]++;
  }
  return flow;
}

/**
 * Exact minimum-cost transport of min(supply, demand) lots: successive shortest
 * paths with node potentials. Costs must be non-negative integers.
 */
export function minCostFlow(supply, demand, cost) {
  const n = supply.length;
  const m = demand.length;
  const s = supply.slice();
  const d = demand.slice();
  const flow = supply.map(() => new Array(m).fill(0));
  const pot = new Array(n + m).fill(0);
  let open = Math.min(s.reduce((a, b) => a + b, 0), d.reduce((a, b) => a + b, 0));
  while (open > 0) {
    const dist = new Array(n + m).fill(Infinity);
    const from = new Array(n + m).fill(-1);
    const done = new Array(n + m).fill(false);
    for (let i = 0; i < n; i++) if (s[i] > 0) dist[i] = -pot[i];
    for (;;) {
      let v = -1;
      for (let k = 0; k < n + m; k++) if (!done[k] && dist[k] < Infinity && (v < 0 || dist[k] < dist[v])) v = k;
      if (v < 0) break;
      done[v] = true;
      if (v < n) {
        for (let j = 0; j < m; j++) {
          const nd = dist[v] + cost[v][j] + pot[v] - pot[n + j];
          if (nd < dist[n + j]) { dist[n + j] = nd; from[n + j] = v; }
        }
      } else {
        for (let i = 0; i < n; i++) {
          if (flow[i][v - n] === 0) continue;
          const nd = dist[v] - cost[i][v - n] + pot[v] - pot[i];
          if (nd < dist[i]) { dist[i] = nd; from[i] = v; }
        }
      }
    }
    for (let k = 0; k < n + m; k++) if (dist[k] < Infinity) pot[k] += dist[k];
    let end = -1;
    for (let j = 0; j < m; j++) if (d[j] > 0 && dist[n + j] < Infinity && (end < 0 || pot[n + j] < pot[n + end])) end = j;
    let step = d[end];
    let v = n + end;
    while (from[v] >= 0) {
      if (v < n) step = Math.min(step, flow[v][from[v] - n]);
      v = from[v];
    }
    step = Math.min(step, s[v]);
    s[v] -= step;
    d[end] -= step;
    open -= step;
    v = n + end;
    while (from[v] >= 0) {
      if (v >= n) flow[from[v]][v - n] += step;
      else flow[v][from[v] - n] -= step;
      v = from[v];
    }
  }
  return flow;
}
