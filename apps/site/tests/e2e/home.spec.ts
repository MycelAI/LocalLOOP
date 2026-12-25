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

for (const [width, height] of [[1440, 900], [1180, 700], [1920, 1200]]) {
  test(`the line beside the steps ends where the reader is, at ${width} × ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    await expect(page.locator('[data-story="live"]')).toBeVisible();
    // How far each part of the line is filled, and where its filled end is on the screen.
    const line = () => page.locator(steps).evaluateAll((items) => items.slice(0, -1).map((item) => {
      const style = getComputedStyle(item, '::after');
      const share = new DOMMatrix(style.transform).d;
      return { share, end: item.getBoundingClientRect().top + Number.parseFloat(style.top) + Number.parseFloat(style.height) * share };
    }));
    const numberAt = (index: number, share: number) => page.evaluate(([i, at]) => {
      const box = document.querySelectorAll('.story-step-number')[i].getBoundingClientRect();
      window.scrollTo({ top: window.scrollY + box.top - window.innerHeight * at, behavior: 'instant' });
    }, [index, share]);

    // Before the first step nothing is filled and no step is marked.
    await numberAt(0, 0.8);
    await expect(page.locator('.story-step.is-current')).toHaveCount(0);
    expect((await line()).every(({ share }) => share === 0)).toBe(true);
    for (const index of [0, 1, 2, 3, 4, 2, 0]) {
      await numberAt(index, 0.4);
      await expect(page.locator('.story-step.is-current')).toHaveAttribute('data-story-step', String(index));
      await expect(page.locator('.hero-step.is-active')).toHaveAccessibleName(new RegExp(`^Step ${index + 1}:`));
      const parts = await line();
      for (const [i, { share, end }] of parts.entries()) {
        if (i < index) expect(share, `part ${i + 1} at step ${index + 1}`).toBe(1);
        else if (i > index) expect(share, `part ${i + 1} at step ${index + 1}`).toBe(0);
        else expect(Math.abs(end - height * 0.66), `end of the line at step ${index + 1}`).toBeLessThan(3);
      }
    }
  });
}

test('a window widened below the story shows the last step', async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 800 });
  await page.goto('/');
  await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }));
  await page.setViewportSize({ width: 1400, height: 900 });
  await expect(page.locator('.story-step.is-current')).toHaveAttribute('data-story-step', '4');
  await expect(page.locator('.hero-step.is-active')).toHaveAccessibleName(/^Step 5:/);
});
