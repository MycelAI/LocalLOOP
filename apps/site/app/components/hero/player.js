// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

// Draws the scene on a canvas against a shared clock. The page and the worker
// each work out the current time from the same { playing, time, at } message,
// so a busy page never holds up the picture.

import { createRenderer } from './renderer.js';
import { TOTAL } from './timeline.js';

export const now = () => performance.timeOrigin + performance.now();
export const clockTime = ({ playing, time, at }) => (playing ? (time + Math.max(0, now() - at) / 1000) % TOTAL : time);

// Share of the display's resolution. Lowered while frames take too long; a
// paused picture is always drawn in full.
const QUALITY = [1, 0.8, 0.62, 0.5];
const SLOW_FRAME = 24;

export function createPlayer(canvas, size, report) {
  let renderer = createRenderer(canvas);
  let box = size;
  let clock = { playing: false, time: 0, at: 0 };
  let tilt = [0, 0];
  let quality = 0;
  let raf = 0;
  let last = 0;
  let slow = 0;
  let ready = false;

  const fit = () => {
    const share = box.ratio * (clock.playing ? QUALITY[quality] : 1);
    renderer.resize(box.width * share, box.height * share);
  };
  const paint = () => {
    renderer.draw(clockTime(clock), tilt);
    if (ready) return;
    ready = true;
    report('ready');
  };
  const tick = (stamp) => {
    raf = 0;
    if (!renderer) return;
    const gap = stamp - last;
    last = stamp;
    // Ignore the first frames and pauses; about a second of slow frames counts.
    if (gap < 400) slow = Math.max(0, slow + (gap > SLOW_FRAME ? gap : -gap * 2));
    if (slow > 1200 && quality < QUALITY.length - 1) {
      quality += 1;
      slow = 0;
      fit();
    }
    paint();
    if (clock.playing) schedule();
  };
  const schedule = () => {
    if (!raf && renderer) raf = requestAnimationFrame(tick);
  };

  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    cancelAnimationFrame(raf);
    raf = 0;
    renderer = null;
    ready = false;
    report('lost');
  });
  canvas.addEventListener('webglcontextrestored', () => {
    renderer = createRenderer(canvas);
    fit();
    schedule();
  });
  fit();

  return {
    setClock(next) {
      const switched = next.playing !== clock.playing;
      clock = next;
      if (switched && quality > 0 && renderer) fit();
      schedule();
    },
    setTilt(next) {
      tilt = next;
      schedule();
    },
    setSize(next) {
      box = next;
      if (renderer) fit();
      schedule();
    },
    dispose() {
      cancelAnimationFrame(raf);
      renderer?.dispose();
      renderer = null;
    },
  };
}
