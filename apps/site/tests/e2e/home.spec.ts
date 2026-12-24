// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import { test, expect } from '@playwright/test';

test('home page loads primary navigation', async ({ page }) => {
  await page.goto('/');

  await expect(
    page.getByRole('heading', { name: /A draft protocol for\s*circular material exchange between cities/i })
  ).toBeVisible();

  await expect(page.locator('.nav-group')).toHaveCount(6);
  await expect(page.locator('.nav-section-link', { hasText: 'Platform' })).toBeVisible();
  await expect(page.locator('.nav-section-link', { hasText: 'Protocol' })).toBeVisible();
  await expect(page.locator('.nav-section-link', { hasText: 'Library' })).toBeVisible();
  await expect(page.locator('.nav-section-link', { hasText: 'Docs' })).toBeVisible();
  await expect(page.locator('.nav-section-link', { hasText: 'Governance' })).toBeVisible();
  await expect(page.locator('.nav-section-link', { hasText: 'Engage' })).toBeVisible();
  await expect(page.locator('.nav-section-link.nav-cta')).toContainText('Engage');

  await expect(page.getByRole('heading', { name: /How LOOP Works/i })).toBeVisible();
});
