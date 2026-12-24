// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

// Map geometry shared by the hero scene and the terrain bake script.
// World units: x east, y up, z south. Web Mercator, scaled so that the island
// covers central Europe from the Alps to the Baltic Sea.

const PX_PER_RAD = 1303.797; // Web Mercator, 8192 px around the globe
const WORLD_PER_PX = 0.04;
const MUNICH = { lon: 11.582, lat: 48.1351 };
const CENTRE = { px: 38, py: -70 };

const mercator = (lat) => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360));
const MUNICH_Y = mercator(MUNICH.lat);

/** Longitude and latitude to world [x, z]. */
export function toWorld(lon, lat) {
  const px = (((lon - MUNICH.lon) * Math.PI) / 180) * PX_PER_RAD;
  const py = -(mercator(lat) - MUNICH_Y) * PX_PER_RAD;
  return [(px - CENTRE.px) * WORLD_PER_PX, (py - CENTRE.py) * WORLD_PER_PX];
}

/** World [x, z] back to [longitude, latitude]. */
export function toLonLat(x, z) {
  const px = x / WORLD_PER_PX + CENTRE.px;
  const py = z / WORLD_PER_PX + CENTRE.py;
  const y = MUNICH_Y - py / PX_PER_RAD;
  return [MUNICH.lon + (px / PX_PER_RAD) * (180 / Math.PI), (Math.atan(Math.exp(y)) * 360) / Math.PI - 90];
}

// Pointy-top hexes with a corner radius of 0.25.
export const HEX_RADIUS = 0.25;
const STEP_X = Math.sqrt(3) * HEX_RADIUS;
const STEP_Z = 1.5 * HEX_RADIUS;
export const GRID = { cols: 33, rows: 35 };

export function hexCenter(col, row) {
  return [(col - (GRID.cols - 1) / 2 + (row % 2 ? 0.5 : 0)) * STEP_X, (row - (GRID.rows - 1) / 2) * STEP_Z];
}

/** A rounded, slightly uneven outline instead of a rectangular cut. */
export function insideIsland(x, z) {
  const wobble = Math.sin(x * 1.7 + z * 0.6) * 0.05 + Math.sin(z * 2.3 - x * 0.9) * 0.05;
  return Math.abs(x / 6.7) ** 2.8 + Math.abs(z / 6.2) ** 2.8 < 1 + wobble;
}

/** Distance from a point to the segment a-b. */
export function segmentDistance(x, z, [ax, az], [bx, bz]) {
  const dx = bx - ax;
  const dz = bz - az;
  const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(x - ax - dx * t, z - az - dz * t);
}
