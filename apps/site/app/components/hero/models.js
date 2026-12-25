// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

// Builds every shape of the hero scene in code: the hex map and one mesh with
// all landmarks, vehicles and props. Each vertex names the bone that moves it,
// so the renderer needs a single draw call for everything that is not terrain.

import { GRID, HEX_RADIUS, hexCenter, segmentDistance, toWorld } from './map.js';
import { TERRAIN } from './terrain.js';
import { BONE, BREWERY, CABINS, CITY, COINS, GROUND, PLACES, ROAD, WHEEL } from './timeline.js';

const TAU = Math.PI * 2;
const hash = (a, b) => {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
const rgb = (hex) => [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255];
const mixRgb = (a, b, p) => a.map((v, i) => v + (b[i] - v) * p);

// Colours, chosen next to the site's teal and coral accents.
export const C = {
  cream: 0xfaf3e6, wall: 0xf3e4cc, stone: 0xe6d3b0, brick: 0xcf6f4e, roof: 0xd2603c, roofDark: 0xb14a2c,
  slate: 0x5d7f8c, teal: 0x14998c, tealDark: 0x0f766e, copper: 0xd9824a, gold: 0xf2b632, grain: 0xf0c04f,
  steel: 0xd6e0e3, glass: 0x9fd2dd, dark: 0x33474f, red: 0xd8432f, white: 0xffffff, wood: 0xb98253,
  leaf: 0x5fa878, leafDark: 0x3f8f72, field: 0xe9cf73, fieldGreen: 0x8dc06f, coral: 0xe8683f, road: 0xf1e6d0,
};

export class Mesh {
  constructor() {
    this.data = [];
    this.bone = 0;
    this.stack = [];
    this.m = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0];
  }

  /** Runs `draw` with an offset, a turn around y and a scale. */
  at(x, y, z, draw, turn = 0, size = 1) {
    const saved = this.m;
    const c = Math.cos(turn) * size;
    const s = Math.sin(turn) * size;
    const [a, b, d, e, f, g, h, i, j, tx, ty, tz] = saved;
    this.m = [
      a * c - h * s, b * c - i * s, d * c - j * s,
      e * size, f * size, g * size,
      a * s + h * c, b * s + i * c, d * s + j * c,
      a * x + e * y + h * z + tx, b * x + f * y + i * z + ty, d * x + g * y + j * z + tz,
    ];
    draw();
    this.m = saved;
  }

  vertex(p, n, color, finish) {
    const m = this.m;
    const position = [0, 1, 2].map((r) => m[r] * p[0] + m[3 + r] * p[1] + m[6 + r] * p[2] + m[9 + r]);
    const normal = [0, 1, 2].map((r) => m[r] * n[0] + m[3 + r] * n[1] + m[6 + r] * n[2]);
    const l = Math.hypot(...normal) || 1;
    this.data.push(...position, normal[0] / l, normal[1] / l, normal[2] / l, color, finish, this.bone);
  }

  /** Convex polygon, flat shaded, facing away from `inside`. */
  face(points, color, finish = 0, inside = null) {
    const [a, b, c] = points;
    const u = b.map((v, i) => v - a[i]);
    const w = c.map((v, i) => v - a[i]);
    let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    let list = points;
    if (inside && n[0] * (a[0] - inside[0]) + n[1] * (a[1] - inside[1]) + n[2] * (a[2] - inside[2]) < 0) {
      n = n.map((v) => -v);
      list = [...points].reverse();
    }
    for (let i = 1; i < list.length - 1; i += 1) for (const p of [list[0], list[i], list[i + 1]]) this.vertex(p, n, color, finish);
  }

  /** Box standing on y = 0 with chamfered edges, so that edges catch light. */
  box(w, h, d, color, { bevel = 0.012, finish = 0, y = 0, x = 0, z = 0 } = {}) {
    const half = [w / 2, h / 2, d / 2];
    const mid = [x, y + h / 2, z];
    const b = Math.min(bevel, ...half.map((v) => v * 0.45));
    const corner = (signs, axis) => signs.map((s, i) => mid[i] + s * (half[i] - (i === axis ? 0 : b)));
    const signs = [-1, 1];
    for (let axis = 0; axis < 3; axis += 1) {
      const [p, q] = [(axis + 1) % 3, (axis + 2) % 3];
      const make = (a, s, t) => {
        const out = [0, 0, 0];
        out[axis] = a;
        out[p] = s;
        out[q] = t;
        return out;
      };
      for (const a of signs) this.face([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, t]) => corner(make(a, s, t), axis)), color, finish, mid);
      for (const s of signs) for (const t of signs) {
        this.face([corner(make(-1, s, t), p), corner(make(1, s, t), p), corner(make(1, s, t), q), corner(make(-1, s, t), q)], color, finish, mid);
      }
    }
    for (const sx of signs) for (const sy of signs) for (const sz of signs) {
      this.face([0, 1, 2].map((axis) => corner([sx, sy, sz], axis)), color, finish, mid);
    }
  }

  /** Turns a [radius, y] outline around the y axis. */
  lathe(outline, color, { sides = 16, flat = false, finish = 0, phase = 0 } = {}) {
    for (let i = 0; i < outline.length - 1; i += 1) {
      const [r0, y0] = outline[i];
      const [r1, y1] = outline[i + 1];
      const slope = [y1 - y0, r0 - r1];
      const tone = Array.isArray(color) ? color[i] : color;
      for (let k = 0; k < sides; k += 1) {
        const a = phase + (k / sides) * TAU;
        const b = phase + ((k + 1) / sides) * TAU;
        const mid = (a + b) / 2;
        const p = (r, y, angle) => [Math.cos(angle) * r, y, Math.sin(angle) * r];
        const n = (angle) => (flat ? [Math.cos(mid) * slope[0], slope[1], Math.sin(mid) * slope[0]] : [Math.cos(angle) * slope[0], slope[1], Math.sin(angle) * slope[0]]);
        const corners = [[r0, y0, a], [r1, y1, a], [r1, y1, b], [r0, y0, b]];
        const triangles = [];
        if (r1 > 1e-5) triangles.push([0, 1, 2]);
        if (r0 > 1e-5) triangles.push([0, 2, 3]);
        if (r1 <= 1e-5) triangles.splice(0, triangles.length, [0, 1, 3]);
        for (const triangle of triangles) for (const c of triangle) this.vertex(p(...corners[c]), n(corners[c][2]), tone, finish);
      }
    }
  }

  ball(r, color, { y = 0, squash = 1, sides = 14, rings = 8, finish = 0 } = {}) {
    const outline = [];
    for (let i = 0; i <= rings; i += 1) {
      const a = -Math.PI / 2 + (i / rings) * Math.PI;
      outline.push([Math.max(0, Math.cos(a) * r), y + Math.sin(a) * r * squash]);
    }
    outline[0][0] = 0;
    outline[rings][0] = 0;
    this.lathe(outline, color, { sides, finish });
  }

  /** Extrudes a convex [x, y] outline along z, centred. */
  extrude(points, depth, color, { finish = 0, side = color } = {}) {
    const centre = points.reduce((sum, p) => [sum[0] + p[0] / points.length, sum[1] + p[1] / points.length, 0], [0, 0, 0]);
    for (const z of [-depth / 2, depth / 2]) this.face(points.map(([x, y]) => [x, y, z]), color, finish, centre);
    points.forEach(([x, y], i) => {
      const [u, v] = points[(i + 1) % points.length];
      this.face([[x, y, -depth / 2], [u, v, -depth / 2], [u, v, depth / 2], [x, y, depth / 2]], Array.isArray(side) ? side[i] : side, finish, centre);
    });
  }

  /** Ring in the xy plane. */
  torus(R, r, color, { segments = 48, sides = 8, finish = 0 } = {}) {
    const p = (a, b) => [Math.cos(a) * (R + Math.cos(b) * r), Math.sin(a) * (R + Math.cos(b) * r), Math.sin(b) * r];
    const n = (a, b) => [Math.cos(a) * Math.cos(b), Math.sin(a) * Math.cos(b), Math.sin(b)];
    for (let i = 0; i < segments; i += 1) for (let k = 0; k < sides; k += 1) {
      const [a, b, c, d] = [(i / segments) * TAU, ((i + 1) / segments) * TAU, (k / sides) * TAU, ((k + 1) / sides) * TAU];
      for (const [u, v] of [[a, c], [b, c], [b, d], [a, c], [b, d], [a, d]]) this.vertex(p(u, v), n(u, v), color, finish);
    }
  }

  /** Thin bar between two points. */
  bar(from, to, r, color, finish = 0) {
    const axis = to.map((v, i) => v - from[i]);
    const length = Math.hypot(...axis);
    const d = axis.map((v) => v / length);
    const helper = Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const u0 = cross(d, helper);
    const l = Math.hypot(...u0);
    const u = u0.map((v) => v / l);
    const w = cross(d, u);
    const ring = (a) => u.map((v, i) => Math.cos(a) * v + Math.sin(a) * w[i]);
    for (let k = 0; k < 6; k += 1) {
      const a = ring((k / 6) * TAU);
      const b = ring(((k + 1) / 6) * TAU);
      const p = (base, n) => base.map((v, i) => v + n[i] * r);
      for (const [base, n] of [[from, a], [from, b], [to, b], [from, a], [to, b], [to, a]]) this.vertex(p(base, n), n, color, finish);
    }
  }

  // --- small reusable pieces ---
  house(w, h, d, wall, roof, pitch = 0.6) {
    this.box(w, h, d, wall);
    const o = 0.018;
    this.extrude([[-w / 2 - o, h], [w / 2 + o, h], [0, h + w * pitch]], d + o * 2, roof);
    // windows on the long and the front side
    const rows = Math.max(1, Math.floor(h / 0.12));
    for (let row = 0; row < rows; row += 1) {
      const y = 0.05 + row * (h / rows);
      for (const s of [-1, 1]) {
        this.box(0.03, 0.045, 0.006, C.dark, { bevel: 0, x: s * w * 0.22, y, z: d / 2 });
        this.box(0.006, 0.045, 0.03, C.dark, { bevel: 0, x: (w / 2) * s, y, z: d * 0.2 });
      }
    }
  }

  tree(size, tone = C.leaf) {
    this.lathe([[0.014 * size, 0], [0.014 * size, 0.06 * size]], C.wood, { sides: 5 });
    this.lathe([[0, 0.04 * size], [0.075 * size, 0.055 * size], [0.035 * size, 0.15 * size], [0.056 * size, 0.15 * size], [0, 0.27 * size]], tone, { sides: 7, flat: true });
  }

  bush(size, tone = C.leaf) {
    this.ball(0.06 * size, tone, { y: 0.045 * size, sides: 8, rings: 5 });
  }
}

// --- places ------------------------------------------------------------------
export function munich(m) {
  // Frauenkirche: brick nave and two towers with green onion domes.
  m.at(0, 0, -0.12, () => {
    m.box(0.3, 0.34, 0.62, C.brick);
    m.extrude([[-0.17, 0.34], [0.17, 0.34], [0, 0.66]], 0.63, C.roof);
    m.at(0, 0, -0.31, () => m.lathe([[0.15, 0], [0.15, 0.34], [0, 0.56]], [C.brick, C.roof], { sides: 8, flat: true }));
    for (let i = -2; i <= 2; i += 1) for (const s of [-1, 1]) {
      m.box(0.012, 0.2, 0.04, C.cream, { bevel: 0, x: s * 0.151, y: 0.07, z: i * 0.11 });
    }
    for (const s of [-1, 1]) m.at(s * 0.125, 0, 0.33, () => {
      m.box(0.17, 0.72, 0.17, C.brick);
      for (const y of [0.24, 0.48, 0.7]) m.box(0.185, 0.022, 0.185, C.cream, { y, bevel: 0.004 });
      for (const y of [0.3, 0.53]) m.box(0.05, 0.13, 0.004, C.dark, { y, z: 0.086, bevel: 0 });
      m.lathe([[0.088, 0.72], [0.088, 0.82]], C.brick, { sides: 8, flat: true, phase: TAU / 16 });
      m.lathe([[0.1, 0.82], [0.112, 0.87], [0.098, 0.93], [0.05, 0.985], [0.026, 1.01], [0.03, 1.04], [0, 1.09]], C.tealDark, { sides: 16, finish: 0.25 });
      m.lathe([[0.007, 1.08], [0.007, 1.16]], C.gold, { sides: 5, finish: 0.4 });
      m.ball(0.017, C.gold, { y: 1.17, sides: 8, rings: 5, finish: 0.4 });
    });
    m.box(0.09, 0.16, 0.01, C.dark, { z: 0.31, bevel: 0 });
  });
  m.at(-0.5, 0, 0.1, () => m.house(0.2, 0.2, 0.28, C.cream, C.roof), 0.25);
  m.at(-0.42, 0, -0.32, () => m.house(0.2, 0.26, 0.24, 0xf6d9a8, C.roofDark), 1.45);
  m.at(-0.66, 0, -0.18, () => m.house(0.16, 0.16, 0.2, C.white, C.coral), 0.8);
  m.at(0.42, 0, -0.42, () => m.house(0.2, 0.24, 0.26, 0xf9e7c4, C.roof), 1.2);
  for (const [x, z, s] of [[-0.3, 0.4, 1], [-0.72, 0.12, 0.9], [0.18, -0.62, 1.1], [-0.2, -0.6, 0.9]]) m.at(x, 0, z, () => m.tree(s));
}

function brewery(m) {
  const [x, z] = BREWERY;
  m.at(x, GROUND, z, () => {
    m.box(0.5, 0.3, 0.36, C.brick, { z: -0.1 });
    // saw-tooth factory roof
    for (let i = 0; i < 3; i += 1) m.at(-0.167 + i * 0.167, 0.3, -0.1, () => m.extrude([[-0.083, 0], [0.083, 0], [0.083, 0.11]], 0.36, C.tealDark, { side: [C.tealDark, C.glass, C.teal] }));
    m.box(0.14, 0.2, 0.01, C.cream, { x: -0.12, z: 0.08, bevel: 0.003 });
    for (const wx of [0.06, 0.17]) m.box(0.07, 0.08, 0.008, C.glass, { x: wx, y: 0.12, z: 0.081, bevel: 0, finish: 0.3 });
    m.at(0.3, 0, -0.2, () => {
      m.lathe([[0.058, 0], [0.04, 0.88], [0.05, 0.88], [0.05, 0.94], [0, 0.94]], [C.brick, C.cream, C.cream, C.dark], { sides: 14 });
    });
    // copper kettles
    for (const [kx, kz, s] of [[0.36, 0.1, 1], [0.16, 0.2, 0.8]]) m.at(kx, 0, kz, () => {
      m.lathe([[0.1, 0], [0.108, 0.05], [0.108, 0.17], [0.07, 0.25], [0.025, 0.29], [0.02, 0.38], [0, 0.38]], C.copper, { sides: 18, finish: 0.45 });
      m.lathe([[0.112, 0.1], [0.114, 0.11], [0.112, 0.12]], C.gold, { sides: 18, finish: 0.4 });
    }, 0, s);
  }, 0, CITY);
}

export function berlin(m) {
  // Fernsehturm
  m.at(0.12, 0, -0.14, () => {
    m.lathe([[0.17, 0], [0.11, 0.05], [0.055, 0.16], [0.034, 0.85]], C.cream, { sides: 18 });
    m.ball(0.128, C.steel, { y: 0.95, sides: 22, rings: 12, finish: 0.5 });
    m.lathe([[0.129, 0.93], [0.133, 0.945], [0.129, 0.96]], C.teal, { sides: 22, finish: 0.3 });
    m.lathe([[0.03, 1.06], [0.026, 1.16], [0.017, 1.16], [0.017, 1.3], [0.01, 1.3], [0.01, 1.44], [0.005, 1.44], [0.004, 1.58], [0, 1.6]], [C.steel, C.steel, C.red, C.white, C.white, C.red, C.red, C.white], { sides: 8 });
  });
  // Brandenburg Gate
  m.at(-0.36, 0, 0.3, () => {
    m.box(0.62, 0.035, 0.24, C.stone);
    for (let i = 0; i < 6; i += 1) for (const z of [-0.07, 0.07]) m.at(-0.25 + i * 0.1, 0.035, z, () => m.lathe([[0.026, 0], [0.02, 0.02], [0.018, 0.26], [0.026, 0.28]], C.stone, { sides: 10 }));
    m.box(0.6, 0.075, 0.21, C.stone, { y: 0.31 });
    m.box(0.3, 0.06, 0.18, C.stone, { y: 0.385 });
    // quadriga
    m.box(0.11, 0.05, 0.05, C.tealDark, { y: 0.445, finish: 0.2 });
    m.at(0, 0.49, -0.02, () => m.lathe([[0.02, 0], [0.012, 0.08], [0, 0.1]], C.tealDark, { sides: 6, finish: 0.2 }));
  }, 0.12);
  const block = (x, z, w, h, d, color, turn = 0) => m.at(x, 0, z, () => {
    m.box(w, h, d, color);
    for (let y = 0.05; y < h - 0.05; y += 0.075) {
      m.box(w * 0.82, 0.032, 0.006, C.glass, { y, z: d / 2, bevel: 0, finish: 0.3 });
      m.box(0.006, 0.032, d * 0.82, C.glass, { y, x: w / 2, bevel: 0, finish: 0.3 });
    }
    m.box(w * 0.5, 0.03, d * 0.5, C.steel, { y: h });
  }, turn);
  block(0.5, 0.18, 0.2, 0.42, 0.2, C.cream, 0.2);
  block(0.52, -0.3, 0.18, 0.56, 0.18, 0xe9efee, -0.1);
  block(-0.28, -0.32, 0.24, 0.32, 0.2, 0xf4d8bd, 0.3);
  block(-0.6, -0.12, 0.17, 0.24, 0.17, C.cream, 0.1);
  for (const [x, z, s] of [[-0.74, 0.4, 1.1], [-0.02, 0.44, 1], [0.24, 0.42, 0.9], [-0.06, -0.52, 1], [0.76, 0, 1]]) m.at(x, 0, z, () => m.tree(s, C.leafDark));
}

export function vienna(m) {
  // Stephansdom: steep patterned roof and the tall south tower.
  m.at(-0.34, 0, 0.02, () => {
    m.box(0.28, 0.27, 0.56, C.stone);
    const [low, high] = [0.27, 0.66];
    m.extrude([[-0.16, low], [0.16, low], [0, high]], 0.56, C.stone, { side: C.slate });
    // coloured roof tiles
    for (const s of [-1, 1]) for (let i = 0; i < 7; i += 1) for (let k = 0; k < 4; k += 1) {
      const point = (u, v) => [s * (0.162 * (1 - v) + 0.003), low + (high - low) * v + 0.004, -0.26 + u * 0.52];
      const [u, v] = [(i + (k % 2 ? 0.5 : 0)) / 7, k / 4.6 + 0.03];
      if (u + 0.13 > 1.01) continue;
      m.face([point(u, v + 0.09), point(u + 0.065, v), point(u + 0.13, v + 0.09), point(u + 0.065, v + 0.18)], [C.gold, C.teal, C.cream, C.teal][k], 0.15, [0, 0.3, 0]);
    }
    m.at(0.19, 0, 0.08, () => {
      m.box(0.15, 0.5, 0.15, C.stone);
      m.lathe([[0.09, 0.5], [0.075, 0.68], [0.082, 0.69], [0.05, 0.8], [0.012, 1.16], [0, 1.2]], C.stone, { sides: 8, flat: true, phase: TAU / 16 });
      for (const [px, pz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) m.at(px * 0.065, 0.5, pz * 0.065, () => m.lathe([[0.018, 0], [0.014, 0.08], [0, 0.16]], C.stone, { sides: 5, flat: true }));
      m.ball(0.016, C.gold, { y: 1.21, sides: 8, rings: 5, finish: 0.4 });
    });
    for (const s of [-1, 1]) m.at(s * 0.1, 0, 0.29, () => m.lathe([[0.04, 0], [0.04, 0.4], [0, 0.56]], C.stone, { sides: 8, flat: true }));
  }, 0.1);
  m.at(-0.72, 0, -0.26, () => m.house(0.2, 0.24, 0.26, 0xf9e0b0, C.slate), 0.4);
  m.at(-0.08, 0, -0.46, () => m.house(0.2, 0.26, 0.3, C.cream, C.roof), 1.35);
  m.at(-0.74, 0, 0.26, () => m.house(0.17, 0.18, 0.2, C.white, C.roofDark), 1.1);
  for (const [x, z, s] of [[0.1, 0.46, 1], [-0.1, 0.52, 0.85], [0.85, 0.35, 1.1], [0.3, -0.52, 1.1], [0.95, -0.3, 0.9]]) m.at(x, 0, z, () => m.tree(s));
}

function ferrisWheel(m) {
  // supports stay put; the wheel and its upright cabins move
  m.bone = BONE.fixed;
  m.at(WHEEL.x, 0, WHEEL.z, () => {
    for (const s of [-1, 1]) {
      for (const foot of [-0.45, 0.45]) m.bar([foot, GROUND, s * 0.2], [0, WHEEL.y, s * 0.1], 0.028, C.white);
      m.box(1.06, 0.04, 0.08, C.slate, { y: GROUND, z: s * 0.2 });
    }
    m.bar([0, WHEEL.y, -0.14], [0, WHEEL.y, 0.14], 0.06, C.coral);
  }, WHEEL.turn);
  m.bone = BONE.wheel;
  for (const z of [-0.065, 0.065]) m.at(0, 0, z, () => {
    m.torus(WHEEL.radius, 0.022, C.coral, { segments: 40, sides: 6 });
    m.torus(WHEEL.radius * 0.62, 0.011, C.coral, { segments: 30, sides: 5 });
    for (let i = 0; i < CABINS; i += 1) {
      const a = (i / CABINS) * TAU;
      m.bar([0, 0, 0], [Math.cos(a) * WHEEL.radius, Math.sin(a) * WHEEL.radius, 0], 0.009, C.white);
    }
  });
  for (let i = 0; i < CABINS; i += 1) {
    m.bone = BONE.cabin + i;
    m.box(0.21, 0.13, 0.17, C.red, { y: -0.18 });
    m.box(0.216, 0.055, 0.13, C.glass, { y: -0.135, bevel: 0, finish: 0.3 });
    m.box(0.225, 0.025, 0.185, C.cream, { y: -0.052, bevel: 0.005 });
  }
}

function farm(m) {
  // red barn with a gambrel roof
  m.at(-0.12, 0, -0.16, () => {
    m.box(0.46, 0.25, 0.5, C.red);
    m.extrude([[-0.23, 0.25], [0.23, 0.25], [0.17, 0.42], [0, 0.52], [-0.17, 0.42]], 0.5, C.red);
    for (const s of [-1, 1]) {
      m.face([[s * 0.26, 0.225, -0.28], [s * 0.26, 0.225, 0.28], [s * 0.178, 0.435, 0.28], [s * 0.178, 0.435, -0.28]], C.dark, 0, [0, 0.2, 0]);
      m.face([[s * 0.178, 0.435, -0.28], [s * 0.178, 0.435, 0.28], [0, 0.545, 0.28], [0, 0.545, -0.28]], 0x466069, 0, [0, 0.2, 0]);
    }
    m.box(0.2, 0.2, 0.012, C.white, { z: 0.252, bevel: 0.003 });
    m.box(0.17, 0.175, 0.012, C.red, { z: 0.256, bevel: 0.003 });
    m.bar([-0.08, 0.01, 0.266], [0.08, 0.17, 0.266], 0.007, C.white);
    m.bar([0.08, 0.01, 0.266], [-0.08, 0.17, 0.266], 0.007, C.white);
    m.box(0.08, 0.07, 0.012, C.white, { z: 0.252, y: 0.32, bevel: 0.003 });
  }, 0.2);
  m.at(0.28, 0, -0.34, () => {
    m.lathe([[0.1, 0], [0.1, 0.5]], C.steel, { sides: 18, finish: 0.25 });
    for (const y of [0.12, 0.24, 0.36, 0.48]) m.lathe([[0.1, y], [0.105, y + 0.008], [0.1, y + 0.016]], C.slate, { sides: 18 });
    m.lathe([[0.105, 0.5], [0.08, 0.57], [0, 0.61]], C.teal, { sides: 18, finish: 0.3 });
  });
  // field rows
  for (let i = 0; i < 6; i += 1) m.box(0.5, 0.03 + (i % 2) * 0.02, 0.05, i % 2 ? C.field : C.fieldGreen, { x: -0.52, y: 0, z: 0.22 + i * 0.062, bevel: 0.01 });
  // cows
  for (const [x, z, turn] of [[0.36, 0.2, 0.5], [0.2, 0.42, -0.9]]) m.at(x, 0, z, () => {
    m.box(0.07, 0.065, 0.13, C.white, { y: 0.045 });
    m.box(0.072, 0.03, 0.045, C.dark, { y: 0.075, z: -0.02, bevel: 0.004 });
    m.box(0.045, 0.045, 0.05, C.white, { y: 0.085, z: 0.085 });
    m.box(0.035, 0.022, 0.02, 0xf0b7a2, { y: 0.085, z: 0.112, bevel: 0.004 });
    for (const lx of [-0.022, 0.022]) for (const lz of [-0.045, 0.045]) m.box(0.016, 0.05, 0.016, C.dark, { x: lx, z: lz, bevel: 0 });
  }, turn);
  for (const [x, z, s] of [[-0.6, -0.3, 1.2], [-0.52, -0.52, 1], [0.05, -0.62, 1.1], [0.56, -0.2, 1]]) m.at(x, 0, z, () => m.tree(s, C.leafDark));
}

function tractor(m) {
  m.bone = BONE.tractor;
  const wheel = (x, z, r, w) => {
    const steps = 14;
    const ring = [...Array(steps)].map((_, i) => [Math.cos((i / steps) * TAU) * r, r + Math.sin((i / steps) * TAU) * r]);
    m.at(x, 0, z, () => {
      m.extrude(ring, w, C.dark);
      m.at(0, r * 0.45, 0, () => m.extrude(ring.map(([a, b]) => [a * 0.55, b * 0.55]), w * 1.15, C.gold));
    }, Math.PI / 2);
  };
  m.box(0.12, 0.09, 0.2, C.teal, { y: 0.07, z: 0.1, finish: 0.2 });
  m.box(0.13, 0.05, 0.12, C.teal, { y: 0.07, z: -0.03 });
  m.box(0.12, 0.1, 0.1, C.glass, { y: 0.12, z: -0.03, finish: 0.35 });
  m.box(0.14, 0.018, 0.13, C.cream, { y: 0.22, z: -0.03 });
  m.at(0.035, 0.15, 0.15, () => m.lathe([[0.009, 0], [0.009, 0.08], [0, 0.08]], C.dark, { sides: 6 }));
  for (const s of [-1, 1]) {
    wheel(s * 0.085, -0.04, 0.075, 0.04);
    wheel(s * 0.075, 0.15, 0.045, 0.03);
    wheel(s * 0.12, -0.36, 0.05, 0.03);
  }
  m.box(0.02, 0.02, 0.16, C.dark, { y: 0.07, z: -0.16, bevel: 0 });
  m.box(0.25, 0.03, 0.32, C.wood, { y: 0.1, z: -0.36 });
  for (const s of [-1, 1]) m.box(0.015, 0.05, 0.32, C.wood, { y: 0.13, x: s * 0.118, z: -0.36, bevel: 0.003 });
}

function props(m) {
  // the batch: an open crate heaped with grain
  m.bone = BONE.crate;
  m.box(0.38, 0.05, 0.38, C.wood);
  for (const s of [-1, 1]) for (const y of [0.055, 0.135]) {
    m.box(0.4, 0.07, 0.025, C.coral, { y, z: s * 0.19, bevel: 0.006 });
    m.box(0.025, 0.07, 0.4, C.coral, { y, x: s * 0.19, bevel: 0.006 });
  }
  for (const x of [-1, 1]) for (const z of [-1, 1]) m.box(0.045, 0.24, 0.045, C.cream, { x: x * 0.19, z: z * 0.19, bevel: 0.006 });
  m.at(0, 0.17, 0, () => m.lathe([[0.235, 0], [0.16, 0.07], [0.07, 0.125], [0, 0.14]], C.grain, { sides: 9, flat: true, phase: 0.4 }));
  for (let i = 0; i < 16; i += 1) {
    const a = i * 2.4;
    const r = 0.035 + (i / 16) * 0.12;
    m.at(Math.cos(a) * r, 0.3 - r * 0.72, Math.sin(a) * r, () => m.ball(0.022, i % 3 ? C.gold : 0xffdf8a, { sides: 6, rings: 4 }));
  }
  m.bone = BONE.ringA;
  m.torus(0.46, 0.013, C.coral, { segments: 64, finish: 0.75 });
  m.at(0.46, 0, 0, () => m.ball(0.035, C.coral, { finish: 0.75 }));
  m.bone = BONE.ringB;
  m.torus(0.46, 0.008, C.teal, { segments: 64, finish: 0.75 });
  m.at(-0.46, 0, 0, () => m.ball(0.028, C.teal, { finish: 0.75 }));

  for (let i = 0; i < COINS; i += 1) {
    m.bone = BONE.coin + i;
    m.lathe([[0, -0.018], [0.11, -0.018], [0.12, -0.01], [0.12, 0.01], [0.11, 0.018], [0.09, 0.018], [0.086, 0.01], [0, 0.01]], C.gold, { sides: 24, finish: 0.5 });
  }
  for (let i = 0; i < 3; i += 1) {
    m.bone = BONE.steam + i;
    m.ball(0.08, C.white, { finish: 0.62, sides: 10, rings: 7 });
  }
  for (let i = 0; i < 2; i += 1) {
    m.bone = BONE.cloud + i;
    for (const [x, y, z, r] of [[0, 0, 0, 0.3], [0.32, -0.05, 0.05, 0.22], [-0.33, -0.04, -0.02, 0.24], [0.1, 0.05, 0.18, 0.2], [-0.12, 0.02, -0.2, 0.19], [0.55, -0.09, 0, 0.13], [-0.56, -0.08, 0.04, 0.14]]) {
      m.at(x, y, z, () => m.ball(r, C.white, { squash: 0.78, sides: 14, rings: 9, finish: 0.58 }));
    }
  }
}

// --- terrain -----------------------------------------------------------------
// Stylised relief: ridge lines at the real position of each range, not survey data.
const RIDGES = [
  [[6.8, 46.3], [9.2, 46.3], 1.0, 0.85], [[9.2, 46.3], [12.6, 46.35], 0.8, 0.75], [[12.6, 46.35], [15.2, 46.75], 0.7, 0.7],
  [[18.4, 49.25], [21.2, 49.2], 0.8, 0.6], [[15.3, 50.8], [17.2, 50.15], 0.4, 0.4], [[12.4, 50.35], [13.6, 50.7], 0.32, 0.35],
  [[12.7, 49.3], [14.0, 48.75], 0.34, 0.4], [[7.9, 47.8], [8.3, 48.7], 0.36, 0.35], [[10.3, 51.75], [10.9, 51.7], 0.34, 0.35], [[6.9, 47.4], [7.1, 48.2], 0.34, 0.35],
].map(([a, b, height, width]) => ({ a: toWorld(...a), b: toWorld(...b), height, width }));

const TINT = {
  a: 0xbfdfa6, b: 0xa5d6b4, c: 0xd0e29f, d: 0xe0dd9b, e: 0xb2dbb0, f: 0xd3e2a6, g: 0xadd69c, h: 0xa9d59d,
  i: 0xcfe5b2, j: 0xd6df8f, k: 0xa9dbbd, l: 0xcbe19c, m: 0xa7d8ae, n: 0xc3dd98,
};
const FLAT = [[PLACES.munich, 1.25], [BREWERY, 0.95], [PLACES.farm, 1.15], [PLACES.berlin, 1.35], [PLACES.vienna, 1.55]];

const roadPoints = [...Array(13)].map((_, i) => {
  const u = i / 12;
  const v = 1 - u;
  const w = [v * v * v, 3 * v * v * u, 3 * v * u * u, u * u * u];
  return [0, 1].map((axis) => ROAD.reduce((sum, p, k) => sum + p[axis] * w[k], 0));
});
const roadDistance = (x, z) => Math.min(...roadPoints.slice(1).map((p, i) => segmentDistance(x, z, roadPoints[i], p)));

/** Per hex: x, z, top, bottom, r, g, b, gloss, stiffness (0 bends with waves). */
function buildHexes(m) {
  const out = [];
  for (let row = 0; row < GRID.rows; row += 1) for (let col = 0; col < GRID.cols; col += 1) {
    const cell = TERRAIN[row][col];
    if (cell === '.') continue;
    const [x, z] = hexCenter(col, row);
    const n = hash(col, row);
    const patch = Math.sin(x * 1.9 + 1) * Math.sin(z * 1.6 + 2.2) + Math.sin(x * 0.9 - z * 1.3);
    const near = Math.min(...FLAT.map(([[px, pz], r]) => (Math.hypot(x - px, z - pz) - r) / 0.45));
    const onRoad = roadDistance(x, z);
    const free = Math.min(1, Math.max(0, Math.min(near, (onRoad - 0.34) / 0.3)));
    const relief = RIDGES.reduce((sum, r) => Math.max(sum, r.height * Math.max(0, 1 - segmentDistance(x, z, r.a, r.b) / r.width) ** 1.25), 0);
    let top = GROUND + (relief * 0.3 + n * 0.05) * free;
    const peak = relief * free * (0.75 + n * 0.45);
    let color = mixRgb(rgb(TINT[cell] ?? 0xd3e6c5), rgb(0xffffff), n * 0.12);
    let gloss = 0;
    if (cell === '~') {
      top = 0.07;
      color = mixRgb(rgb(0x4fb6c4), rgb(0x78cbd3), n);
      gloss = 0.35;
    } else if (peak > 0.16) {
      color = mixRgb(color, rgb(0x9db3a4), 0.55);
      const rock = n > 0.5 ? 0x8fa5a6 : 0x9db1af;
      const cap = peak > 0.42 ? C.white : rock;
      m.bone = BONE.fixed;
      m.at(x, top - 0.01, z, () => {
        m.lathe([[0.235, 0], [0.13, peak * 0.5], [0.105, peak * 0.56], [0, peak]], [rock, rock, cap], { sides: 6, flat: true, phase: n * TAU });
        if (n > 0.4) m.at(0.1, 0, 0.07, () => m.lathe([[0.14, 0], [0.06, peak * 0.42], [0, peak * 0.62]], [rock, cap], { sides: 5, flat: true, phase: n * 9 }));
      });
    } else if (free < 0.02) color = onRoad < 0.2 ? rgb(C.road) : mixRgb(color, rgb(0xf3ead0), 0.6);
    else if (free > 0.6 && patch + n * 0.8 > 0.85) {
      color = mixRgb(rgb(0x7dbd8a), rgb(0x93c998), n);
      const trees = n > 0.35 ? 2 : 1;
      m.bone = BONE.fixed;
      for (let i = 0; i < trees; i += 1) {
        const a = hash(row, col + i * 7) * TAU;
        m.at(x + Math.cos(a) * 0.1 * i, top, z + Math.sin(a) * 0.1, () => m.tree(1.0 + hash(col + i, row) * 0.55, n > 0.6 ? C.leafDark : C.leaf));
      }
    }
    const edge = Math.max(0, 1 - (Math.abs(x / 6.7) ** 2.8 + Math.abs(z / 6.2) ** 2.8));
    out.push(x, z, top, -(0.3 + edge * 1.7 + hash(row, col) * 0.3), ...color.map((v) => v / 255), gloss, 1 - free);
  }
  return new Float32Array(out);
}

/** A few villages, so the three cities sit in a wider network. */
function villages(m) {
  m.bone = BONE.fixed;
  const list = [[14.42, 50.08], [8.7, 50.1], [9.99, 53.4], [19.0, 51.9], [16.9, 52.4], [6.9, 51.3], [19.05, 47.6]];
  list.forEach(([lon, lat], k) => {
    const [x, z] = toWorld(lon, lat);
    for (let i = 0; i < 3; i += 1) {
      const a = (i / 3) * TAU + k;
      m.at(x + Math.cos(a) * 0.19, GROUND + 0.02, z + Math.sin(a) * 0.19, () => m.house(0.15, 0.13 + 0.05 * i, 0.19, [C.cream, C.white, C.wall][i], [C.roof, C.teal, C.roofDark][(i + k) % 3]), a * 2);
    }
  });
}

/** One hex prism: position (y 0 = bottom, 1 = bevel foot, 2 = top) and normal. */
export function buildPrism() {
  const out = [];
  const corner = (i, r) => [Math.sin((i / 6) * TAU) * r, Math.cos((i / 6) * TAU) * r];
  const [R, inner] = [HEX_RADIUS, HEX_RADIUS * 0.88];
  for (let i = 0; i < 6; i += 1) {
    const [a, b, c, d] = [corner(i, R), corner(i + 1, R), corner(i, inner), corner(i + 1, inner)];
    const n = corner(i + 0.5, 1);
    const push = (list, normal) => {
      for (const [[x, z], level] of list) out.push(x, level, z, ...normal);
    };
    push([[[0, 0], 2], [c, 2], [d, 2]], [0, 1, 0]);
    push([[c, 2], [a, 1], [b, 1], [c, 2], [b, 1], [d, 2]], [n[0] * 0.75, 0.66, n[1] * 0.75]);
    push([[a, 1], [a, 0], [b, 0], [a, 1], [b, 0], [b, 1]], [n[0], 0, n[1]]);
  }
  return new Float32Array(out);
}

/** The three bids as tubes: position, normal, position along the arc, arc id. */
function buildArcs() {
  const goal = [BREWERY[0], GROUND + 2.35, BREWERY[1] + 0.1];
  const arcs = [
    [[PLACES.vienna[0] - 0.2, GROUND + 2.0, PLACES.vienna[1] + 0.15], 2.8, 0.065],
    [[PLACES.berlin[0] + 0.18, GROUND + 2.45, PLACES.berlin[1] - 0.2], 2.9, 0.065],
    [[PLACES.farm[0] - 0.1, GROUND + 1.0, PLACES.farm[1] - 0.15], 2.4, 0.075],
  ];
  const out = [];
  arcs.forEach(([from, peak, r], id) => {
    const at = (u) => {
      const v = 1 - u;
      const mid = [(from[0] + goal[0]) / 2, peak * 1.55, (from[2] + goal[2]) / 2];
      return from.map((p, i) => v * v * p + 2 * v * u * mid[i] + u * u * goal[i]);
    };
    const frame = (u) => {
      const [p, q] = [at(Math.max(0, u - 0.01)), at(Math.min(1, u + 0.01))];
      const d = q.map((v, i) => v - p[i]);
      const l = Math.hypot(...d);
      const t = d.map((v) => v / l);
      const s = [-t[2], 0, t[0]];
      const sl = Math.hypot(...s);
      const side = s.map((v) => v / sl);
      const up = [side[1] * t[2] - side[2] * t[1], side[2] * t[0] - side[0] * t[2], side[0] * t[1] - side[1] * t[0]];
      return { p: at(u), side, up };
    };
    const [steps, sides] = [56, 7];
    const ring = (u, k) => {
      const f = frame(u);
      const a = (k / sides) * TAU;
      const n = f.side.map((v, i) => Math.cos(a) * v + Math.sin(a) * f.up[i]);
      return [...f.p.map((v, i) => v + n[i] * r), ...n, u, id];
    };
    for (let i = 0; i < steps; i += 1) for (let k = 0; k < sides; k += 1) {
      const [u, v] = [i / steps, (i + 1) / steps];
      for (const [a, b] of [[u, k], [v, k], [v, k + 1], [u, k], [v, k + 1], [u, k + 1]]) out.push(...ring(a, b));
    }
  });
  return new Float32Array(out);
}

/** 24 bytes per vertex: 3 floats position, 4 bytes normal, 4 bytes colour,
 *  1 byte finish, 1 byte bone, 2 bytes padding. */
export function pack(data) {
  const count = data.length / 9;
  const buffer = new ArrayBuffer(count * 24);
  const [floats, signed, bytes] = [new Float32Array(buffer), new Int8Array(buffer), new Uint8Array(buffer)];
  for (let i = 0; i < count; i += 1) {
    const s = i * 9;
    floats.set(data.slice(s, s + 3), i * 6);
    for (let k = 0; k < 3; k += 1) signed[i * 24 + 12 + k] = Math.round(data[s + 3 + k] * 127);
    bytes.set([...rgb(data[s + 6]), 255], i * 24 + 16);
    bytes[i * 24 + 20] = Math.round(data[s + 7] * 255);
    bytes[i * 24 + 21] = data[s + 8];
  }
  return { buffer, count };
}

export function buildScene() {
  const m = new Mesh();
  const hexes = buildHexes(m);
  for (const [bone, draw] of [[BONE.munich, munich], [BONE.berlin, berlin], [BONE.vienna, vienna], [BONE.farm, farm], [BONE.fixed, brewery]]) {
    m.bone = bone;
    draw(m);
  }
  villages(m);
  ferrisWheel(m);
  tractor(m);
  props(m);
  return { hexes, prism: buildPrism(), arcs: buildArcs(), models: pack(m.data) };
}
