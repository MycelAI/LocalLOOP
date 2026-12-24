// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import { test, expect } from '@playwright/test';

test('the first click on Play counts although the scene is still loading', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  // Everything requested from now on is the lazily loaded scene.
  await page.route('**/_next/static/**', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 500));
    await route.continue();
  });
  const caption = page.locator('.loop-anim-copy');
  await expect(caption).toHaveAttribute('aria-live', 'polite');
  await page.getByRole('button', { name: 'Play the animation' }).click();
  await expect(page.getByRole('button', { name: 'Pause the animation' })).toBeVisible({ timeout: 15_000 });
  await expect(caption).toHaveAttribute('aria-live', 'off');
});
