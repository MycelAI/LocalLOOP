// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import { expect, test } from '@playwright/test';

for (const path of ['/protocol/spec/', '/protocol/changelog/', '/governance/rfcs/', '/docs/regulatory-alignment/', '/docs/threat-model/', '/docs/dpia-lite/']) {
  test(`${path} stays inside a phone screen`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 780 });
    await page.goto(path);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });
}

test('the contents of the specification stand beside the text, and are folded on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/protocol/spec/');
  const beside = page.locator('nav.doc-contents');
  const folded = page.locator('details.doc-contents-small');
  await expect(beside).toBeVisible();
  expect(await beside.getByRole('link').count()).toBeGreaterThan(10);
  await expect(folded).toBeHidden();

  await page.setViewportSize({ width: 360, height: 780 });
  await expect(beside).toBeHidden();
  await expect(folded.locator('summary')).toBeVisible();
  await expect(folded).toHaveJSProperty('open', false);
  await folded.locator('summary').click();
  await expect(folded.locator('a').first()).toBeVisible();
});
