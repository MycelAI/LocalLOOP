// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import { connect } from 'node:net';
import { describe, expect, it } from 'bun:test';
import { buildServer } from '../src/server';
import { broadcastLoopEvent, countLoopStreams } from '../src/realtime/loopStream';

const PATHS = ['/api/v1/stream', '/api/interest/stream'];
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function listen() {
  const app = await buildServer({ logger: false });
  await app.listen({ port: 0, host: '127.0.0.1' });
  return { app, port: (app.server.address() as { port: number }).port };
}

describe('SSE stream lifecycle', () => {
  it('app.close() ends open streams instead of waiting for the clients', async () => {
    const { app, port } = await listen();
    const responses = await Promise.all(PATHS.map((path) => fetch(`http://127.0.0.1:${port}${path}`)));
    expect(responses.map((response) => response.status)).toEqual([200, 200]);
    const started = Date.now();
    await app.close();
    expect(Date.now() - started).toBeLessThan(2000);
    await Promise.all(responses.map((response) => response.text().catch(() => '')));
  }, 15_000);

  it('answers HEAD with 404 at once and holds no slot', async () => {
    const app = await buildServer({ logger: false });
    const before = countLoopStreams();
    for (const url of PATHS) {
      expect((await app.inject({ method: 'HEAD', url })).statusCode).toBe(404);
    }
    expect(countLoopStreams()).toBe(before);
    await app.close();
  });

  it('drops a subscriber that stops reading', async () => {
    const { app, port } = await listen();
    const before = countLoopStreams();
    const socket = connect(port, '127.0.0.1');
    socket.on('error', () => {});
    socket.write('GET /api/v1/stream HTTP/1.1\r\nHost: localhost\r\n\r\n');
    await new Promise((resolve) => socket.once('data', resolve));
    socket.pause();
    expect(countLoopStreams()).toBe(before + 1);

    const data = 'x'.repeat(1024 * 1024);
    for (let index = 0; index < 40 && countLoopStreams() > before; index += 1) {
      broadcastLoopEvent({ data });
      await wait(10);
    }
    expect(countLoopStreams()).toBe(before);
    socket.destroy();
    await app.close();
  }, 20_000);
});
