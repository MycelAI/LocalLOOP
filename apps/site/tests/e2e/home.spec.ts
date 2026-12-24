// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import { test, expect } from '@playwright/test';

const steps = '[data-story-step]';

test('home page loads primary navigation', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/One city’s leftovers,\s*another city’s raw material/);
  await expect(page.getByText('Draft protocol · Lab demo only')).toBeVisible();

  await expect(page.locator('.nav-group')).toHaveCount(6);
  for (const name of ['Platform', 'Protocol', 'Library', 'Docs', 'Governance', 'Engage']) {
    await expect(page.locator('.nav-section-link', { hasText: name })).toBeVisible();
  }
  await expect(page.locator('.nav-section-link.nav-cta')).toContainText('Engage');
  await expect(page.locator(steps)).toHaveCount(5);
  await expect(page.locator('svg.scenario-chart')).toHaveCount(5);
});

test('phones show the first step without scrolling, and nothing is pinned', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(page.getByRole('link', { name: 'See how it works' })).toBeInViewport({ ratio: 1 });
  await expect(page.locator('.hero-figure')).not.toHaveCSS('position', 'sticky');
  for (const step of await page.locator(steps).all()) {
    await step.scrollIntoViewIfNeeded();
    await expect(step.locator('img')).toBeVisible();
  }
});

test('with reduced motion the story is a plain page with pictures', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.locator('.hero-figure')).not.toHaveCSS('position', 'sticky');
  for (const step of await page.locator(steps).all()) {
    await step.scrollIntoViewIfNeeded();
    await expect(step.locator('img')).toBeVisible();
  }
});

test('the story needs one canvas at most, and its links work from the keyboard', async ({ page }) => {
  await page.goto('/');
  for (const step of await page.locator(steps).all()) {
    const link = step.getByRole('link').last();
    await link.focus();
    await expect(link).toBeInViewport();
    expect(await page.locator('canvas').count()).toBeLessThanOrEqual(1);
  }
});
