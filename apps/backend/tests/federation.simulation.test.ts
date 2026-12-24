// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import { describe, expect, it } from 'bun:test';
import { probeDatabase } from './dbReady';
import { useTestApiKey } from './testApiKey';
import { config } from '../src/config';
import { pool } from '../src/db/pool';
import { buildServer } from '../src/server';
import { runFederationSimulation } from '../scripts/simulate-federation';

const dbReady = await probeDatabase('federation.simulation');

describe('two-node federation demo', () => {
  it('stops before the first request when no API key is set', async () => {
    config.auth.apiKey = undefined;
    await expect(runFederationSimulation('http://127.0.0.1:1', 'http://127.0.0.1:1')).rejects.toThrow('API_KEY');
  });

  it.skipIf(!dbReady)('registers the flow on node A and relays every step to node B', async () => {
    useTestApiKey();
    const nodes = [await buildServer({ logger: false }), await buildServer({ logger: false })];
    try {
      const [a, b] = await Promise.all(nodes.map((node) => node.listen({ port: 0, host: '127.0.0.1' })));
      const timeline = await runFederationSimulation(a, b);
      expect(timeline).toHaveLength(8);
      await pool.query('DELETE FROM loop_materials WHERE id = $1', [timeline[0]!.id]);
    } finally {
      await Promise.all(nodes.map((node) => node.close()));
    }
  }, 20_000);
});
