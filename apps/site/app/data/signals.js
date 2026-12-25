// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

// The signal values of the worked example (SPECIFICATION.md, section 6.1): name,
// value and key in the record. The lab node publishes the same ones at GET /api/v1/signals.
export const SIGNALS = [
  ['Organic food', 0.40, 'organic-food'],
  ['Old phones', 0.35, 'ewaste-phones'],
  ['PET plastic', 0.30, 'plastic-pet'],
  ['HDPE plastic', 0.25, 'plastic-hdpe'],
  ['Aluminium', 0.15, 'metal-aluminum'],
  ['Clear glass', 0.10, 'glass-clear'],
  ['Clean paper', 0.05, 'paper-clean'],
  ['All other materials', 0.05, 'default'],
];
