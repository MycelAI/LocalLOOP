// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import { test, expect } from '@playwright/test';

// The lab API is same-origin in production (Traefik routes /api/* to it).
const isApi = (url: URL) => url.pathname.startsWith('/api/');

const criticalRoutes = ['/', '/interest/', '/platform/demo-city/', '/platform/materialdna/'];

test.beforeEach(async ({ page }) => {
  // config.js picks http://127.0.0.1:8088 for localhost hosts (where Playwright
  // serves the build), so the public API base must be stubbed for the route
  // mock below to ever match; otherwise the pages hit a dead local port and the
  // mocks are inert.
  await page.route('**/assets/js/config.js', (route) => route.fulfill({
    contentType: 'application/javascript',
    body: "window.LOCALLOOP_CONFIG = { apiBase: window.location.origin };",
  }));
  await page.route(isApi, async (route) => {
    if (route.request().method() !== 'GET') {
      await route.fulfill({ status: 405, body: 'Public tests never write to the lab API.' });
      return;
    }
    const url = route.request().url();
    const body = url.endsWith('/health') ? { status: 'ok', db: 'ok', uptime: 3600 }
      : url.includes('/metrics') ? { metrics: {}, startedAt: '2026-01-01T00:00:00Z', uptimeSeconds: 60 }
      : url.includes('/interest') ? { results: [] } : [];
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
  });
});

test('critical routes expose one main, a page footer, and an activating skip link', async ({ page }) => {
  for (const route of criticalRoutes) {
    await page.goto(route);
    await expect(page.locator('main')).toHaveCount(1);
    await expect(page.getByRole('contentinfo')).toHaveCount(1);
    await expect(page.locator('main footer')).toHaveCount(0);
    const skip = page.getByRole('link', { name: 'Skip to main content' });
    await skip.focus();
    await expect(skip).toBeVisible();
    await skip.press('Enter');
    await expect(page.locator('#main-content')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.locator('#main-content :focus'), `first stop after the skip link on ${route}`).toHaveCount(1);
  }
});

test('mobile escape closes the menu and returns focus to its trigger', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const trigger = page.locator('.nav-toggle');
  await trigger.click();
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
});

test('legacy aliases redirect to canonical, noindex routes', async ({ page }) => {
  await page.goto('/engage/');
  await expect(page).toHaveURL(/\/interest\/?$/);
  for (const alias of ['/contribute/CODE_OF_CONDUCT.md', '/contribute/CODE_OF_CONDUCT.md/']) {
    await page.goto(alias);
    await expect(page).toHaveURL(/\/contribute\/?(#code-of-conduct)?$/);
  }
});

test('keyboard focus is visible on buttons and form fields', async ({ page }) => {
  const outline = (selector: string) =>
    page.locator(selector).first().evaluate((el) => {
      const style = getComputedStyle(el);
      return `${style.outlineStyle} ${style.outlineWidth}`;
    });
  for (const [path, selector] of [['/docs/lab-demo/', '.button.primary'], ['/interest/', '#name']]) {
    await page.goto(path);
    // One key press switches the browser to keyboard mode, so focus() shows the focus ring.
    await page.keyboard.press('Tab');
    await page.locator(selector).first().focus();
    expect(await outline(selector)).toBe('solid 3px');
  }
});
