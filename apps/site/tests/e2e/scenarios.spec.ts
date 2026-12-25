// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import { test, expect } from '@playwright/test';
import data from '../../app/data/scenarios.json' with { type: 'json' };

test.describe('scenarios page without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('shows five described charts and the findings as exported', async ({ page }) => {
    await page.goto('/platform/scenarios/');
    await expect(page.locator('main .status-notice')).toContainText('Lab demo only. No city takes part.');

    const charts = page.locator('svg.scenario-chart');
    await expect(charts).toHaveCount(5);
    for (const chart of await charts.all()) await expect(chart).toHaveAttribute('aria-label', /table below/);

    expect(data.scenarios).toHaveLength(5);
    for (const { id, title, finding, limits, assumptions, before_after: changes } of data.scenarios) {
      const shown = page.locator(`[data-scenario-finding="${id}"]`);
      expect(await shown.textContent()).toBe(finding);
      expect(await shown.locator('.scenario-sentence').count()).toBeGreaterThan(1);
      const section = page.locator(`#${id}`);
      await expect(section).toContainText(limits[0]);
      const open = assumptions.filter((a: { no_source: boolean }) => a.no_source);
      await expect(section.locator('.scenario-factors li')).toHaveCount(open.length);
      await expect(section.locator('.scenario-factors')).toBeVisible();
      const table = page.getByRole('table', { name: `Before and after schema 0.3.0: ${title}` });
      await expect(table).toHaveCount(changes.length > 0 ? 1 : 0);
      for (const { measure, before, after } of changes) {
        const row = table.getByRole('row').filter({ hasText: measure });
        await expect(row.getByRole('cell').nth(1)).toHaveText(String(before));
        await expect(row.getByRole('cell').nth(2)).toHaveText(String(after));
      }
    }
  });
});

test('charts and tables stay inside a phone screen', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto('/platform/scenarios/');
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

test('values without a source stand directly under the chart on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/platform/scenarios/');
  for (const scenario of await page.locator('.scenario-top').all()) {
    const order = await scenario.evaluate((el) => [...el.children].map((child) => child.className));
    expect(order.slice(1)).toEqual(['scenario-assumed', 'scenario-says']);
    const [assumed, says] = await Promise.all(['.scenario-assumed', '.scenario-says'].map((s) => scenario.locator(s).boundingBox()));
    expect(assumed?.y).toBeLessThan(says?.y ?? 0);
  }
});
