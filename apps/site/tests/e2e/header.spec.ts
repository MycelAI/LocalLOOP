// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import { test, expect, type Page } from '@playwright/test';

const getSectionLink = (page: Page, label: string) =>
  page.locator('#site-nav-links .nav-section-link', { hasText: new RegExp(`^\\s*${label}\\s*$`) }).first();

test('desktop header links navigate and dropdowns stay aligned', async ({ page }) => {
  await page.goto('/');

  const docsLink = getSectionLink(page, 'Docs');
  await docsLink.hover();
  await expect(page.locator('#nav-menu-docs')).toBeVisible();
  await expect(page.locator('#nav-menu-docs a', { hasText: 'API docs' })).toBeVisible();

  const governanceLink = getSectionLink(page, 'Governance');
  await governanceLink.hover();
  const governanceMenu = page.locator('#nav-menu-governance');
  await expect(governanceMenu).toBeVisible();

  const menuBox = await governanceMenu.boundingBox();
  const viewport = page.viewportSize();
  if (!menuBox || !viewport) {
    throw new Error('Expected governance menu and viewport dimensions to be available.');
  }

  expect(menuBox.x + menuBox.width).toBeLessThanOrEqual(viewport.width + 1);

  await docsLink.click();
  await expect(page).toHaveURL(/\/docs\/?$/);
  await expect(getSectionLink(page, 'Docs')).toHaveClass(/active/);

  await page.goto('/docs/implementation/');
  await expect(getSectionLink(page, 'Docs')).toHaveClass(/active/);
  const activeDocsChild = page.locator('#nav-menu-docs a.active .nav-menu-card-title');
  await expect(activeDocsChild).toHaveText('Implementation guide');

  await getSectionLink(page, 'Governance').click();
  await expect(page).toHaveURL(/\/governance\/?$/);
  await expect(getSectionLink(page, 'Governance')).toHaveClass(/active/);
});

test('mobile header separates submenu toggles from section navigation', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');

  await page.locator('.nav-toggle').click();
  await expect(page.locator('.nav-links')).toHaveAttribute('data-open', 'true');

  const docsToggle = page.locator('[aria-controls="nav-menu-docs"]').last();

  await docsToggle.click();
  await expect(docsToggle).toHaveAttribute('aria-expanded', 'true');
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator('#nav-menu-docs a', { hasText: 'FAQ' })).toBeVisible();

  await getSectionLink(page, 'Docs').click();
  await expect(page).toHaveURL(/\/docs\/?$/);
});

test('static headers use the same navigation model', async ({ page }) => {
  await page.goto('/projects/loop-protocol/');

  const staticHeader = page.locator('.site-header');
  await expect(staticHeader.locator('.nav-group')).toHaveCount(6);
  await expect(staticHeader.locator('.nav-subtitle')).toHaveCount(0);
  await expect(staticHeader.locator('.nav-section-link', { hasText: 'Protocol' }).first()).toHaveClass(/active/);

  await page.goto('/protocol/spec');

  const specHeader = page.locator('.site-header');
  const docsLink = specHeader.locator('.nav-section-link', { hasText: 'Docs' }).first();
  await expect(docsLink).toBeVisible();
  await docsLink.hover();
  await expect(page.locator('#nav-menu-docs')).toBeVisible();

  await specHeader.locator('.nav-section-link', { hasText: 'Library' }).first().click();
  await expect(page).toHaveURL(/\/library\/?$/);
});

for (const [name, path] of [['React', '/'], ['static', '/projects/loop-protocol/']]) {
  test(`${name} header menus close with Escape and when focus leaves`, async ({ page }) => {
    await page.goto(path);
    const docs = getSectionLink(page, 'Docs');
    const menu = page.locator('#nav-menu-docs');

    await docs.focus();
    await expect(menu).toBeVisible();
    // CSS opens the menu before the page script runs, so the first key press can come too early.
    await expect(async () => {
      await page.keyboard.press('Escape');
      await expect(menu).toBeHidden({ timeout: 500 });
    }).toPass();
    await expect(docs).toBeFocused();

    // From inside the menu, focus returns to the section link.
    await getSectionLink(page, 'Take part').focus();
    await docs.focus();
    await menu.locator('a').first().focus();
    await expect(menu).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
    await expect(docs).toBeFocused();

    await getSectionLink(page, 'Take part').focus();
    await expect(page.locator('#nav-menu-engage')).toBeVisible();
    await page.locator('main a[href]').first().focus();
    await expect(page.locator('#nav-menu-engage')).toBeHidden();

    await docs.hover();
    await expect(menu).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
  });
}

for (const [name, path] of [['React', '/'], ['static', '/projects/loop-protocol/']]) {
  for (const [width, height] of [[390, 844], [320, 568]]) {
    test(`the open ${name} menu scrolls to its last entries at ${width} × ${height}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.goto(path);
      await page.locator('.nav-toggle').click();
      const links = page.locator('#site-nav-links');
      await expect(links).toHaveAttribute('data-open', 'true');
      await page.locator('.nav-group-toggle[aria-controls="nav-menu-docs"]').click();
      await expect.poll(() => links.evaluate((el) => el.scrollHeight > el.clientHeight), 'the menu is longer than the screen').toBe(true);

      // The pointer rests on the menu. While the group unfolds, one turn of the wheel can be too short.
      const last = page.locator('#nav-menu-docs a').last();
      await expect(async () => {
        await page.mouse.wheel(0, 2000);
        await expect(last).toBeInViewport({ ratio: 1, timeout: 500 });
      }).toPass();
      expect(await page.evaluate(() => window.scrollY), 'the page behind the menu').toBe(0);
    });
  }
}

for (const width of [1440, 390]) {
  test(`a jump from the top of a page stops below the header at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/platform/scenarios/');
    await expect(page.locator('.site-header')).toHaveAttribute('data-scrolled', 'false');
    const link = page.locator('main a[href^="#"]').nth(1);
    const target = page.locator(`[id="${(await link.getAttribute('href'))!.slice(1)}"]`);
    await link.click();
    await expect(page.locator('.site-header')).toHaveAttribute('data-scrolled', 'true');
    await expect.poll(async () => {
      const [bar, box] = [await page.locator('.site-header').boundingBox(), await target.boundingBox()];
      const gap = box!.y - (bar!.y + bar!.height);
      return gap >= 0 && gap < 48;
    }).toBe(true);
  });
}

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });

  test('the menu link of a phone leads to the list of pages in the footer', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.nav-toggle')).toBeHidden();
    await page.getByRole('link', { name: 'Menu', exact: true }).click();
    await expect(page).toHaveURL(/\/#site-map$/);
    await expect(page.locator('#site-map').getByRole('link', { name: 'What is LOOP?' })).toBeVisible();
    await expect(page.locator('.site-header'), 'no transparent header lies on the text').not.toBeInViewport();
  });
});

test('the keyboard skips the closed groups of the phone menu', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.locator('.nav-toggle').click();
  await expect(page.locator('.nav-links')).toHaveAttribute('data-open', 'true');
  await expect(page.locator('#nav-menu-protocol')).toBeHidden();
  await page.locator('.nav-group-toggle').first().click();
  await expect(page.locator('#nav-menu-protocol a').first()).toBeVisible();
});
