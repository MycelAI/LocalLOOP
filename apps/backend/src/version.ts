// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import packageInfo from '../package.json';

/**
 * Single source of truth for the version strings this service reports.
 * `VERSION` is the package version (surfaced by /health, /api/metrics and the
 * OpenAPI document); `PROTOCOL_VERSION` is the LOOP specification baseline this
 * node implements (surfaced by /api/v1/node/info).
 */
export const VERSION: string = packageInfo.version;
export const PROTOCOL_VERSION = '0.3.0';

/** JSON-LD context of the messages this node writes itself. */
export const PROTOCOL_CONTEXT = 'https://loop.urbnia.com/projects/loop-protocol/contexts/loop-v0.3.0.jsonld';
