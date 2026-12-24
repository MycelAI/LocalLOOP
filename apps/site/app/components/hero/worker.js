// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import { createPlayer } from './player.js';

let player;
const report = (type) => self.postMessage(type);

self.onmessage = ({ data }) => {
  try {
    if (data.canvas) player = createPlayer(data.canvas, data.size, report);
    if (data.size) player?.setSize(data.size);
    if (data.tilt) player?.setTilt(data.tilt);
    if (data.clock) player?.setClock(data.clock);
  } catch (error) {
    console.warn('hero scene:', error.message);
    report('failed');
  }
};
