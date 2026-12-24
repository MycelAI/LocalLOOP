// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import { TOTAL } from './timeline.js';

/** The same on the page and in the worker, whose performance.now() differ. */
export const now = () => performance.timeOrigin + performance.now();

/** The moment a clock shows: it loops, or runs up to `until` and stays there. */
export function clockTime({ playing, time, at, until }) {
  if (!playing) return time;
  const t = time + Math.max(0, now() - at) / 1000;
  return until === undefined ? t % TOTAL : Math.min(t, until);
}
