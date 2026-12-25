// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

// What the labels on the island say per chapter, for the live scene and for the
// still image of each step. All figures: SPECIFICATION.md, section 12.1.
export const PLACE_LABELS = [
  { id: 'munich', name: 'Munich', notes: { 1: 'signal 40%' } },
  { id: 'berlin', name: 'Berlin', notes: { 2: 'LoopCost 103', 3: 'LoopCost 103' } },
  { id: 'vienna', name: 'Vienna', notes: { 1: 'signal 20%', 2: 'LoopCost 104', 3: 'LoopCost 104' } },
  { id: 'farm', name: 'Farm', notes: { 2: 'LoopCost 50', 3: 'lowest: 50', 4: 'pays 50 LC' }, from: 2 },
];
export const COST = [['Base price', '60'], ['Munich signal 40%', '+24'], ['Vienna signal 20%', '+12'], ['Distance 400 km', '+8']];
export const BATCH = { id: 'MAT-DE-MUC-2025-FOOD-B847F3', note: '500 kg spent grain' };

export const percent = (value) => `${(value * 100).toFixed(2)}%`;
