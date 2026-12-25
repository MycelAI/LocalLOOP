// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import { test, expect, type Page } from '@playwright/test';

// None of these tests needs WebGL to work: a runner without it shows the still
// image, and that has to be a complete hero as well.

const sceneRequests = (page: Page) => {
  const urls: string[] = [];
  page.on('request', (request) => {
    if (request.resourceType() !== 'image' && /worker/i.test(request.url())) urls.push(request.url());
  });
  return urls;
};

test('the scene starts without any interaction', async ({ page }) => {
  const worker = page.waitForEvent('worker', { timeout: 15_000 });
  await page.goto('/');
  await worker;
});

test('with reduced motion only the still image loads until Play is pressed', async ({ page }) => {
  const requests = sceneRequests(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(3000); // longer than the idle start
  await expect(page.locator('canvas.hero-stage-canvas')).toHaveCount(0);
  expect(requests).toEqual([]);
  const still = page.locator('.hero-figure .hero-stage-still img');
  expect(await still.evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth > 0)).toBe(true);
  await expect(page.locator('.hero-figure .hero-label', { hasText: 'Munich' }).first()).toBeVisible();

  const worker = page.waitForEvent('worker', { timeout: 15_000 });
  await page.getByRole('button', { name: 'Play the animation' }).click();
  await worker;
});

test('without WebGL the still image stays and the steps tell the story', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(HTMLCanvasElement.prototype, 'transferControlToOffscreen', { value: undefined });
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.goto('/');
  await expect(async () => {
    await page.getByRole('button', { name: 'Step 3: LoopCost' }).click();
    await expect(page.locator('.hero-story-line')).toContainText('LoopCost', { timeout: 500 });
  }).toPass();
  await expect(page.locator('.hero-figure .hero-stage')).not.toHaveClass(/is-drawn/);
  await expect(page.locator('.hero-figure .hero-stage-still img')).toBeVisible();
  // A button that cannot do anything is not offered.
  await expect(page.getByRole('button', { name: 'Play the animation' })).toHaveCount(0);
});

test('a browser whose worker cannot draw waits for Play, then draws on the page', async ({ page }) => {
  await page.addInitScript(() => {
    window.Worker = class extends EventTarget {
      onmessage: ((event: { data: string }) => void) | null = null;
      postMessage() { setTimeout(() => this.onmessage?.({ data: 'failed' }), 0); }
      terminate() {}
    } as unknown as typeof Worker;
  });
  const player: string[] = [];
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(3000);
  await expect(page.locator('canvas.hero-stage-canvas')).toHaveCount(0);
  page.on('request', (request) => player.push(request.url()));
  await page.getByRole('button', { name: 'Play the animation' }).click();
  await expect.poll(() => player.filter((url) => url.includes('/_next/static/')).length).toBeGreaterThan(0);
});

test('Vienna’s bid adds up to the LoopCost of the worked example', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(async () => {
    await page.getByRole('button', { name: 'Step 3: LoopCost' }).click();
    await expect(page.locator('.hero-figure .hero-cost')).toBeVisible({ timeout: 500 });
  }).toPass();
  await expect(page.locator('.hero-figure .hero-cost-head dt')).toHaveText('Vienna’s bid');
  await expect(page.locator('.hero-figure .hero-label[data-anchor="vienna"]')).toHaveText('ViennaLoopCost 104');
  const values = (await page.locator('.hero-figure .hero-cost dd').allTextContents()).slice(1).map(Number);
  expect(values).toEqual([60, 24, 12, 8, 104]);
  expect(values.slice(0, 4).reduce((sum, value) => sum + value)).toBe(values[4]);
});

for (const width of [360, 1440]) {
  test(`hero controls are large enough and nothing overflows at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/');
    for (const button of await page.locator('.hero-play, .hero-step').all()) {
      const box = await button.boundingBox();
      expect(box?.width).toBeGreaterThanOrEqual(24);
      expect(box?.height).toBeGreaterThanOrEqual(24);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  });
}

for (const width of [1100, 1280, 1536, 1920, 2560]) {
  test(`the headline and the scene share the full page width at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto('/');
    const box = async (selector: string) => {
      const found = await page.locator(selector).boundingBox();
      if (!found) throw new Error(`${selector} has no box`);
      return found;
    };
    const content = await box('.hero-content');
    const title = await box('.hero-title');
    const figure = await box('.hero-figure');
    expect(content.width).toBeGreaterThan(width * 0.9);
    expect(title.x + title.width).toBeLessThanOrEqual(figure.x);
    expect(figure.x + figure.width).toBeGreaterThan(width * 0.94);
    expect(figure.width).toBeGreaterThan(width * 0.45);
  });
}

for (const [width, text] of [[320, 100], [360, 100], [390, 100], [601, 100], [800, 100], [1100, 100], [1180, 100], [1440, 100], [390, 150], [601, 150], [800, 150], [1180, 150], [1440, 150]]) {
  test(`hero labels do not cover each other at ${width}px with ${text} % text`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/');
    await page.evaluate((size) => { document.documentElement.style.fontSize = `${size}%`; }, text);
    // Without the scene the labels stay where the still image has the cities,
    // so start it and stop it again before stepping through the story.
    await page.getByRole('button', { name: 'Play the animation' }).click();
    const drawn = await page.locator('.hero-figure .hero-stage.is-drawn').waitFor({ timeout: 15_000 }).then(() => true, () => false);
    test.skip(!drawn, 'this browser cannot draw the scene');
    await page.getByRole('button', { name: 'Pause the animation' }).click();
    for (let step = 0; step < 5; step += 1) {
      await page.locator('.hero-step').nth(step).click();
      await page.waitForTimeout(600);
      const covered = await page.locator('.hero-figure .hero-label:not(.is-off)').evaluateAll((labels) => {
        const boxes = labels.map((label) => ({ name: label.textContent, box: label.getBoundingClientRect() }));
        const found = boxes.filter(({ box }) => box.left < 0 || box.right > window.innerWidth).map(({ name }) => `${name} leaves the screen`);
        boxes.forEach((a, i) => {
          for (const b of boxes.slice(i + 1)) {
            if (a.box.left < b.box.right && b.box.left < a.box.right && a.box.top < b.box.bottom && b.box.top < a.box.bottom) found.push(`${a.name} covers ${b.name}`);
          }
        });
        return found;
      });
      expect(covered, `step ${step + 1}`).toEqual([]);
    }
  });
}
