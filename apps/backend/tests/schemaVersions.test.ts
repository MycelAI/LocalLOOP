// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { FastifyInstance } from 'fastify';
import { runMigrations } from '../src/db/migrate';
import { pool } from '../src/db/pool';
import { buildServer } from '../src/server';

const example = (name: string) =>
  JSON.parse(readFileSync(join(import.meta.dir, '../../../protocol/examples', name), 'utf8')) as Record<string, unknown>;
const OLD_CONTEXT = 'https://loop.urbnia.com/projects/loop-protocol/contexts/loop-v0.2.0.jsonld';
const concrete = { ...example('21-concrete-lot.json'), id: 'MAT-DE-BER-2027-MINERAL-0A0B0C' };
const battery = { ...example('22-second-life-battery.json'), id: 'PRD-DE-MUC-2027-BATTERY-0A0B0C' };
const { battery: _facts, ...plain } = battery as Record<string, unknown>;
const old = { ...plain, '@context': OLD_CONTEXT, schema_version: '0.2.0', id: 'PRD-OLD-STYLE-0001' };

let app: FastifyInstance;
const send = (url: string, payload: Record<string, unknown>) => app.inject({ method: 'POST', url, payload });
const clean = async () => {
  await pool.query('DELETE FROM loop_materials WHERE id = $1', [concrete.id]);
  await pool.query('DELETE FROM loop_products WHERE id = ANY($1)', [[battery.id, old.id]]);
};

beforeAll(async () => {
  await runMigrations();
  await clean();
  app = await buildServer();
});
afterAll(async () => {
  await app.close();
  await clean();
});

describe('schema versions 0.2.0 and 0.3.0', () => {
  it('stores and returns a lot with a mineral category and a waste status', async () => {
    const created = await send('/api/v1/material', concrete);
    expect(created.statusCode).toBe(201);
    const read = await app.inject({ method: 'GET', url: `/api/v1/material/${concrete.id}` });
    expect(read.json()).toMatchObject(concrete);
  });

  it('stores and returns the battery block', async () => {
    expect((await send('/api/v1/product', battery)).statusCode).toBe(201);
    const read = await app.inject({ method: 'GET', url: `/api/v1/product/${battery.id}` });
    expect(read.json()).toMatchObject(battery);
  });

  it('checks product ids strictly only for payloads that declare 0.3.0', async () => {
    expect((await send('/api/v1/product', { ...battery, id: old.id })).statusCode).toBe(400);
    expect((await send('/api/v1/product', old)).statusCode).toBe(201);
  });
});
