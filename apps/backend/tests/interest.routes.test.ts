// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import { describe, expect, it } from 'bun:test';
import Fastify from 'fastify';
import { registerInterestRoutes } from '../src/routes/interest';

const buildApp = () => {
  const app = Fastify({ logger: false });
  const data = [{
    id: 1,
    name: 'Alex',
    organization: 'Loop City',
    role: null,
    country: 'DE',
    city: 'Berlin',
    website: null,
    email: null,
    message: null,
    is_demo: true,
    created_at: new Date().toISOString(),
  }];

  const deps = {
    insertInterest: async () => ({ id: 2, created_at: new Date().toISOString() }),
    listInterests: async () => data,
    countInterests: async () => data.length,
    enqueueInterest: async () => undefined,
    broadcastInterest: () => undefined,
  };

  return { app, deps };
};

describe('interest routes', () => {
  it('lists public interests', async () => {
    const { app, deps } = buildApp();
    await registerInterestRoutes(app, deps);

    const response = await app.inject({ method: 'GET', url: '/api/interest' });
    expect(response.statusCode).toBe(200);

    const payload = response.json();
    expect(payload.total).toBe(1);
    expect(payload.results[0].name).toBe('Alex');
  });

  it('rejects invalid interest submission', async () => {
    const { app, deps } = buildApp();
    await registerInterestRoutes(app, deps);

    const response = await app.inject({
      method: 'POST',
      url: '/api/interest',
      payload: { name: 'J' },
    });

    expect(response.statusCode).toBe(400);
  });

  it('accepts valid interest submission', async () => {
    const { app, deps } = buildApp();
    await registerInterestRoutes(app, deps);

    const response = await app.inject({
      method: 'POST',
      url: '/api/interest',
      payload: { name: 'Jane Doe', consentPublic: true },
    });

    expect(response.statusCode).toBe(201);
    const payload = response.json();
    expect(payload.id).toBe(2);
  });

  it('queues only id and timestamp, never the submitted data', async () => {
    const { app, deps } = buildApp();
    const queued: unknown[] = [];
    await registerInterestRoutes(app, { ...deps, enqueueInterest: async (payload) => { queued.push(payload); } });

    const response = await app.inject({
      method: 'POST',
      url: '/api/interest',
      payload: { name: 'Jane Doe', email: 'jane@example.com', message: 'hello', shareEmail: false },
    });

    expect(response.statusCode).toBe(201);
    expect(queued.length).toBe(1);
    expect(Object.keys(queued[0] as object).sort()).toEqual(['created_at', 'id']);
  });

  it('announces only listed entries on the public stream', async () => {
    const { app, deps } = buildApp();
    let announced = 0;
    const stored: boolean[] = [];
    await registerInterestRoutes(app, {
      ...deps,
      insertInterest: async (input) => { stored.push(input.consentPublic); return { id: 2, created_at: new Date().toISOString() }; },
      broadcastInterest: () => { announced += 1; },
    });
    const post = (payload: object) => app.inject({ method: 'POST', url: '/api/interest', payload });

    expect((await post({ name: 'Jane Doe' })).statusCode).toBe(201);
    expect((await post({ name: 'Jane Doe', consentPublic: false })).statusCode).toBe(201);
    expect(announced).toBe(0);
    expect((await post({ name: 'Jane Doe', consentPublic: true })).statusCode).toBe(201);
    expect(announced).toBe(1);
    expect(stored).toEqual([false, false, true]);
  });
});
