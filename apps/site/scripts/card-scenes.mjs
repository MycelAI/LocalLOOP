// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

// Small scenes for the cards of the introducing pages, one subject per card.
// They use the hexes, colours, buildings and light of the model island and are
// only drawn by scripts/render-hero-still.mjs, so no page has to load them.

import { berlin, buildPrism, C, Mesh, munich, pack, vienna } from '../app/components/hero/models.js';
import { HEX_RADIUS } from '../app/components/hero/map.js';

const TAU = Math.PI * 2;
const G = 0.22;
const STEP_X = Math.sqrt(3) * HEX_RADIUS;
const STEP_Z = 1.5 * HEX_RADIUS;
const PAVED = [0xf3ead6, 0xece0c8, 0xf7f0e1];
const GRASS = [0xbfdfa6, 0xb2dbb0, 0xc9e2a4];
const MINT = [0xcfe8df, 0xc2e2d8, 0xdaeee6];

const noise = (a, b) => {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
const channels = (hex) => [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255].map((v) => v / 255);

class Diorama extends Mesh {
  constructor() {
    super();
    this.hexes = [];
  }

  /** A hexagonal tile of `rings` rings; `paint` returns a colour list, a colour or [colour, height]. */
  tile(rings, paint = () => GRASS, { x: cx = 0, z: cz = 0, top = G, depth = 0.42 } = {}) {
    for (let r = -rings; r <= rings; r += 1) for (let q = Math.max(-rings, -r - rings); q <= Math.min(rings, -r + rings); q += 1) {
      const [x, z] = [STEP_X * (q + r / 2), STEP_Z * r];
      const n = noise(q + cx * 3, r + cz * 5);
      const picked = paint(x, z, n);
      const [tone, lift] = Array.isArray(picked) && picked.length === 2 ? picked : [picked, 0];
      const color = Array.isArray(tone) ? tone[Math.floor(n * tone.length)] : tone;
      this.hexes.push(cx + x, cz + z, top + lift + n * 0.018, top - depth - noise(r, q) * 0.12, ...channels(color), 0, 1);
    }
  }

  /** Turns what `draw` adds around the x axis (tip) and the z axis (roll). */
  lean(tip, roll, draw) {
    const saved = this.m;
    const col = (i) => saved.slice(i * 3, i * 3 + 3);
    let [a, b, c] = [col(0), col(1), col(2)];
    const turn = (u, v, angle) => [u.map((k, i) => Math.cos(angle) * k + Math.sin(angle) * v[i]), v.map((k, i) => Math.cos(angle) * k - Math.sin(angle) * u[i])];
    [b, c] = turn(b, c, tip);
    [a, b] = turn(a, b, roll);
    this.m = [...a, ...b, ...c, ...saved.slice(9)];
    draw();
    this.m = saved;
  }

  /** A disc whose flat side faces the viewer (z axis). */
  disc(r, depth, color, options = {}) {
    this.lean(Math.PI / 2, 0, () => this.lathe([[0, -depth / 2], [r, -depth / 2], [r, depth / 2], [0, depth / 2]], color, { sides: 32, ...options }));
  }

  /** Rounded line through points. */
  tube(points, r, color, finish = 0) {
    for (let i = 1; i < points.length; i += 1) this.bar(points[i - 1], points[i], r, color, finish);
    for (const p of points) this.at(...p, () => this.ball(r, color, { sides: 6, rings: 4, finish }));
  }

  /** An arc between two points, with a parcel on its way. */
  arc(from, to, height, color) {
    const at = (u) => from.map((v, i) => v + (to[i] - v) * u + (i === 1 ? Math.sin(u * Math.PI) * height : 0));
    this.tube([...Array(25)].map((_, i) => at(i / 24)), 0.03, color, 0.72);
    this.at(...at(0.5), () => this.box(0.2, 0.2, 0.2, C.gold, { y: -0.1, bevel: 0.03, finish: 0.2 }), 0.5);
  }

  person(color, { helmet = false } = {}) {
    this.lathe([[0, 0], [0.12, 0], [0.135, 0.06], [0.085, 0.34], [0, 0.4]], color, { sides: 18 });
    this.ball(0.09, 0xf0c39d, { y: 0.46 });
    if (helmet) this.lathe([[0.115, 0.48], [0.1, 0.5], [0.085, 0.56], [0, 0.59]], C.gold, { sides: 18, finish: 0.2 });
  }

  /** An ID tag, standing on its lower edge: a hole, a title, lines and a code field. */
  tag(size = 1) {
    this.at(0, 0, 0, () => {
      this.extrude([[-0.42, 0], [0.42, 0], [0.42, 1.02], [0.2, 1.28], [-0.2, 1.28], [-0.42, 1.02]], 0.07, C.cream);
      this.at(0, 1.08, 0.036, () => this.torus(0.075, 0.024, C.coral, { segments: 24 }));
      this.at(0, 1.08, 0.036, () => this.disc(0.06, 0.012, C.dark));
      this.box(0.62, 0.1, 0.02, C.teal, { y: 0.83, z: 0.04, bevel: 0.004 });
      for (const [y, w] of [[0.69, 0.62], [0.58, 0.44]]) this.box(w, 0.045, 0.016, C.slate, { y, x: (w - 0.62) / 2, z: 0.04, bevel: 0.003 });
      // a code field; the pattern is decoration and holds no data
      for (let i = 0; i < 6; i += 1) for (let k = 0; k < 6; k += 1) {
        const corner = (i < 2 || i > 3) && (k < 2 || k > 3) && !(i > 3 && k < 2);
        if (corner || noise(i * 3, k + 2) > 0.5) this.box(0.066, 0.066, 0.014, C.dark, { x: -0.275 + i * 0.07, y: 0.08 + k * 0.07, z: 0.04, bevel: 0 });
      }
      this.at(0.23, 0.19, 0.042, () => this.disc(0.085, 0.02, C.coral));
    }, 0, size);
  }

  wheel(x, z, r, w = 0.12) {
    this.at(x, r, z, () => {
      this.disc(r, w, C.dark);
      this.disc(r * 0.5, w * 1.12, C.steel);
    });
  }

  /** A truck along the x axis, front to the right. */
  truck(body = C.teal) {
    this.box(1.5, 0.08, 0.46, C.dark, { y: 0.14 });
    this.box(0.4, 0.5, 0.5, body, { x: 0.58, y: 0.2, bevel: 0.05, finish: 0.2 });
    this.box(0.03, 0.2, 0.4, C.glass, { x: 0.78, y: 0.42, bevel: 0.004, finish: 0.4 });
    for (const s of [-1, 1]) this.box(0.22, 0.18, 0.02, C.glass, { x: 0.62, y: 0.44, z: s * 0.25, bevel: 0.003, finish: 0.4 });
    for (const s of [-1, 1]) this.box(0.02, 0.06, 0.1, 0xffe9a8, { x: 0.79, y: 0.25, z: s * 0.16, bevel: 0.003, finish: 0.6 });
    for (const x of [0.55, -0.2, -0.52]) for (const s of [-1, 1]) this.wheel(x, s * 0.23, 0.13);
  }

  /** Open box for loose material, long side along x. */
  skip(w, h, d, color) {
    this.box(w, 0.05, d, color);
    for (const s of [-1, 1]) {
      this.box(w, h, 0.05, color, { z: s * (d / 2 - 0.025) });
      this.box(0.05, h, d, color, { x: s * (w / 2 - 0.025) });
      this.box(w + 0.05, 0.05, 0.08, color, { y: h - 0.03, z: s * (d / 2 - 0.02) });
      for (const x of [-0.28, 0, 0.28]) this.box(0.05, h * 0.86, 0.03, color, { x: x * w, z: s * (d / 2 + 0.01), y: 0.02 });
    }
  }

  bale(tone, strap) {
    this.box(0.52, 0.42, 0.42, tone, { bevel: 0.05 });
    for (let i = 0; i < 26; i += 1) {
      const [u, v] = [noise(i, 1) - 0.5, noise(i, 2)];
      this.box(0.1, 0.05, 0.02, i % 3 ? tone : C.white, { x: u * 0.42, y: 0.03 + v * 0.32, z: 0.206, bevel: 0.004 });
    }
    for (const x of [-0.14, 0.14]) this.box(0.03, 0.436, 0.436, strap, { x, y: -0.006, bevel: 0.004 });
  }

  bottle(tone, cap) {
    this.lathe([[0, 0], [0.066, 0], [0.074, 0.03], [0.074, 0.13], [0.066, 0.15], [0.074, 0.17], [0.074, 0.27], [0.03, 0.36], [0.028, 0.39]], tone, { sides: 14, finish: 0.42 });
    this.lathe([[0.036, 0.385], [0.036, 0.43], [0, 0.43]], cap, { sides: 12 });
  }

  coin(r, tone = C.gold, finish = 0.45) {
    this.disc(r, r * 0.2, tone, { finish });
    for (const s of [-1, 1]) {
      this.at(0, 0, s * r * 0.1, () => this.torus(r * 0.88, r * 0.07, tone, { segments: 36, finish }));
      for (const x of [-0.27, 0.27]) this.at(x * r, 0, s * r * 0.1, () => this.torus(r * 0.25, r * 0.06, tone, { segments: 24, finish }));
    }
  }

  server(h = 0.7) {
    this.box(0.42, h, 0.4, C.dark, { bevel: 0.03 });
    for (let y = 0.07; y < h - 0.12; y += 0.16) {
      this.box(0.34, 0.11, 0.02, 0x4a626c, { y, z: 0.2, bevel: 0.006 });
      this.at(-0.11, y + 0.055, 0.214, () => this.ball(0.02, 0x5eead4, { finish: 0.95, sides: 8, rings: 5 }));
      this.box(0.13, 0.02, 0.006, C.steel, { x: 0.06, y: y + 0.045, z: 0.212, bevel: 0 });
    }
  }

  /** A few houses around a point. */
  hamlet(list) {
    for (const [x, z, size, wall, roof, turn] of list) this.at(x, 0, z, () => this.house(0.24, 0.24, 0.32, wall, roof), turn, size);
  }

  trees(list, tone = C.leaf) {
    for (const [x, z, s] of list) this.at(x, G, z, () => this.tree(s * 2.1, tone));
  }

  /** An office block with rows of windows. */
  block(w, h, d, wall) {
    this.box(w, h, d, wall);
    for (let y = 0.09; y < h - 0.1; y += 0.14) {
      for (const s of [-1, 1]) this.box(w * 0.8, 0.065, 0.012, C.glass, { y, z: s * d * 0.5, bevel: 0, finish: 0.35 });
      for (const s of [-1, 1]) this.box(0.012, 0.065, d * 0.8, C.glass, { y, x: s * w * 0.5, bevel: 0, finish: 0.35 });
    }
    this.box(w * 0.5, 0.06, d * 0.5, C.steel, { y: h });
  }
}

const VIEW = { x: 0, y: 0.35, z: 0, yaw: 0.42, pitch: 0.52, dist: 11.8 };

const SCENES = {
  /** A town hall on its square, with the rules to read beside it. */
  'for-cities': [{ y: 0.93, dist: 12.7 }, (m) => {
    m.tile(6, (x, z) => (Math.abs(x) < 1.75 && z > 0.1 ? PAVED : GRASS));
    m.at(-0.25, G, -0.65, () => {
      m.box(2.5, 0.1, 1.2, C.stone);
      m.box(2.3, 0.86, 0.95, C.cream, { y: 0.1 });
      m.lean(0, 0, () => m.at(0, 0.96, 0, () => m.extrude([[-0.53, 0], [0.53, 0], [0, 0.46]], 2.42, C.roof), Math.PI / 2));
      for (const x of [-0.95, -0.68, 0.68, 0.95]) for (const y of [0.24, 0.6]) {
        m.box(0.15, 0.24, 0.02, C.dark, { x, y, z: 0.48, bevel: 0.003 });
        m.box(0.2, 0.03, 0.05, C.stone, { x, y: y - 0.03, z: 0.49, bevel: 0.004 });
      }
      // porch
      for (let i = 0; i < 3; i += 1) m.box(1.06 - i * 0.05, 0.035, 0.5 - i * 0.09, C.stone, { y: 0.02 + i * 0.03, z: 0.68 - i * 0.03 });
      for (const x of [-0.4, -0.14, 0.14, 0.4]) m.at(x, 0.1, 0.68, () => m.lathe([[0.055, 0], [0.042, 0.03], [0.038, 0.62], [0.055, 0.66]], C.white, { sides: 14 }));
      m.box(1.02, 0.08, 0.42, C.stone, { y: 0.76, z: 0.58 });
      m.at(0, 0.84, 0.58, () => m.extrude([[-0.53, 0], [0.53, 0], [0, 0.25]], 0.4, C.cream, { side: C.roof }));
      m.box(0.2, 0.42, 0.02, C.wood, { y: 0.12, z: 0.48 });
      // clock tower
      m.box(0.46, 1.9, 0.46, C.cream, { y: 0.1, z: -0.06 });
      m.box(0.54, 0.05, 0.54, C.stone, { y: 1.42, z: -0.06 });
      m.box(0.54, 0.05, 0.54, C.stone, { y: 1.96, z: -0.06 });
      m.at(0, 1.72, 0.18, () => {
        m.disc(0.17, 0.03, C.white);
        m.torus(0.17, 0.02, C.tealDark, { segments: 28 });
        m.bar([0, 0, 0.025], [0, 0.12, 0.025], 0.012, C.dark);
        m.bar([0, 0, 0.025], [0.075, -0.03, 0.025], 0.012, C.dark);
      });
      m.at(0, 2.01, -0.06, () => {
        m.lathe([[0.24, 0], [0.26, 0.08], [0.2, 0.22], [0.08, 0.32], [0.05, 0.38], [0, 0.5]], C.tealDark, { sides: 18, finish: 0.25 });
        m.bar([0, 0.45, 0], [0, 0.95, 0], 0.012, C.gold);
        m.box(0.3, 0.17, 0.012, C.coral, { x: 0.16, y: 0.76, bevel: 0.002 });
      });
    });
    // the document
    m.at(1.45, G, 0.85, () => m.lean(-0.13, 0, () => {
      m.box(0.86, 1.16, 0.06, C.white, { bevel: 0.02 });
      m.box(0.5, 0.09, 0.02, C.teal, { y: 0.95, x: -0.1, z: 0.035, bevel: 0.004 });
      for (const [i, w] of [0.66, 0.6, 0.66, 0.4].entries()) m.box(w, 0.045, 0.016, C.slate, { y: 0.8 - i * 0.12, x: (w - 0.66) / 2, z: 0.035, bevel: 0.003 });
      m.at(0.2, 0.2, 0.04, () => m.disc(0.13, 0.03, C.coral));
      m.at(0.2, 0.2, 0.055, () => m.disc(0.08, 0.02, C.gold));
    }), 0.25);
    m.at(-0.1, G, 1.25, () => m.person(C.tealDark), 0.3, 1.15);
    m.at(-0.62, G, 1.42, () => m.person(C.coral), 0, 1.05);
    m.trees([[-2.05, 0.35, 1.3], [-1.75, 1.05, 1], [1.9, -0.7, 1.35], [1.55, -1.35, 1.1], [-1.95, -0.8, 1.2]]);
  }],

  /** A sorting yard: one box per material, bales and a truck. */
  'for-material': [{ yaw: 0.5, pitch: 0.56, y: 0.2, dist: 11 }, (m) => {
    m.tile(6, (x, z) => (Math.hypot(x, z) < 2.2 ? PAVED : GRASS));
    const boxes = [[-1.35, C.tealDark], [-0.1, C.coral], [1.15, C.gold]];
    for (const [k, [x, tone]] of boxes.entries()) m.at(x, G, -1.0, () => {
      m.skip(1.05, 0.5, 0.75, tone);
      for (let i = 0; i < 46; i += 1) {
        const [u, v] = [noise(i, k) - 0.5, noise(i, k + 9) - 0.5];
        const y = 0.4 + 0.24 * (1 - Math.hypot(u * 1.7, v * 1.7)) * noise(i, k + 4);
        m.at(u * 0.86, y, v * 0.56, () => {
          if (k === 0) m.lean(1.2 * noise(i, 5), 1.5, () => m.bottle([C.glass, 0xbfe3ea, 0x8fd0c4][i % 3], [C.teal, C.coral][i % 2]));
          else if (k === 1) m.lean(noise(i, 6) - 0.5, noise(i, 7) - 0.5, () => m.box(0.26, 0.05, 0.2, [0xd9ab78, 0xe6c196, C.white][i % 3]));
          else m.lathe([[0, 0], [0.06, 0], [0.06, 0.15], [0.045, 0.17], [0, 0.17]], [C.steel, 0xb9c6cb, C.copper][i % 3], { sides: 12, finish: 0.45 });
        }, noise(i, 8) * 6, 0.92);
      }
    });
    for (const [x, y, z, tone, strap, turn] of [[-1.6, 0, 0.35, 0xbfe3ea, C.tealDark, 0.1], [-1.02, 0, 0.42, 0xa9d8dc, C.tealDark, -0.05], [-1.3, 0.42, 0.38, 0xd0ebee, C.tealDark, 0.15], [-1.5, 0, 1.05, 0xdfb788, C.roofDark, 0.3]]) {
      m.at(x, G + y, z, () => m.bale(tone, strap), turn);
    }
    m.at(0.85, G, 0.62, () => {
      m.truck();
      m.at(-0.22, 0.22, 0, () => {
        m.skip(1.08, 0.34, 0.5, C.steel);
        for (const x of [-0.26, 0.26]) m.at(x, 0.06, 0, () => m.bale(x < 0 ? 0xbfe3ea : 0xdfb788, C.tealDark), 0, 0.86);
      });
    }, -0.12, 1.12);
    m.at(-0.35, G, 1.35, () => m.person(C.coral, { helmet: true }), 0, 1.1);
    m.trees([[2.15, -0.35, 1.1], [-2.2, -0.35, 1.2], [0.1, 2.05, 0.9]]);
  }],

  /** A laptop with code, connected to a data store. */
  'for-software': [{ yaw: 0.34, pitch: 0.55, y: 0.4, dist: 11.3 }, (m) => {
    m.tile(6, (x, z) => (Math.hypot(x, z) < 2.25 ? MINT : GRASS));
    m.at(-0.45, G, 0.35, () => {
      m.box(2.3, 0.1, 1.5, C.steel, { bevel: 0.04, finish: 0.25 });
      m.box(2.0, 0.012, 0.74, 0xb7c5ca, { y: 0.096, z: -0.22, bevel: 0.004 });
      for (let row = 0; row < 4; row += 1) for (let k = 0; k < 12; k += 1) {
        const accent = row === 0 && k === 11;
        m.box(0.13, 0.03, 0.13, accent ? C.coral : C.dark, { x: -0.88 + k * 0.16, y: 0.1, z: -0.48 + row * 0.17, bevel: 0.012 });
      }
      m.box(0.62, 0.012, 0.34, 0xc3d0d4, { y: 0.096, z: 0.46, bevel: 0.004 });
      m.at(0, 0.09, -0.74, () => m.lean(-0.24, 0, () => {
        m.box(2.3, 1.52, 0.07, C.steel, { bevel: 0.03, finish: 0.25 });
        m.box(2.12, 1.32, 0.02, 0x152433, { y: 0.1, z: 0.036, bevel: 0.004 });
        const [gold, teal, white, coral] = [0xfdba74, 0x5eead4, 0xe2e8f0, 0xf28b66];
        const lines = [[0, [[0.34, coral], [0.5, white]]], [1, [[0.42, teal], [0.62, gold]]], [1, [[0.3, teal], [0.44, white], [0.3, gold]]], [2, [[0.5, teal], [0.36, gold]]], [2, [[0.28, teal], [0.6, white]]], [1, [[0.36, coral]]], [0, [[0.2, coral]]]];
        lines.forEach(([indent, parts], i) => {
          let x = -0.93 + indent * 0.17;
          for (const [w, tone] of parts) {
            m.box(w, 0.07, 0.014, tone, { x: x + w / 2, y: 1.2 - i * 0.165, z: 0.048, bevel: 0.003, finish: 0.85 });
            x += w + 0.07;
          }
        });
      }));
    }, 0.12);
    // data store
    m.at(1.55, G, -0.35, () => {
      for (let i = 0; i < 3; i += 1) {
        m.lathe([[0, i * 0.34], [0.44, i * 0.34], [0.47, i * 0.34 + 0.03], [0.47, i * 0.34 + 0.26], [0.44, i * 0.34 + 0.29], [0, i * 0.34 + 0.29]], [C.tealDark, C.teal, C.tealDark][i], { sides: 32, finish: 0.2 });
        for (const a of [0.9, 1.15, 1.4]) m.at(Math.cos(a) * 0.47, i * 0.34 + 0.15, Math.sin(a) * 0.47, () => m.ball(0.028, 0x9ff5e6, { finish: 0.95, sides: 8, rings: 5 }));
      }
    });
    m.tube([[0.72, 0.3, 0.15], [0.95, 0.27, 0.3], [1.25, 0.27, 0.28], [1.5, 0.3, 0.12]], 0.035, C.coral, 0.1);
    // records that can be passed on
    for (const [x, z, y, tone, turn] of [[1.35, 1.0, 0, C.coral, 0.3], [1.78, 0.75, 0, C.gold, -0.2], [1.5, 0.86, 0.34, C.cream, 0.1]]) m.at(x, G + y, z, () => {
      m.box(0.34, 0.34, 0.34, tone, { bevel: 0.03 });
      for (const [i, w] of [0.2, 0.14].entries()) m.box(w, 0.035, 0.01, C.dark, { y: 0.2 - i * 0.08, x: (w - 0.2) / 2, z: 0.17, bevel: 0 });
    }, turn);
    m.trees([[-2.1, -0.7, 1.2], [-1.6, -1.45, 1], [2.1, -1.0, 1.1]]);
  }],

  /** A crate of sorted bottles with its ID tag. */
  materialdna: [{ yaw: 0.36, pitch: 0.47, y: 0.3, dist: 11 }, (m) => {
    m.tile(6, (x, z) => (Math.hypot(x, z) < 2.05 ? PAVED : GRASS));
    m.at(-0.45, G, -0.1, () => {
      m.box(1.86, 0.08, 1.32, C.wood);
      for (const s of [-1, 1]) for (const y of [0.1, 0.34]) {
        m.box(1.9, 0.18, 0.06, C.coral, { y, z: s * 0.66, bevel: 0.015 });
        m.box(0.06, 0.18, 1.32, C.coral, { y, x: s * 0.94, bevel: 0.015 });
      }
      for (const x of [-1, 1]) for (const z of [-1, 1]) m.box(0.12, 0.64, 0.12, C.cream, { x: x * 0.94, z: z * 0.66, bevel: 0.015 });
      for (let i = 0; i < 7; i += 1) for (let k = 0; k < 5; k += 1) {
        m.at(-0.78 + i * 0.26, 0.09, -0.5 + k * 0.25, () => m.bottle([0xa8dbe6, 0xbfe6ec, 0x93cfdd][(i + k) % 3], [C.teal, C.teal, C.white][(i * 2 + k) % 3]), 0, 1.72);
      }
    }, 0.08);
    m.at(1.3, G, 0.72, () => m.lean(-0.16, 0, () => m.tag(1.22)), 0.12);
    m.tube([[1.3, 1.52, 0.55], [1.02, 1.36, 0.42], [0.72, 0.98, 0.42], [0.52, 0.74, 0.5]], 0.018, C.coral);
    for (const [x, z, turn] of [[-1.35, 1.25, 0.6], [-0.85, 1.42, -0.5]]) m.at(x, G + 0.1, z, () => m.lean(Math.PI / 2, 0, () => m.bottle(0xa8dbe6, C.teal)), turn, 1.4);
    m.trees([[-2.1, -0.6, 1.2], [1.8, -1.0, 1.3], [1.3, -1.6, 1], [-1.55, -1.5, 1.1]]);
  }],

  /** A desk with its ID tag and the materials it is made of. */
  productdna: [{ yaw: 0.36, pitch: 0.47, y: 0.36, dist: 11 }, (m) => {
    m.tile(6, (x, z) => (Math.hypot(x, z) < 2.05 ? MINT : GRASS));
    m.at(-0.4, G, -0.75, () => {
      m.box(2.3, 0.1, 1.05, C.wood, { y: 1.0, bevel: 0.03 });
      for (const s of [-1, 1]) {
        m.box(0.12, 0.96, 0.14, C.steel, { x: s * 0.94, y: 0.05, finish: 0.3 });
        m.box(0.16, 0.06, 0.92, C.steel, { x: s * 0.94, finish: 0.3 });
      }
      m.box(1.8, 0.08, 0.06, C.steel, { y: 0.84, finish: 0.3 });
      m.box(0.52, 0.4, 0.8, C.cream, { x: 0.56, y: 0.58 });
      for (const y of [0.62, 0.8]) m.box(0.44, 0.14, 0.02, C.white, { x: 0.56, y, z: 0.41, bevel: 0.006 });
      for (const y of [0.68, 0.86]) m.box(0.14, 0.025, 0.03, C.dark, { x: 0.56, y, z: 0.425, bevel: 0.004 });
      // lamp and books
      m.at(-0.86, 1.1, -0.2, () => {
        m.lathe([[0.16, 0], [0.15, 0.04], [0, 0.05]], C.tealDark, { sides: 20 });
        m.tube([[0, 0.04, 0], [-0.06, 0.44, 0], [0.26, 0.68, 0.08]], 0.024, C.tealDark);
        m.at(0.32, 0.53, 0.1, () => m.lathe([[0.17, 0], [0.07, 0.17], [0, 0.18]], C.teal, { sides: 20 }));
        m.at(0.32, 0.54, 0.1, () => m.ball(0.06, 0xffe9a8, { finish: 0.95 }));
      });
      for (const [i, tone] of [C.coral, C.gold, C.teal].entries()) m.box(0.42 - i * 0.03, 0.07, 0.3, tone, { x: 0.12, y: 1.1 + i * 0.07, z: -0.1 });
    }, 0.05);
    m.at(1.5, G, 0.1, () => m.lean(-0.14, 0, () => m.tag(1.12)), 0.1);
    m.tube([[1.5, 1.4, -0.03], [1.2, 1.36, -0.1], [0.78, 1.26, -0.3]], 0.018, C.coral);
    // what it is made of: wood, steel and board, each with its own record
    const parts = [[-1.45, 0.75], [-0.42, 1.05], [0.62, 1.2]];
    parts.forEach(([x, z], i) => {
      m.at(x, G, z, () => {
        m.lathe([[0, 0], [0.34, 0], [0.34, 0.08], [0.3, 0.12], [0, 0.12]], C.white, { sides: 6, flat: true });
        m.at(0, 0.12, 0, () => {
          if (i === 0) for (const [k, y] of [0, 0.09, 0.18].entries()) m.box(0.42, 0.08, 0.13, k % 2 ? 0xc99263 : C.wood, { y, z: k % 2 ? 0.04 : -0.03 });
          if (i === 1) for (const [bx, y] of [[-0.11, 0], [0.11, 0], [0, 0.12]]) m.at(bx, y, 0, () => m.extrude([[-0.1, 0], [0.1, 0], [0.075, 0.11], [-0.075, 0.11]], 0.36, C.steel, { finish: 0.45 }));
          if (i === 2) for (let k = 0; k < 4; k += 1) m.box(0.38 - k * 0.02, 0.055, 0.3, k % 2 ? C.cream : 0xf0dcc0, { y: k * 0.06 });
        }, 0.3);
      }, 0, 1.45);
    });
    m.trees([[-2.15, -0.2, 1.2], [1.9, -0.95, 1.3], [-1.75, -1.35, 1.1]]);
  }],

  /** Three cities, each with its own server, linked directly. */
  federation: [{ yaw: 0.1, pitch: 0.56, y: 0.55, z: 0.05, dist: 14.3 }, (m) => {
    const cities = [[-2.0, 0.85, munich, 1.15], [0.05, -1.55, berlin, 1.05], [2.05, 0.85, vienna, 1.1]];
    for (const [x, z, draw, size] of cities) {
      m.tile(4, (hx, hz) => (Math.hypot(hx, hz) < 1.15 ? PAVED : GRASS), { x, z });
      m.at(x - 0.1, G, z - 0.15, () => draw(m), 0, size);
    }
    m.at(-1.25, G, 1.55, () => m.server(0.62), 0.1);
    m.at(1.2, G, -1.0, () => m.server(0.62), 0.05);
    m.at(1.25, G, 1.6, () => m.server(0.62), -0.05);
    m.arc([-1.25, 0.95, 1.55], [1.2, 0.95, -1.0], 1.15, C.teal);
    m.arc([1.2, 0.95, -1.0], [1.25, 0.95, 1.6], 0.9, C.teal);
    m.arc([-1.25, 0.95, 1.55], [1.25, 0.95, 1.6], 0.75, C.teal);
  }],

  /** A dial from "let it go" to "keep it here" behind a town and its rings. */
  loopsignal: [{ yaw: 0.16, pitch: 0.54, y: 0.5, dist: 11.7 }, (m) => {
    m.tile(6, (x, z) => {
      const row = Math.round(z / STEP_Z) - 1;
      const across = x / STEP_X - row / 2 - 0.5;
      const ring = Math.round(Math.max(Math.abs(row), Math.abs(across), Math.abs(across + row)));
      if (ring < 2) return PAVED;
      if (ring === 2) return [0xee7f55, 0.1];
      return ring === 4 ? [0xf4ac8a, 0.05] : GRASS;
    });
    m.at(0, G, STEP_Z, () => {
      m.hamlet([[-0.27, -0.14, 1.3, C.cream, C.roof, 0.2], [0.24, -0.2, 1.4, C.white, C.tealDark, 1.4], [0.02, 0.26, 1.15, C.wall, C.roofDark, 0.9]]);
      m.at(0.02, 0, -0.3, () => m.lathe([[0.11, 0], [0.11, 0.6], [0.14, 0.62], [0, 0.95]], [C.brick, C.brick, C.roof], { sides: 8, flat: true }));
    });
    m.at(0, G + 0.2, -1.15, () => {
      const steps = 10;
      const tones = [0xd9ebe5, 0xc3e2d8, 0xa9d7ca, 0xf6e2c4, 0xf7d3a8, 0xf5bd90, 0xf2a67b, 0xee8f66, 0xe97a50, 0xe0653c];
      for (let i = 0; i < steps; i += 1) {
        const [a, b] = [Math.PI - (i / steps) * Math.PI - 0.02, Math.PI - ((i + 1) / steps) * Math.PI + 0.02];
        const p = (angle, r) => [Math.cos(angle) * r, Math.sin(angle) * r];
        m.extrude([p(a, 1.12), p(b, 1.12), p(b, 1.68), p(a, 1.68)], 0.2, tones[i]);
      }
      m.box(3.5, 0.12, 0.42, C.dark, { y: -0.2, bevel: 0.03 });
      const angle = Math.PI * (1 - 0.72);
      m.bar([0, 0, 0.14], [Math.cos(angle) * 1.42, Math.sin(angle) * 1.42, 0.14], 0.045, C.dark);
      m.at(0, 0, 0.14, () => m.disc(0.17, 0.12, C.dark));
      m.at(0, 0, 0.18, () => m.disc(0.08, 0.1, C.gold, { finish: 0.3 }));
    });
    m.trees([[-2.05, 0.4, 1.2], [2.1, 0.35, 1.1], [-1.35, 1.75, 0.95], [1.5, 1.6, 1]]);
  }],

  /** A bid from next door is its price; one from away adds signals and road. */
  loopcost: [{ yaw: 0.3, pitch: 0.52, y: 0.6, dist: 11.8 }, (m) => {
    const road = (x) => 0.95 + Math.sin(x * 1.25) * 0.34;
    m.tile(6, (x, z) => (Math.abs(z - road(x)) < 0.3 ? [[0x6d8088, 0x74878e], -0.03] : GRASS));
    for (let x = -1.9; x < 2; x += 0.42) m.at(x, G + 0.0, road(x), () => m.box(0.17, 0.012, 0.045, C.white, { bevel: 0 }), -Math.atan(Math.cos(x * 1.25) * 0.42));
    m.at(-0.35, G, road(-0.35) - 0.02, () => {
      m.truck(C.tealDark);
      m.box(1.02, 0.56, 0.5, C.cream, { x: -0.2, y: 0.22, bevel: 0.03 });
      m.box(1.03, 0.1, 0.51, C.coral, { x: -0.2, y: 0.36, bevel: 0.004 });
    }, -0.35, 0.86);
    const stack = (x, z, parts) => m.at(x, G, z, () => {
      m.box(0.92, 0.08, 0.92, C.dark, { bevel: 0.03 });
      let y = 0.08;
      for (const [h, tone] of parts) {
        m.box(0.72, h - 0.025, 0.72, tone, { y, bevel: 0.03 });
        y += h;
      }
      m.at(0, y + 0.02, 0, () => m.lathe([[0, 0], [0.24, 0], [0.26, 0.02], [0.26, 0.07], [0.24, 0.09], [0, 0.09]], C.gold, { sides: 28, finish: 0.45 }));
    });
    // The heights follow the bids of the worked example in the specification:
    // 50 from the farm next door; 60 + 24 + 12 + 8 from Vienna.
    const unit = 0.0185;
    stack(-0.95, -0.75, [[50 * unit, C.cream]]);
    stack(0.75, -0.75, [[60 * unit, C.cream], [24 * unit, C.coral], [12 * unit, C.teal], [8 * unit, C.slate]]);
    m.at(-1.95, G, -0.3, () => m.house(0.3, 0.3, 0.4, C.red, C.dark), 0.3, 1.15);
    m.at(1.85, G, 0.1, () => m.house(0.3, 0.34, 0.4, C.cream, C.roof), -0.3, 1.1);
    m.trees([[-1.55, -1.5, 1.15], [1.75, -1.3, 1.2], [0.0, -1.85, 1], [1.1, 1.95, 0.9], [-1.1, 1.9, 0.9]]);
  }],

  /** Coins that go round a town and lose value on the way. */
  loopcoin: [{ yaw: 0.14, pitch: 0.58, y: 0.15, dist: 11 }, (m) => {
    m.tile(6, (x, z) => {
      const d = Math.hypot(x, z);
      if (d > 1.32 && d < 1.95) return MINT;
      return d < 1.32 ? PAVED : GRASS;
    });
    m.at(0, G, 0, () => {
      m.hamlet([[-0.55, -0.35, 1.7, C.cream, C.roof, 0.3], [0.5, -0.45, 1.8, C.white, C.tealDark, 1.3], [0.62, 0.35, 1.5, C.wall, C.roofDark, -0.4], [-0.6, 0.42, 1.45, 0xf6d9a8, C.coral, 1.1]]);
      m.at(0, 0, -0.05, () => {
        m.lathe([[0, 0], [0.32, 0], [0.34, 0.12], [0.28, 0.12], [0.27, 0.07], [0, 0.07]], C.stone, { sides: 24 });
        m.lathe([[0.27, 0.085], [0, 0.085]], 0x78cbd3, { sides: 24, finish: 0.35 });
        m.lathe([[0.05, 0.07], [0.04, 0.34], [0.13, 0.4], [0.12, 0.42], [0, 0.42]], C.stone, { sides: 14 });
      });
    });
    const count = 9;
    for (let i = 0; i < count; i += 1) {
      const p = i / (count - 1);
      const a = 2.0 - i * (TAU / (count + 0.6));
      const r = 0.42 - p * 0.24;
      const tone = [C.gold, C.gold, 0xefb945, 0xecc065, 0xe9c981, 0xe6d19c, 0xe4d8b4, 0xe3ddc8, 0xe4e1d6][i];
      m.at(Math.cos(a) * 1.66, G + r + 0.05, Math.sin(a) * 1.66, () => m.coin(r, tone, 0.45 - p * 0.4), 0.14 - Math.cos(a) * 0.45);
    }
  }],

  /** A city model on a stand, with a board that lists its records. */
  'demo-city': [{ yaw: 0.34, pitch: 0.4, y: 0.92, dist: 11.7 }, (m) => {
    m.tile(5, () => PAVED);
    m.tile(3, (x, z) => (Math.hypot(x, z) < 0.95 ? MINT : GRASS), { x: -0.65, z: 0.05, top: 1.3, depth: 0.16 });
    m.at(-0.65, G, 0.05, () => {
      m.lathe([[0.72, 0], [0.72, 0.1], [0.66, 0.15], [0.3, 0.16], [0.3, 0.8], [0.9, 0.92]], [C.stone, C.cream, C.cream, C.tealDark, C.wood], { sides: 32 });
    });
    m.at(-0.72, 1.3, -0.02, () => berlin(m), 0, 1.12);
    m.at(1.35, G, -0.45, () => m.lean(-0.08, 0, () => {
      for (const x of [-0.5, 0.5]) m.box(0.08, 1.9, 0.08, C.dark, { x, z: -0.05 });
      m.at(0, 0.62, 0, () => {
        m.box(1.4, 1.25, 0.08, C.white, { bevel: 0.03 });
        m.box(1.4, 0.22, 0.09, C.tealDark, { y: 1.03, bevel: 0.03 });
        m.box(0.6, 0.06, 0.02, C.cream, { x: -0.28, y: 1.11, z: 0.045, bevel: 0.003 });
        for (let i = 0; i < 5; i += 1) {
          const y = 0.86 - i * 0.175;
          m.at(-0.54, y + 0.03, 0.05, () => m.disc(0.045, 0.02, [C.teal, C.coral, C.gold][i % 3]));
          m.box(0.42, 0.05, 0.016, C.slate, { x: -0.22, y, z: 0.045, bevel: 0.003 });
          m.box(0.24 - (i % 2) * 0.06, 0.05, 0.016, 0xb7c5ca, { x: 0.22, y, z: 0.045, bevel: 0.003 });
          m.box(0.14, 0.08, 0.016, 0xbfe5cb, { x: 0.52, y: y - 0.015, z: 0.045, bevel: 0.003 });
        }
      });
    }), -0.12);
    m.at(0.7, G, 0.95, () => m.person(C.coral), 0, 1.15);
    m.at(1.18, G, 0.72, () => m.person(C.tealDark), 0, 1.05);
    m.at(-1.55, G, 1.3, () => {
      m.lathe([[0.17, 0], [0.22, 0.28], [0.19, 0.28], [0, 0.24]], C.coral, { sides: 16 });
      m.at(0, 0.2, 0, () => m.tree(2.6));
    });
  }],

  /** Five models, one subject each: building, battery, device, paper, truck. */
  scenarios: [{ yaw: 0.05, pitch: 0.62, y: 0.25, z: 0.05, dist: 13.2 }, (m) => {
    const spots = [[-2.35, -0.85], [0, -1.35], [2.35, -0.85], [-1.25, 1.2], [1.25, 1.2]];
    const heights = [0.75, 1.05, 0.55, 0.9, 0.65];
    spots.forEach(([x, z], i) => {
      m.tile(2, () => [PAVED, MINT, PAVED, MINT, PAVED][i], { x, z, depth: 0.36 });
      m.at(x, G, z, () => {
        // bars stand for "a model", not for its results
        for (let k = 0; k < 3; k += 1) m.box(0.17, heights[i] * [0.45, 0.7, 1][k], 0.17, k === 2 ? C.coral : 0xf3b79b, { x: 0.18 + k * 0.23, z: -0.48, bevel: 0.015 });
        if (i === 0) m.at(-0.28, 0, 0.05, () => {
          m.block(0.62, 0.88, 0.52, C.brick);
          m.box(0.2, 0.18, 0.2, C.brick, { x: 0.52, z: 0.35 });
          m.box(0.24, 0.1, 0.16, C.stone, { x: 0.72, z: 0.2 });
          m.box(0.16, 0.12, 0.2, C.steel, { x: 0.7, z: 0.48 });
        }, 0.1);
        if (i === 1) m.at(-0.22, 0, 0.18, () => {
          m.box(0.62, 0.86, 0.42, C.dark, { bevel: 0.05 });
          for (const s of [-1, 1]) m.box(0.12, 0.08, 0.16, s < 0 ? C.coral : C.steel, { x: s * 0.17, y: 0.86, finish: 0.3 });
          for (let k = 0; k < 4; k += 1) m.box(0.44, 0.12, 0.02, k < 3 ? 0x4ade9b : 0x4a626c, { y: 0.12 + k * 0.17, z: 0.215, bevel: 0.01, finish: k < 3 ? 0.8 : 0 });
        }, 0.12);
        if (i === 2) m.at(-0.15, 0, 0.18, () => {
          m.box(0.86, 0.05, 0.56, C.steel, { finish: 0.25 });
          m.box(0.74, 0.02, 0.28, C.dark, { y: 0.045, z: -0.06, bevel: 0.004 });
          m.at(0, 0.04, -0.27, () => m.lean(-0.24, 0, () => {
            m.box(0.86, 0.58, 0.04, C.steel, { finish: 0.25 });
            m.box(0.78, 0.48, 0.01, C.teal, { y: 0.05, z: 0.022, bevel: 0, finish: 0.6 });
          }));
          m.at(0.64, 0.02, 0.15, () => m.lean(-1.2, 0, () => m.box(0.2, 0.4, 0.04, C.dark, { bevel: 0.015 })));
        }, 0.1);
        if (i === 3) m.at(-0.25, 0, 0.15, () => {
          for (let k = 0; k < 6; k += 1) m.box(0.62, 0.085, 0.46, k % 2 ? C.white : 0xe9dcc4, { y: k * 0.09, x: (noise(k, 3) - 0.5) * 0.05, z: (noise(k, 4) - 0.5) * 0.05 });
          m.at(0.02, 0.56, 0, () => m.lean(-1.35, 0, () => {
            m.box(0.42, 0.52, 0.02, C.white, { y: -0.26 });
            for (let k = 0; k < 4; k += 1) m.box(0.3, 0.03, 0.01, C.slate, { y: -0.12 + k * 0.08, z: 0.012, bevel: 0 });
          }));
        }, 0.1);
        if (i === 4) m.at(-0.05, 0, 0.25, () => {
          m.truck();
          m.at(-0.22, 0.22, 0, () => {
            m.skip(1.05, 0.34, 0.5, C.gold);
            for (let k = 0; k < 14; k += 1) m.at((noise(k, 1) - 0.5) * 0.8, 0.26 + noise(k, 2) * 0.12, (noise(k, 5) - 0.5) * 0.3, () => m.ball(0.075, [C.glass, C.coral, C.white, C.teal][k % 4], { sides: 8, rings: 5 }));
          });
        }, 0.12, 0.82);
      });
    });
  }],

  /** A city in front of its own web page. */
  'city-portals': [{ yaw: 0.26, pitch: 0.44, y: 0.85, dist: 11.7 }, (m) => {
    m.tile(6, (_, z) => (Math.abs(z - 0.95) < 0.2 ? PAVED : z < -0.5 ? MINT : GRASS));
    m.at(0, G, -0.95, () => m.lean(-0.05, 0, () => {
      m.box(3.5, 2.3, 0.12, C.white, { bevel: 0.05 });
      m.box(3.5, 0.3, 0.13, C.tealDark, { y: 2.0, bevel: 0.04 });
      for (const [i, tone] of [C.coral, C.gold, 0x5eead4].entries()) m.at(-1.58 + i * 0.17, 2.15, 0.07, () => m.disc(0.055, 0.03, tone, { finish: 0.6 }));
      m.box(1.9, 0.14, 0.02, C.cream, { x: 0.35, y: 2.08, z: 0.065, bevel: 0.006 });
      // heading, map, list and bars of the page
      m.box(1.2, 0.13, 0.02, C.dark, { x: -0.95, y: 1.72, z: 0.062, bevel: 0.004 });
      m.box(0.8, 0.07, 0.02, C.slate, { x: -1.15, y: 1.56, z: 0.062, bevel: 0.004 });
      m.box(1.35, 0.95, 0.02, 0xd5ebe4, { x: 0.88, y: 0.9, z: 0.062, bevel: 0.006 });
      m.tube([[0.35, 1.05, 0.08], [0.7, 1.3, 0.08], [1.0, 1.15, 0.08], [1.4, 1.6, 0.08]], 0.03, C.teal);
      for (const [x, y] of [[0.35, 1.05], [1.0, 1.15], [1.4, 1.6]]) m.at(x, y, 0.09, () => m.disc(0.075, 0.04, C.coral));
      for (let i = 0; i < 4; i += 1) m.box(0.2, 0.2 + i * 0.13, 0.03, [0xf3b79b, 0xf09a74, 0xec8158, C.coral][i], { x: -1.4 + i * 0.28, y: 0.86, z: 0.066, bevel: 0.006 });
    }));
    m.at(-1.25, G, 0.2, () => m.block(0.52, 0.86, 0.46, C.cream), 0.1);
    m.at(-0.62, G, 0.0, () => m.block(0.42, 0.62, 0.42, 0xf4d8bd), -0.1);
    m.at(0.05, G, 0.15, () => {
      m.box(0.36, 0.74, 0.36, C.brick);
      m.box(0.42, 0.04, 0.42, C.cream, { y: 0.72 });
      m.lathe([[0.2, 0.76], [0.23, 0.86], [0.18, 1.0], [0.06, 1.1], [0, 1.24]], C.tealDark, { sides: 16, finish: 0.25 });
    });
    m.at(0.62, G, 0.08, () => m.house(0.34, 0.34, 0.42, C.white, C.roof), 0.2, 1.2);
    m.at(1.25, G, 0.2, () => m.block(0.44, 0.7, 0.44, 0xe9efee), 0.15);
    m.at(-0.55, G, 0.95, () => {
      m.truck(C.coral);
      m.box(1.02, 0.5, 0.5, C.cream, { x: -0.2, y: 0.22, bevel: 0.03 });
    }, 0, 0.6);
    m.at(0.75, G, 1.42, () => m.person(C.tealDark), 0, 0.95);
    m.at(1.1, G, 1.3, () => m.person(C.gold), 0, 0.85);
    m.trees([[-1.95, 0.5, 1.15], [1.95, 0.35, 1.1], [-1.35, 1.55, 0.9], [1.6, 1.4, 0.95], [-0.35, 1.8, 0.85]]);
  }],
};

/** The shape of a picture on a card. */
export const CARD_ASPECT = 16 / 10;
/** Name and camera of every card picture. */
export const CARDS = Object.fromEntries(Object.entries(SCENES).map(([name, [view]]) => [name, { at: { ...VIEW, ...view } }]));

export function buildCard(name) {
  const m = new Diorama();
  SCENES[name][1](m);
  return { hexes: new Float32Array(m.hexes), prism: buildPrism(), arcs: new Float32Array(0), models: pack(m.data) };
}
