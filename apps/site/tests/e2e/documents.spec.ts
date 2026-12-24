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
