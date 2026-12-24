// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import type { FastifyInstance } from 'fastify';
import { probeDatabase } from './dbReady';

// Client input that used to reach Postgres unchecked and come back as a
// retryable 500 internal_error carrying the raw engine message ("invalid
// input syntax for type bigint ..."). Each must be a 400 invalid request.
const dbReady = await probeDatabase('inputValidation');
const cursorOf = (parts: Record<string, unknown>) => `cur_${Buffer.from(`${JSON.stringify(parts)}                `).toString('base64url')}`;

let app: FastifyInstance;
beforeAll(async () => {
  const { buildServer } = await import('../src/server');
  app = await buildServer({ logger: false });
});
afterAll(async () => {
  await app?.close();
});

describe.skipIf(!dbReady)('evidence listing input', () => {
  for (const query of ['limit=2.5', 'since=garbage', `cursor=${cursorOf({ s: 'x' })}`]) {
    it(`GET /api/v1/evidence?${query.split('=')[0]}=<invalid> is a 400`, async () => {
      const response = await app.inject({ method: 'GET', url: `/api/v1/evidence?${query}` });
      expect(response.statusCode).toBe(400);
      expect(response.body).not.toContain('invalid input syntax');
    });
  }

  it('POST /api/v1/evidence/search rejects a fractional limit and a non-date since', async () => {
    for (const payload of [{ limit: 2.5 }, { since: 'garbage' }]) {
      const response = await app.inject({ method: 'POST', url: '/api/v1/evidence/search', payload });
      expect(response.statusCode).toBe(400);
    }
  });

  it('still accepts a valid since and limit', async () => {
    const response = await app.inject({ method: 'GET', url: '/api/v1/evidence?since=2026-01-01T00:00:00Z&limit=5' });
    expect(response.statusCode).toBe(200);
  });
});

describe.skipIf(!dbReady)('Core-DP material search input', () => {
  for (const filter of ['available_from_gte', 'available_from_lt', 'updated_since']) {
    it(`a non-date ${filter} filter is a 400`, async () => {
      const response = await app.inject({ method: 'POST', url: '/api/v1/material/search', payload: { limit: 5, filters: { [filter]: 'garbage' } } });
      expect(response.statusCode).toBe(400);
      expect(response.body).not.toContain('invalid input syntax');
    });
  }

  it('a cursor with mistyped fields is a 400', async () => {
    const response = await app.inject({ method: 'POST', url: '/api/v1/material/search', payload: { limit: 5, cursor: cursorOf({ u: 'abc', i: 1 }) } });
    expect(response.statusCode).toBe(400);
    expect(response.json().error?.code ?? response.json().code).toBe('invalid_request');
  });

  it('still accepts date-time filters', async () => {
    const response = await app.inject({ method: 'POST', url: '/api/v1/material/search', payload: { limit: 5, filters: { updated_since: '2026-01-01T00:00:00Z' } } });
    expect(response.statusCode).toBe(200);
  });
});

describe.skipIf(!dbReady)('values Postgres cannot store', () => {
  const nullCursor = `cur_${Buffer.from('null            ').toString('base64url')}`;
  for (const url of [
    '/api/v1/material/%00',
    '/api/v1/material?category=%00',
    '/api/cities/%00',
    '/api/interest?limit=1&search=%00',
    '/api/v1/evidence?since=0000-01-01T00:00:00Z&limit=1',
    '/api/v1/evidence?subject_id=%00&limit=1',
    `/api/v1/evidence?cursor=${nullCursor}`,
  ]) {
    it(`GET ${url} is a 400`, async () => {
      const response = await app.inject({ method: 'GET', url });
      expect(response.statusCode).toBe(400);
      expect(response.json().retryable ?? false).toBe(false);
    });
  }

  it('POST bodies are a 400 too', async () => {
    const search = await app.inject({ method: 'POST', url: '/api/v1/material/search', payload: { limit: 5, cursor: nullCursor } });
    expect(search.statusCode).toBe(400);
    const protocolSearch = await app.inject({ method: 'POST', url: '/api/v1/material/search', payload: { category: 'a\u0000' } });
    expect(protocolSearch.statusCode).toBe(400);
    const interest = await app.inject({ method: 'POST', url: '/api/interest', payload: { name: 'ab\u0000' } });
    expect(interest.statusCode).toBe(400);
  });
});

describe('strict search bodies', () => {
  const search = (route: string, payload: object) => app.inject({ method: 'POST', url: `/api/v1/${route}/search`, payload });

  it('rejects a misspelled filter instead of ignoring it', async () => {
    expect((await search('material', { categroy: 'plastic-*' })).statusCode).toBe(400);
  });

  it('rejects an entity_type that does not match the route', async () => {
    const response = await search('material', { entity_type: 'product', limit: 5 });
    expect(response.statusCode).toBe(400);
    expect(response.json().code).toBe('invalid_request');
  });

  it.skipIf(!dbReady)('accepts the entity_type the Core-DP contract requires', async () => {
    expect((await search('material', { entity_type: 'material', limit: 5 })).statusCode).toBe(200);
    expect((await search('product', { entity_type: 'product', limit: 5 })).statusCode).toBe(200);
  });
});

describe('Idempotency-Key length', () => {
  it('answers 400 INVALID_REQUEST for a key over 255 characters', async () => {
    const payload = {
      '@context': 'https://loop.urbnia.com/projects/loop-protocol/contexts/loop-v0.2.0.jsonld',
      '@type': 'MaterialDNA',
      schema_version: '0.2.0',
      id: 'MAT-DE-MUC-2026-PLASTIC-0000AA',
      category: 'plastic-pet',
      quantity: { value: 1, unit: 'kg' },
      origin_city: 'Munich',
      current_city: 'Munich',
      available_from: '2026-01-01T00:00:00Z',
    };
    const response = await app.inject({ method: 'POST', url: '/api/v1/material', headers: { 'idempotency-key': 'k'.repeat(300) }, payload });
    expect(response.statusCode).toBe(400);
    expect(response.json().error.code).toBe('INVALID_REQUEST');
    expect(response.json().error.message).toContain('idempotency-key');
  });
});

describe('toCoreDpError', () => {
  it('reports a Postgres data exception as invalid_request', async () => {
    const { toCoreDpError } = await import('../src/errors');
    const wrapped = toCoreDpError(Object.assign(new Error('invalid byte sequence'), { code: '22021' }));
    expect(wrapped).toMatchObject({ code: 'invalid_request', retryable: false });
  });

  it('logs an unexpected error but answers with a generic message', async () => {
    const { CoreDpError, toCoreDpError } = await import('../src/errors');
    const logged: unknown[] = [];
    const wrapped = toCoreDpError(new Error('invalid input syntax for type bigint: "3.5"'), { error: (obj) => logged.push(obj) });
    expect(wrapped.code).toBe('internal_error');
    expect(wrapped.message).toBe('Internal server error');
    expect(logged).toHaveLength(1);
    const own = new CoreDpError('invalid_request', 'Bad cursor');
    expect(toCoreDpError(own)).toBe(own);
  });
});
