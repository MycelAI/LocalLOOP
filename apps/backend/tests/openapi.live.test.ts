// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import type { FastifyInstance } from 'fastify';
import { buildServer } from '../src/server';

// The live OpenAPI page (/docs) is what an integrator reads first, so it has to
// name the headers, statuses and content types the routes really use.
type Operation = {
  parameters?: { name: string; in: string }[];
  responses: Record<string, { content?: Record<string, unknown> }>;
};

let app: FastifyInstance;
let paths: Record<string, Record<string, Operation>>;

beforeAll(async () => {
  app = await buildServer({ logger: false });
  paths = (await app.inject({ method: 'GET', url: '/openapi.json' })).json().paths;
});
afterAll(async () => {
  await app.close();
});

const operation = (method: string, path: string) => {
  const found = paths[path]?.[method];
  if (!found) throw new Error(`${method} ${path} is not in the live OpenAPI document`);
  return found;
};
const names = (op: Operation, where: string) =>
  (op.parameters ?? []).filter((parameter) => parameter.in === where).map((parameter) => parameter.name.toLowerCase()).sort();

describe('live OpenAPI document', () => {
  it('names the §9.2 headers on both federate operations', () => {
    for (const path of ['/api/v1/federate/announce', '/api/v1/federate/offer']) {
      expect(names(operation('post', path), 'header')).toEqual(['x-node-id', 'x-node-signature', 'x-timestamp']);
    }
  });

  it('names Idempotency-Key, 401 and 503 on every write that supports them', () => {
    for (const entity of ['material', 'product', 'offer', 'match', 'transfer', 'material-status', 'transaction']) {
      const op = operation('post', `/api/v1/${entity}`);
      expect(names(op, 'header')).toContain('idempotency-key');
      expect(Object.keys(op.responses)).toEqual(expect.arrayContaining(['201', '400', '401', '409', '503']));
    }
  });

  it('lists only the filters each list route applies', () => {
    const expected = { material: ['category', 'limit'], product: ['category', 'limit'], offer: ['limit', 'status'], match: ['limit'], transfer: ['limit'] };
    for (const [entity, filters] of Object.entries(expected)) {
      expect(names(operation('get', `/api/v1/${entity}`), 'query')).toEqual(filters);
    }
  });

  it('shows JSON-LD answers as application/ld+json', () => {
    for (const [method, path, status] of [
      ['get', '/api/v1/signals', '200'],
      ['get', '/api/v1/node/info', '200'],
      ['get', '/api/v1/material/{id}', '200'],
      ['get', '/api/v1/product/{id}', '200'],
      ['get', '/api/v1/transaction/{id}', '200'],
      ['post', '/api/v1/transaction', '201'],
      ['post', '/api/v1/material', '201'],
      ['post', '/api/v1/product', '201'],
    ] as const) {
      expect(Object.keys(operation(method, path).responses[status]!.content ?? {})).toEqual(['application/ld+json']);
    }
  });

  it('lists the error statuses of the search routes and the handshake', () => {
    for (const path of ['/api/v1/material/search', '/api/v1/product/search', '/api/v1/evidence/search']) {
      expect(Object.keys(operation('post', path).responses)).toContain('400');
    }
    expect(Object.keys(operation('post', '/api/v1/federation/handshake').responses)).toEqual(expect.arrayContaining(['202', '400', '401', '503']));
  });
});
