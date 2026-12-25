// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import { test, expect } from '@playwright/test';

const steps = '[data-story-step]';

test('home page loads primary navigation', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/One city’s leftovers,\s*another city’s raw material/);
  await expect(page.getByText('Draft protocol · Lab demo only')).toBeVisible();

  await expect(page.locator('.nav-group')).toHaveCount(6);
  for (const name of ['Platform', 'Protocol', 'Library', 'Docs', 'Governance', 'Take part']) {
    await expect(page.locator('.nav-section-link', { hasText: name })).toBeVisible();
  }
  await expect(page.locator('.nav-section-link.nav-cta')).toContainText('Take part');
  await expect(page.locator(steps)).toHaveCount(5);
  await expect(page.locator('svg.scenario-chart')).toHaveCount(5);
});

test('the page explains how it works first and ends with a next step', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('main h2')).toHaveText([
    'How it works',
    'This is what gets shared',
    'of the small IT equipment collected in Germany was prepared for reuse in 2024.',
    'Would it help? Five models on public data',
    'What exists today, and what does not',
    'Where to go from here',
  ]);
  await expect(page.locator('main').getByRole('link').last()).toHaveText('Express interest');

  await expect(page.getByRole('link', { name: 'See how it works' })).toHaveAttribute('href', '#how');
  await page.getByRole('link', { name: 'Find your starting point' }).click();
  await expect(page).toHaveURL(/#paths$/);
  await expect(page.locator('h2#paths')).toBeInViewport();
});

test('the five models stand under their label and lead to their assumptions', async ({ page }) => {
  await page.goto('/');
  const band = page.getByRole('region', { name: 'Would it help? Five models on public data' });
  await expect(band.getByText('Lab demo only. No city takes part.')).toBeVisible();
  const cards = band.locator('.model-card');
  await expect(cards).toHaveCount(6);
  for (const card of (await cards.all()).slice(0, 5)) {
    await expect(card.locator('svg.scenario-chart')).toHaveCount(1);
    await expect(card.locator('h3 a')).toHaveAttribute('href', /^\/platform\/scenarios\/#[a-z-]+$/);
  }
  await expect(cards.last().getByRole('link')).toHaveAttribute('href', '/platform/scenarios/');
});

for (const [width, columns] of [[800, 2], [1440, 3]]) {
  test(`the model cards are equal and their charts start on one line at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    const cards = await page.locator('.model-card').evaluateAll((items) => items.map((item) => {
      const { width: wide, height, top } = item.getBoundingClientRect();
      return { wide, height, top, chart: item.querySelector('.model-chart-title + div')?.getBoundingClientRect().top };
    }));
    for (let start = 0; start < cards.length; start += columns) {
      const row = cards.slice(start, start + columns);
      for (const card of row) {
        expect(Math.abs(card.wide - cards[0].wide)).toBeLessThan(1);
        expect(Math.abs(card.height - row[0].height)).toBeLessThan(1);
        expect(Math.abs(card.top - row[0].top)).toBeLessThan(1);
        if (card.chart !== undefined) expect(Math.abs(card.chart - (row[0].chart ?? 0))).toBeLessThan(1);
      }
    }
  });
}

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

test('on tablets the text of a step stands beside its picture', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 1000 });
  await page.goto('/');
  for (const step of await page.locator(steps).all()) {
    const text = await step.locator('.story-step-text').boundingBox();
    const picture = await step.locator('.step-still').boundingBox();
    if (!text || !picture) throw new Error('a step has no box');
    expect(text.x + text.width).toBeLessThanOrEqual(picture.x);
  }
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('the scene is a picture without buttons', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.hero-figure .hero-stage-still img')).toBeVisible();
    await expect(page.locator('.hero-play')).toBeHidden();
    await expect(page.locator('.hero-step').first()).toBeHidden();
    await expect(page.locator('.step-still').first()).toBeVisible();
  });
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
