// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import { test, expect } from '@playwright/test';

// The lab API is same-origin in production (Traefik routes /api/* to it).
const isApi = (url: URL) => url.pathname.startsWith('/api/');

// Non-GET requests the page attempts against the public API are recorded here
// and asserted empty after each test: a `throw` inside a route handler only
// produces an unhandled rejection and cannot fail the test.
let publicWrites: string[] = [];

test.beforeEach(async ({ page }) => {
  publicWrites = [];
  await page.route('**/assets/js/config.js', (route) => route.fulfill({
    contentType: 'application/javascript',
    body: "window.LOCALLOOP_CONFIG = { apiBase: window.location.origin };",
  }));
  await page.route(isApi, (route) => {
    if (route.request().method() !== 'GET') {
      publicWrites.push(`${route.request().method()} ${route.request().url()}`);
      return route.abort();
    }
    const url = route.request().url();
    const body = url.endsWith('/health') ? { status: 'ok', db: 'ok', uptime: 60 } : [];
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      headers: { 'access-control-allow-origin': '*' },
      body: JSON.stringify(body),
    });
  });
});

test.afterEach(() => {
  expect(publicWrites).toEqual([]);
});

test('demo city page frames the sample portal', async ({ page }) => {
  await page.goto('/platform/demo-city/');

  await expect(
    page.getByRole('heading', { name: /DEMO City/i })
  ).toBeVisible();
  await expect(page.getByText(/no public deployment/i)).toBeVisible();
  await expect(page.getByText(/Public material registration is disabled/i)).toBeVisible();
  await expect(page.getByRole('tablist', { name: /Protocol flow data/i })).toBeVisible();
});

test('demo flow tabs support roving keyboard focus without API writes', async ({ page }) => {
  await page.goto('/platform/demo-city/');
  await expect(page.locator('[data-demo-city]')).toHaveAttribute('data-demo-ready', 'true');
  const materials = page.getByRole('tab', { name: 'Materials' });
  await expect(materials).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('tabpanel', { name: 'Materials' })).toBeVisible();
  await materials.press('End');
  await expect(page.getByRole('tab', { name: 'Transfers' })).toBeFocused();
  await expect(page.getByRole('tabpanel', { name: 'Transfers' })).toBeVisible();
});

test('labels API rate limiting accurately instead of reporting an unreachable backend', async ({ page }) => {
  await page.unroute(isApi);
  await page.route(isApi, (route) => {
    if (route.request().url().endsWith('/health')) {
      return route.fulfill({
        status: 429,
        contentType: 'application/json',
        headers: { 'access-control-allow-origin': '*' },
        body: JSON.stringify({ error: 'Too Many Requests' }),
      });
    }
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      headers: { 'access-control-allow-origin': '*' },
      body: '[]',
    });
  });

  await page.goto('/platform/demo-city/');

  await expect(page.getByText(/API request limit reached/i)).toBeVisible();
  await expect(page.getByText(/^Backend unreachable$/i)).toHaveCount(0);
});

test('a degraded node (health 503 with a JSON body) is not reported as unreachable', async ({ page }) => {
  await page.unroute(isApi);
  await page.route(isApi, (route) => {
    const health = route.request().url().endsWith('/health');
    return route.fulfill({
      status: health ? 503 : 200,
      contentType: 'application/json',
      headers: { 'access-control-allow-origin': '*' },
      body: health ? JSON.stringify({ status: 'degraded', db: 'error', redis: 'ok' }) : '[]',
    });
  });

  await page.goto('/platform/demo-city/');

  await expect(page.locator('.demo-heartbeat')).toContainText(/Node degraded/i);
  await expect(page.locator('.demo-heartbeat')).toContainText(/DB: error/i);
  await expect(page.getByText(/^Backend unreachable$/i)).toHaveCount(0);
});

test('rate limiting produces the same actionable messaging for stats and collection panels, not just the heartbeat', async ({ page }) => {
  await page.unroute(isApi);
  await page.route(isApi, (route) => route.fulfill({
    status: 429,
    contentType: 'application/json',
    headers: { 'access-control-allow-origin': '*' },
    body: JSON.stringify({ error: 'Too Many Requests' }),
  }));

  await page.goto('/platform/demo-city/');

  await expect(page.locator('[data-demo-stats]').getByText(/API request limit reached/i)).toBeVisible();
  await expect(page.locator('[data-demo-materials]').getByText(/API request limit reached/i)).toBeVisible();
  await expect(page.locator('[data-demo-stats]').getByText(/^Stats unavailable\.$/i)).toHaveCount(0);
  await expect(page.locator('[data-demo-materials]').getByText(/^Materials unavailable\.$/i)).toHaveCount(0);
});

test('SSE messages refresh their matching panel and the stream indicator recovers after a transient error', async ({ page }) => {
  await page.addInitScript(() => {
    class TestEventSource {
      static instances: TestEventSource[] = [];
      listeners = new Map<string, ((event: MessageEvent) => void)[]>();
      onmessage: ((event: MessageEvent) => void) | null = null;
      onerror: (() => void) | null = null;
      onopen: (() => void) | null = null;
      readyState = 1;
      constructor() { TestEventSource.instances.push(this); }
      addEventListener(type: string, listener: (event: MessageEvent) => void) {
        this.listeners.set(type, [...(this.listeners.get(type) || []), listener]);
      }
      // The backend writes unnamed `data:` frames whose JSON names the event
      // type (loopStream.ts), so only `onmessage` and 'message' listeners fire.
      emit(type: string, data: Record<string, unknown>) {
        const event = { data: JSON.stringify({ type, ...data }) } as MessageEvent;
        this.onmessage?.(event);
        for (const listener of this.listeners.get('message') ?? []) listener(event);
      }
      close() {}
    }
    window.EventSource = TestEventSource as unknown as typeof EventSource;
    (window as typeof window & { testEventSource: typeof TestEventSource }).testEventSource = TestEventSource;
  });

  const requestCounts: Record<string, number> = {};
  await page.unroute(isApi);
  await page.route(isApi, (route) => {
    const pathname = new URL(route.request().url()).pathname;
    requestCounts[pathname] = (requestCounts[pathname] || 0) + 1;
    const body = pathname === '/health' ? { status: 'ok', db: 'ok', uptime: 60 } : [];
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      headers: { 'access-control-allow-origin': '*' },
      body: JSON.stringify(body),
    });
  });

  await page.goto('/platform/demo-city/');
  await expect(page.locator('[data-demo-city]')).toHaveAttribute('data-demo-ready', 'true');

  // One request per list feeds its table and its numbers.
  await expect(page.locator('[data-demo-stats] .demo-stat-value')).toHaveText(['0', '0', '0', '0']);
  for (const path of ['/api/v1/material', '/api/v1/offer', '/api/v1/match', '/api/v1/transfer']) {
    expect(requestCounts[path], path).toBe(1);
  }

  const dot = page.locator('.demo-stream-dot');
  await expect(dot).toHaveClass(/demo-stream-dot-offline/);
  await expect(dot).toHaveText('Connecting');
  await page.evaluate(() => (window as any).testEventSource.instances.at(-1).onopen?.());
  await expect(dot).toHaveClass(/demo-stream-dot-live/);
  await expect(dot).toHaveText('Connected. Waiting for the next lab event.');

  const offerBefore = requestCounts['/api/v1/offer'] || 0;
  const matchBefore = requestCounts['/api/v1/match'] || 0;
  const transferBefore = requestCounts['/api/v1/transfer'] || 0;

  await page.evaluate(() => {
    const stream = (window as any).testEventSource.instances.at(-1);
    stream.emit('offer.created', { entity_id: 'offer-1' });
    stream.emit('match.created', { entity_id: 'match-1' });
    stream.emit('transfer.created', { entity_id: 'transfer-1' });
  });

  await expect.poll(() => requestCounts['/api/v1/offer'] || 0).toBeGreaterThan(offerBefore);
  await expect.poll(() => requestCounts['/api/v1/match'] || 0).toBeGreaterThan(matchBefore);
  await expect.poll(() => requestCounts['/api/v1/transfer'] || 0).toBeGreaterThan(transferBefore);
  await expect(page.locator('.demo-stream-entry')).toHaveCount(3);

  await page.evaluate(() => (window as any).testEventSource.instances.at(-1).onerror?.());
  await expect(dot).toHaveClass(/demo-stream-dot-offline/);
  await expect(dot).toHaveText('Not connected. Trying again.');

  await page.evaluate(() => (window as any).testEventSource.instances.at(-1).onopen?.());
  await expect(dot).toHaveClass(/demo-stream-dot-live/);

  // A non-200 answer closes the EventSource for good: the page has to open a
  // new one, and reload the lists because missed events are not replayed.
  const opened = await page.evaluate(() => {
    const streams = (window as any).testEventSource.instances;
    streams.at(-1).readyState = 2;
    streams.at(-1).onerror?.();
    return streams.length;
  });
  await expect.poll(() => page.evaluate(() => (window as any).testEventSource.instances.length), { timeout: 7000 }).toBe(opened + 1);
  const lists = ['/api/v1/offer', '/api/v1/match', '/api/v1/transfer'];
  const before = lists.map((path) => requestCounts[path] || 0);
  await page.evaluate(() => (window as any).testEventSource.instances.at(-1).onopen?.());
  for (const [index, path] of lists.entries()) {
    await expect.poll(() => requestCounts[path] || 0).toBeGreaterThan(before[index]);
  }
});

test('offers show their product and mark a past end date', async ({ page }) => {
  const offer = { from_city: 'DEMO Munich', to_city: 'DEMO Berlin', quantity_value: '1', quantity_unit: 'piece', status: 'open' };
  await page.route((url) => url.pathname === '/api/v1/offer', (route) => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify([
      { ...offer, id: 'OFR-PAST', product_id: 'PRD-DE-MUC-2025-CHAIR-000001', available_until: '2026-01-01T00:00:00Z' },
      { ...offer, id: 'OFR-OPEN', material_id: 'MAT-DE-MUC-2025-PLASTIC-000001', available_until: '2099-01-01T00:00:00Z' },
    ]),
  }));
  await page.goto('/platform/demo-city/');
  const row = (id: string) => page.locator('[data-demo-offers] tr', { hasText: id });
  await expect(row('OFR-PAST')).toContainText('PRD-DE-MUC-2025-CHAIR-000001');
  await expect(row('OFR-PAST')).toContainText('(past)');
  await expect(row('OFR-OPEN')).toContainText('MAT-DE-MUC-2025-PLASTIC-000001');
  await expect(row('OFR-OPEN')).not.toContainText('(past)');
  await expect(page.getByText('These sample offers have passed their end date.')).toHaveCount(0);
});

test('a list that fails leaves the others alone and can be loaded again', async ({ page }) => {
  let failing = true;
  await page.route((url) => url.pathname === '/api/v1/material', (route) => route.fulfill({
    status: failing ? 500 : 200,
    contentType: 'application/json',
    body: '[]',
  }));
  await page.goto('/platform/demo-city/');
  const values = page.locator('[data-demo-stats] .demo-stat-value');
  await expect(values).toHaveText(['—', '0', '0', '0']);
  failing = false;
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(values).toHaveText(['0', '0', '0', '0']);
});

test('the city filter works on the loaded records without a request', async ({ page }) => {
  let requests = 0;
  await page.route((url) => url.pathname === '/api/v1/material', (route) => {
    requests += 1;
    const material = { quantity_value: '392.6', quantity_unit: 'piece', origin_city: 'DEMO Munich', quality: '0.5', available_from: '2026-05-27T09:37:33Z' };
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify([
        { ...material, id: 'MAT-DE-MUC-2025-PAPER-000001', category: 'paper-clean' },
        { ...material, id: 'MAT-DE-MUC-2025-GLASS-000002', category: 'glass-clear', quantity_value: '1' },
      ]),
    });
  });
  await page.goto('/platform/demo-city/');
  const materials = page.locator('[data-demo-materials]');
  await expect(materials.locator('tbody tr')).toHaveCount(2);
  await expect(materials.locator('tbody tr').first()).toContainText('392.6 pieces');
  await page.getByRole('button', { name: 'Berlin' }).click();
  await expect(materials).toHaveText('No sample materials from Berlin at the moment.');
  await page.getByRole('button', { name: 'Munich' }).click();
  await expect(materials).toContainText('All 2 records from Munich.');
  expect(requests).toBe(1);
});
