// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import { expect, test } from '@playwright/test';

const pages = [
  '/', '/protocol/', '/protocol/what-is-loop/', '/docs/', '/library/', '/governance/',
  '/platform/', '/platform/materialdna/', '/platform/productdna/', '/platform/loopcoin/',
  '/platform/loopsignal/', '/platform/loopcost/', '/platform/city-portals/',
  '/platform/demo-city/', '/platform/scenarios/', '/interest/', '/projects/', '/contribute/',
  '/docs/api/', '/docs/faq/', '/protocol/spec/', '/library/schemas/', '/library/schemas/offer/', '/library/examples/',
  '/governance/rfcs/', '/governance/solo-operator/', '/privacy/', '/impressum/',
];

for (const width of [320, 390, 800, 1280]) {
  test(`no page scrolls sideways at ${width} px`, async ({ page }) => {
    await page.route(/\/api\/(?!$)/, (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
    await page.setViewportSize({ width, height: 800 });
    for (const path of pages) {
      await page.goto(path);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), path).toBeLessThanOrEqual(0);
    }
  });
}

test('on a phone the row of section pages shows the current page', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const path of ['/platform/loopcost/', '/platform/scenarios/', '/docs/']) {
    await page.goto(path);
    await expect(page.locator('.section-tabs [aria-current]')).toBeInViewport({ ratio: 1 });
  }
});

test('on a wide screen every page of a section is in sight above the page', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  for (const path of ['/platform/', '/docs/faq/', '/protocol/spec/', '/governance/charter/', '/library/schemas/', '/interest/']) {
    await page.goto(path);
    const tabs = page.locator('.section-tabs a');
    expect(await tabs.count(), path).toBeGreaterThan(2);
    for (const tab of await tabs.all()) await expect(tab, path).toBeInViewport({ ratio: 1 });
    await expect(page.locator('.section-tabs [aria-current]')).toHaveAttribute('href', path);
  }
  await page.goto('/library/schemas/offer/');
  await expect(page.locator('.section-tabs [aria-current]')).toHaveText('Schemas');
});
