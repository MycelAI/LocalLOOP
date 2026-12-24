// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

// The whole hero animation as a pure function of time. The page uses it for the
// labels and the renderer for the picture, so both agree without messages.
// Story and figures: the worked example in SPECIFICATION.md, section 12.1.

import { toWorld } from './map.js';

export const CHAPTERS = [
  { name: 'MaterialDNA', line: 'A batch of spent grain from a Munich brewery gets a unique ID.', start: 0 },
  { name: 'LoopSignal', line: 'Each city publishes how strongly it wants a category to circulate locally.', start: 3.6 },
  { name: 'LoopCost', line: 'Bids from other cities add both signals and the distance.', start: 7 },
  { name: 'Match', line: 'The lowest LoopCost wins. In this example it is a farm next door.', start: 11.4 },
  { name: 'LoopCoin', line: 'Settlement closes the loop in a local unit of account.', start: 14.8 },
];
export const TOTAL = 18;
/** The still image shows this moment, and playback starts from it. */
export const POSTER_TIME = 2.1;
export const ASPECT = 5 / 4;

export const chapterEnd = (index) => CHAPTERS[index + 1]?.start ?? TOTAL;
export const chapterAt = (time) => {
  let index = CHAPTERS.length - 1;
  while (index > 0 && time < CHAPTERS[index].start) index -= 1;
  return index;
};
/** A moment at which every part of the chapter is on stage. */
export const chapterStill = (index) => [POSTER_TIME, 5.1, 10.6, 13.1, 16.2][index];

export const GROUND = 0.22;
export const PLACES = {
  munich: toWorld(11.582, 48.1351),
  berlin: toWorld(13.405, 52.52),
  vienna: toWorld(16.373, 48.2082),
  farm: [-4.3, 2.05],
};
/** Landmarks are drawn larger than the map, like on an illustrated one. */
export const CITY = 1.5;
export const BREWERY = [PLACES.munich[0] + 1.36, PLACES.munich[1] + 0.1];
/** Cubic Bezier from the brewery yard to the farm gate. */
export const ROAD = [[-0.1, 3.62], [-1.0, 4.3], [-2.9, 4.35], [-3.85, 3.1]];

/** Bone indices of the moving parts. */
export const BONE = {
  fixed: 0, crate: 1, ringA: 2, ringB: 3, wheel: 4, cabin: 5, tractor: 15, steam: 16, cloud: 19, coin: 21,
  munich: 29, berlin: 30, vienna: 31, farm: 32,
};
export const BONES = 33;
export const CABINS = 10;
export const COINS = 8;
export const WHEEL = { x: PLACES.vienna[0] + 0.8, y: GROUND + 1.14, z: PLACES.vienna[1] - 0.1, radius: 0.88, turn: 0.35 };

const TAU = Math.PI * 2;
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const seg = (t, a, b) => clamp01((t - a) / (b - a));
const smooth = (p) => p * p * p * (p * (p * 6 - 15) + 10);
const lerp = (a, b, p) => a + (b - a) * p;
const outBack = (p) => 1 + 2.2 * (p - 1) ** 3 + 1.2 * (p - 1) ** 2;
const fade = (t, a, b, c, d) => smooth(seg(t, a, b)) * (1 - smooth(seg(t, c, d)));

function road(u) {
  const v = 1 - u;
  const b = [v * v * v, 3 * v * v * u, 3 * v * u * u, u * u * u];
  const d = [-3 * v * v, 3 * v * v - 6 * v * u, 6 * v * u - 3 * u * u, 3 * u * u];
  const mix = (weights, axis) => ROAD.reduce((sum, point, i) => sum + point[axis] * weights[i], 0);
  return { x: mix(b, 0), z: mix(b, 1), heading: Math.atan2(mix(d, 0), mix(d, 1)) };
}

// --- camera ------------------------------------------------------------------
const FOV = (23 * Math.PI) / 180;
const SHOTS = [
  { x: -0.1, y: 0.3, z: 0.75, yaw: -0.14, pitch: 0.72, dist: 30 },
  { x: 0.05, y: 0.0, z: 0.45, yaw: 0.04, pitch: 0.84, dist: 31.5 },
  { x: 0.05, y: 0.45, z: 0.35, yaw: 0.15, pitch: 0.68, dist: 31.5 },
  { x: -0.15, y: 0.5, z: 0.8, yaw: -0.16, pitch: 0.66, dist: 30 },
  { x: -0.05, y: 0.5, z: 0.8, yaw: 0.05, pitch: 0.67, dist: 30 },
];

export function cameraAt(time, tilt = [0, 0]) {
  const index = chapterAt(time);
  const from = SHOTS[(index + SHOTS.length - 1) % SHOTS.length];
  const to = SHOTS[index];
  const p = smooth(seg(time, CHAPTERS[index].start, CHAPTERS[index].start + 1.8));
  const shot = {};
  for (const key of Object.keys(to)) shot[key] = lerp(from[key], to[key], p);
  const yaw = shot.yaw + Math.sin((time / TOTAL) * TAU) * 0.05 + tilt[0] * 0.09;
  const pitch = shot.pitch + Math.cos((time / TOTAL) * TAU) * 0.012 + tilt[1] * 0.05;
  return cameraFrom({ ...shot, yaw, pitch });
}

/** A camera that looks at x, y, z. The page pictures use it with their own views. */
export function cameraFrom({ x, y, z, yaw, pitch, dist }, aspect = ASPECT) {
  const eye = [
    x + Math.sin(yaw) * Math.cos(pitch) * dist,
    y + Math.sin(pitch) * dist,
    z + Math.cos(yaw) * Math.cos(pitch) * dist,
  ];
  return { eye, matrix: multiply(perspective(FOV, aspect, 4, 60), lookAt(eye, [x, y, z])) };
}

export function perspective(fov, aspect, near, far) {
  const f = 1 / Math.tan(fov / 2);
  return [f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) / (near - far), -1, 0, 0, (2 * far * near) / (near - far), 0];
}

export function lookAt(eye, target) {
  const norm = (v) => {
    const l = Math.hypot(...v);
    return v.map((c) => c / l);
  };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const z = norm([eye[0] - target[0], eye[1] - target[1], eye[2] - target[2]]);
  const x = norm(cross([0, 1, 0], z));
  const y = cross(z, x);
  return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1];
}

export function multiply(a, b) {
  const out = new Array(16);
  for (let c = 0; c < 4; c += 1) {
    for (let r = 0; r < 4; r += 1) {
      out[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    }
  }
  return out;
}

/** World point to a position inside the stage, as fractions from the top left. */
export function project(matrix, [x, y, z]) {
  const at = (row) => matrix[row] * x + matrix[4 + row] * y + matrix[8 + row] * z + matrix[12 + row];
  const w = at(3);
  return [0.5 + at(0) / w / 2, 0.5 - at(1) / w / 2];
}

// --- moving parts ------------------------------------------------------------
function trailer(time) {
  const out = smooth(seg(time, 12.3, 14.5));
  const back = smooth(seg(time, 15.6, 17.8));
  const at = road(out - back);
  // Turns around at each end of the road.
  const turned = smooth(seg(time, 15.1, 15.6)) - smooth(seg(time, 17.75, 18));
  return { ...at, heading: at.heading + turned * Math.PI, moving: seg(time, 12.3, 12.6) - seg(time, 14.2, 14.5) };
}

/** Position and size of the batch, which the ID label follows. */
export function crateAt(time) {
  const rise = outBack(seg(time, 0.15, 1.3));
  const hover = { x: BREWERY[0], y: GROUND + 0.4 + rise * 1.6 + Math.sin(time * (TAU / 3)) * 0.03, z: BREWERY[1] + 0.1 };
  const drop = smooth(seg(time, 11.5, 12.25));
  const t = trailer(time);
  const bed = { x: t.x - Math.sin(t.heading) * 0.54, y: GROUND + 0.2, z: t.z - Math.cos(t.heading) * 0.54 };
  return {
    x: lerp(hover.x, bed.x, drop),
    y: lerp(hover.y, bed.y, drop) + Math.sin(drop * Math.PI) * 0.2,
    z: lerp(hover.z, bed.z, drop),
    turn: lerp((time / TOTAL) * TAU * 2, t.heading + TAU, drop),
    size: seg(time, 0.15, 0.9) * lerp(1.45, 0.88, drop) * (1 - smooth(seg(time, 14.5, 15.1))),
  };
}

const pop = (time, at) => {
  const p = seg(time, at, at + 0.9);
  return p > 0 && p < 1 ? Math.sin(p * Math.PI * 3) * (1 - p) ** 2 * 0.13 : 0;
};

function compose(out, bone, x, y, z, size, turn = 0, tip = 0, roll = 0, stretch = 1) {
  const [cy, sy, cx, sx, cz, sz] = [Math.cos(turn), Math.sin(turn), Math.cos(tip), Math.sin(tip), Math.cos(roll), Math.sin(roll)];
  const tall = size * stretch;
  out.set([
    (cy * cz + sy * sx * sz) * size, cx * sz * size, (cy * sx * sz - sy * cz) * size, 0,
    (sy * sx * cz - cy * sz) * tall, cx * cz * tall, (cy * sx * cz + sy * sz) * tall, 0,
    sy * cx * size, -sx * size, cy * cx * size, 0,
    x, y, z, 1,
  ], bone * 16);
}

/** Writes the matrix of every moving part. */
export function poseBones(time, out) {
  compose(out, BONE.fixed, 0, 0, 0, 1);

  const crate = crateAt(time);
  compose(out, BONE.crate, crate.x, crate.y, crate.z, crate.size, crate.turn);
  const rings = fade(time, 0.7, 1.7, 3.3, 4.1);
  compose(out, BONE.ringA, crate.x, crate.y + 0.28, crate.z, rings * 1.4, time * 0.9, 0.35);
  compose(out, BONE.ringB, crate.x, crate.y + 0.28, crate.z, rings * 1.22, -time * 1.3, 1.2);

  const spin = (time / TOTAL) * (TAU / CABINS) * 4;
  compose(out, BONE.wheel, WHEEL.x, WHEEL.y, WHEEL.z, 1, WHEEL.turn, 0, spin);
  for (let i = 0; i < CABINS; i += 1) {
    const angle = spin + (i / CABINS) * TAU;
    const reach = Math.cos(angle) * WHEEL.radius;
    compose(out, BONE.cabin + i, WHEEL.x + Math.cos(WHEEL.turn) * reach, WHEEL.y + Math.sin(angle) * WHEEL.radius, WHEEL.z - Math.sin(WHEEL.turn) * reach, 1, WHEEL.turn);
  }

  const t = trailer(time);
  compose(out, BONE.tractor, t.x, GROUND + Math.abs(Math.sin(time * 13)) * 0.012 * t.moving, t.z, CITY, t.heading);

  for (let i = 0; i < 3; i += 1) {
    const p = (time / 3 + i / 3) % 1;
    compose(out, BONE.steam + i, BREWERY[0] + 0.45 + p * 0.2, GROUND + 1.45 + p * 0.75, BREWERY[1] - 0.3, Math.sin(p * Math.PI) ** 0.7 * (0.7 + p));
  }
  const drift = Math.sin((time / TOTAL) * TAU) * 0.55;
  compose(out, BONE.cloud, 4.3 + drift, 2.6, -2.3, 1.15);
  compose(out, BONE.cloud + 1, -4.3 - drift * 0.8, 2.5, -2.4, 1, 1.2);

  for (let i = 0; i < COINS; i += 1) {
    const start = 15.0 + i * 0.19;
    const p = seg(time, start, start + 1.25);
    const along = smooth(p);
    compose(
      out, BONE.coin + i,
      lerp(PLACES.farm[0] + 0.2, BREWERY[0], along),
      GROUND + 1.0 + Math.sin(along * Math.PI) * 1.3 + along * 0.3,
      lerp(PLACES.farm[1], BREWERY[1] + 0.05, along),
      Math.min(1, Math.sin(p * Math.PI) * 2.2) * 1.5, time * 3.4 + i, 1.35,
    );
  }

  const cities = [
    [BONE.munich, PLACES.munich, pop(time, 0.1) + pop(time, 4.1) + pop(time, 16.6)],
    [BONE.berlin, PLACES.berlin, pop(time, 8.2)],
    [BONE.vienna, PLACES.vienna, pop(time, 4.4) + pop(time, 7.2)],
    [BONE.farm, PLACES.farm, pop(time, 9.0) + pop(time, 11.9) + pop(time, 14.9)],
  ];
  for (const [bone, [x, z], bounce] of cities) compose(out, bone, x, GROUND, z, CITY * (1 - bounce * 0.35), 0, 0, 0, 1 + bounce * 1.4);
  return out;
}

/** Expanding rings on the map: [x, z, radius, strength]. Two from Munich (40 %)
 *  and two from Vienna (20 %), so Vienna's are half as strong. */
export function poseWaves(time, out) {
  const sources = [[PLACES.munich, 3.7, 1], [PLACES.munich, 5.0, 1], [PLACES.vienna, 4.0, 0.5], [PLACES.vienna, 5.3, 0.5]];
  sources.forEach(([[x, z], start, signal], i) => {
    const p = seg(time, start, start + 2.5);
    out.set([x, z, p * (1.6 + 3 * signal), p > 0 && p < 1 ? Math.sin(p * Math.PI) ** 0.6 * (0.45 + 0.55 * signal) : 0], i * 4);
  });
  return out;
}

/** The three bids: [drawn, opacity] per arc (Vienna, Berlin, farm). */
export function poseArcs(time, out) {
  const lost = 1 - smooth(seg(time, 11.4, 12.2));
  out.set([
    smooth(seg(time, 7.2, 8.6)), lost,
    smooth(seg(time, 8.0, 9.2)), lost,
    smooth(seg(time, 8.8, 9.8)), 1 - smooth(seg(time, 14.4, 15)),
  ]);
  return out;
}

// --- labels ------------------------------------------------------------------
const below = ([x, z], reach) => [x, 0.1, z + reach];

/** World points of the labels on the page. */
export function anchorsAt(time) {
  const crate = crateAt(time);
  return {
    munich: below([PLACES.munich[0] + 0.7, PLACES.munich[1]], 1.4),
    berlin: below(PLACES.berlin, 1.1),
    vienna: below(PLACES.vienna, 1.15),
    farm: below(PLACES.farm, 1.8),
    batch: [crate.x - 0.75, crate.y + 0.3, crate.z],
  };
}
