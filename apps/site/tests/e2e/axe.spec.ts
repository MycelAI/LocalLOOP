// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import AxeBuilder from '@axe-core/playwright';
import { test, expect } from '@playwright/test';
// @ts-expect-error plain JavaScript module without type declarations
import { getCanonicalUrls } from '../../app/config/siteRoutes.js';

const isApi = (url: URL) => url.pathname.startsWith('/api/');
const routes = [...getCanonicalUrls().map(({ path }: { path: string }) => path), '/projects/loop-protocol/'];

test.beforeEach(async ({ page }) => {
  await page.route('**/assets/js/config.js', (route) => route.fulfill({
    contentType: 'application/javascript',
    body: 'window.LOCALLOOP_CONFIG = { apiBase: window.location.origin };',
  }));
  await page.route(isApi, (route) => {
    const { pathname } = new URL(route.request().url());
    const body = pathname.endsWith('/health') ? { status: 'ok', db: 'ok', uptime: 3600 }
      : pathname.endsWith('/metrics') ? { metrics: {}, startedAt: '2026-01-01T00:00:00Z', uptimeSeconds: 60 }
        : pathname.endsWith('/interest') ? { results: [] } : [];
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
  });
  await page.emulateMedia({ reducedMotion: 'reduce' });
});

for (const path of routes) {
  test(`no serious or critical accessibility issue on ${path}`, async ({ page }) => {
    await page.goto(path);
    await expect(page.locator('main')).toBeVisible();
    await expect(page.locator('.site-header .nav-section-link').first()).toBeAttached();
    const { violations } = await new AxeBuilder({ page }).analyze();
    const found = violations
      .filter(({ impact }) => impact === 'serious' || impact === 'critical')
      .flatMap(({ id, nodes }) => nodes.map((node) => `${id}: ${node.target.join(' ')} ${node.any[0]?.message ?? ''}`));
    expect(found).toEqual([]);
  });
}
