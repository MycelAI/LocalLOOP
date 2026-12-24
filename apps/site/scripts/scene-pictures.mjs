// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

// The page pictures: moments and views of the model island on the home page.
// `at` is the point the camera looks at; render-hero-still.mjs draws them.
import { BREWERY, PLACES } from '../app/components/hero/timeline.js';

const near = ([x, z], y = 0.9, dx = 0, dz = 0) => ({ x: x + dx, y, z: z + dz });

export const PICTURE_ASPECT = 4 / 3;
export const PICTURES = {
  'what-is-loop': { time: 10.6, at: { x: 0, y: 0.35, z: 0.4 }, yaw: 0.5, pitch: 0.6, dist: 30 },
  platform: { time: 5.1, at: { x: 0.2, y: 0.2, z: 0.4 }, yaw: -0.45, pitch: 0.62, dist: 29 },
  materialdna: { time: 2.1, at: near(BREWERY, 1.5), yaw: -0.3, pitch: 0.42, dist: 12 },
  productdna: { time: 4.6, at: near(PLACES.vienna, 1.0, 0.5), yaw: 0.1, pitch: 0.36, dist: 11 },
  loopcoin: { time: 16.1, at: { x: -1.6, y: 1.2, z: 2.3 }, yaw: 0.1, pitch: 0.5, dist: 16 },
  loopsignal: { time: 5.0, at: near(PLACES.munich, 0.3, 0.9), yaw: 0.1, pitch: 0.95, dist: 18 },
  loopcost: { time: 10.6, at: { x: 1.2, y: 1.6, z: 0.6 }, yaw: 0.2, pitch: 0.4, dist: 20 },
  'city-portals': { time: 0.02, at: near(PLACES.munich, 1.0, 0.3), yaw: 0.25, pitch: 0.4, dist: 11.5 },
  'demo-city': { time: 0.02, at: near(PLACES.berlin, 1.1, 0, 0.3), yaw: -0.2, pitch: 0.38, dist: 11 },
  scenarios: { time: 13.35, at: { x: -2.0, y: 0.3, z: 2.9 }, yaw: 0.25, pitch: 0.86, dist: 13 },
  interest: { time: 14.55, at: near(PLACES.farm, 0.6, 0.3, 0.3), yaw: 0.35, pitch: 0.46, dist: 10.5 },
  projects: { time: 0.02, at: { x: 0.1, y: 0, z: 0.1 }, yaw: 0.02, pitch: 1.25, dist: 32 },
  contribute: { time: 17.7, at: near(PLACES.farm, 0.7, 0.1), yaw: -0.35, pitch: 0.5, dist: 11 },
  protocol: { time: 10.6, at: { x: 0.2, y: 1.3, z: 0.4 }, yaw: -0.65, pitch: 0.45, dist: 21 },
  docs: { time: 0.02, at: near(BREWERY, 0.8), yaw: 0.55, pitch: 0.42, dist: 11 },
  library: { time: 1.6, at: near(BREWERY, 1.7), yaw: 0.6, pitch: 0.75, dist: 11 },
  governance: { time: 5.2, at: { x: 1.6, y: 0.3, z: 1.4 }, yaw: -0.35, pitch: 0.6, dist: 17 },
};
