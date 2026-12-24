// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import { afterEach, describe, expect, it } from 'bun:test';
import Fastify from 'fastify';
import { registerLoopProtocolParsers } from '../src/protocol';
import { registerLoopRoutes } from '../src/routes/loop';
import { registerLoopSchemas } from '../src/schemas/loopSchemas';
import example from '../../../protocol/examples/12-material-dna-dpp-extensions.json';
import { apiKeyHeader, useTestApiKey } from './testApiKey';
import { fakeInsertLoopEvidence, fakeWithTransaction } from './testEvidence';

useTestApiKey();

const originalEnv = { ...process.env };
afterEach(() => { process.env = { ...originalEnv }; });

describe('request body limit', () => {
  it('defaults to 64 KiB', async () => {
    process.env = { ...originalEnv };
    delete process.env.BODY_LIMIT;
    const { config } = await import(`../src/config.ts?case=${Math.random()}`);
    expect(config.bodyLimit).toBe(65536);
  });

  it('accepts the largest protocol example and rejects a padded one with 413', async () => {
    const app = Fastify({ logger: false, bodyLimit: 65536 });
    registerLoopProtocolParsers(app);
    registerLoopSchemas(app);
    let stored = 0;
    await registerLoopRoutes(app, {
      createLoopMaterial: async () => { stored += 1; return { id: example.id, created_at: new Date().toISOString() }; },
      insertLoopEvent: async () => ({ id: 1, created_at: new Date().toISOString() }),
      insertLoopEvidence: fakeInsertLoopEvidence,
      withTransaction: fakeWithTransaction,
      broadcastLoopEvent: () => undefined,
    } as never);
    const post = (payload: object) => app.inject({ method: 'POST', url: '/api/v1/material', headers: apiKeyHeader, payload });

    expect((await post(example)).statusCode).toBe(201);
    expect((await post({ ...example, junk: 'x'.repeat(70000) })).statusCode).toBe(413);
    expect(stored).toBe(1);
  });
});
