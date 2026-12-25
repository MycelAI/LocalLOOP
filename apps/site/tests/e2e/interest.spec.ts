// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  // config.js selects the local dev API on localhost hosts; point the page at the
  // production base (allowed by the nginx CSP connect-src) so the mocks below
  // are what the page actually talks to.
  await page.route('**/assets/js/config.js', (route) => route.fulfill({
    contentType: 'application/javascript',
    body: "window.LOCALLOOP_CONFIG = { apiBase: window.location.origin };",
  }));
  await page.route('**/api/metrics', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ metrics: {}, uptimeSeconds: 60 }) }));
  await page.route('**/api/interest/stream', (route) => route.fulfill({ status: 200, body: '' }));

  await page.route('**/api/interest', async (route) => {
    const method = route.request().method();
    if (method === 'POST') {
      await route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify({ ok: true }),
      });
      return;
    }

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        results: [
          {
            name: 'Test Cooperative',
            organization: 'localLOOP Lab',
            role: 'Research',
            city: 'Testville',
            country: 'US',
            website: 'https://example.com',
            email: 'hello@example.com',
            message: 'Exploring the protocol.',
            is_demo: false,
            created_at: '2025-01-01T00:00:00Z',
          },
          {
            name: 'Private Contact Cooperative',
            city: 'Testville',
            country: 'US',
            message: 'This entry did not authorize contact details.',
          },
          {
            name: 'Invented City Office',
            city: 'Testville',
            country: 'US',
            email: 'invented@example.com',
            message: 'A row of the demo data.',
            is_demo: true,
          },
        ],
      }),
    });
  });
});

test('interest page loads list and form', async ({ page }) => {
  await page.goto('/interest/');

  await expect(page.getByRole('heading', { name: 'Express interest', exact: true, level: 1 })).toBeVisible();
  await expect(page.locator('.interest-card')).toHaveCount(2);
  await expect(page.getByRole('heading', { name: 'Test Cooperative', level: 3 })).toBeVisible();
  await expect(page.getByText('Research, localLOOP Lab')).toBeVisible();
  await expect(page.getByText('1 Jan 2025')).toBeVisible();
  await expect(page.getByText('Website: https://example.com')).toBeVisible();
  await expect(page.getByText('Email: hello@example.com')).toBeVisible();
  await expect(page.locator('.interest-card').filter({ hasText: 'Private Contact Cooperative' })).not.toContainText('Email:');
  await expect(page.locator('.interest-card a')).toHaveCount(0);
  await expect(page.locator('[data-api-status]')).toHaveText('Lab node online. This list updates by itself.');
  await expect(page.locator('[data-api-status]')).toHaveClass(/notice-success/);
});

test('invented demo entries are not listed', async ({ page }) => {
  await page.goto('/interest/');
  await expect(page.locator('.interest-card')).toHaveCount(2);
  await expect(page.getByText('Invented City Office')).toHaveCount(0);

  await page.route('**/api/interest', (route) => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify({ results: [{ name: 'Invented City Office', is_demo: true }] }),
  }));
  await page.reload();
  await expect(page.locator('[data-interest-list]')).toHaveText('No public expressions of interest yet.');
});

test('interest form submits with required fields', async ({ page }) => {
  await page.goto('/interest/');

  const done = page.locator('[data-interest-done]');
  const form = page.locator('[data-interest-form]');
  const submit = page.getByRole('button', { name: /Submit interest/i });
  const publicBox = page.getByLabel(/^List my name, organization, role, location, website and message publicly/);
  await expect(done).toBeHidden();

  // Private unless the box is ticked.
  await expect(publicBox).not.toBeChecked();
  await page.getByLabel('Name (required)').fill('Ada Example');
  let request = page.waitForRequest((r) => r.method() === 'POST' && r.url().endsWith('/api/interest'));
  await submit.click();
  expect((await request).postDataJSON()).toEqual({ name: 'Ada Example', shareEmail: false, consentPublic: false });
  await expect(done.locator('[data-interest-result]')).toHaveText('Submission received. It is not listed publicly.');
  await expect(done.getByText('You left no email address, so we cannot reply to you.')).toBeVisible();
  await expect(done).toBeFocused();
  await expect(form).toBeHidden();

  await page.getByRole('button', { name: 'Send another entry' }).click();
  await expect(done).toBeHidden();
  await expect(page.getByLabel('Name (required)')).toBeFocused();
  await expect(page.getByLabel('Name (required)')).toHaveValue('');
  await page.getByLabel('Name (required)').fill('Ada Example');
  await page.getByLabel('Email', { exact: true }).fill('ada@example.org');
  await publicBox.check();
  request = page.waitForRequest((r) => r.method() === 'POST' && r.url().endsWith('/api/interest'));
  await submit.click();
  expect((await request).postDataJSON()).toEqual({ name: 'Ada Example', email: 'ada@example.org', shareEmail: false, consentPublic: true });
  await expect(done.locator('[data-interest-result]')).toHaveText('Submission received and listed publicly. To have it removed, email dev@mycel-ai.de.');
  await expect(done.getByText('You left no email address')).toBeHidden();
});

test('the box for the email depends on the first box and on an email', async ({ page }) => {
  await page.goto('/interest/');
  const publicBox = page.locator('#consentPublic');
  const emailBox = page.getByLabel('Also show my email in the public list');
  const email = page.getByLabel('Email', { exact: true });
  await expect(page.getByRole('button', { name: /Submit interest/i })).toBeEnabled();

  await expect(emailBox).toBeDisabled();
  await publicBox.check();
  await expect(emailBox).toBeDisabled();
  await email.fill('ada@example.org');
  await expect(emailBox).toBeEnabled();
  await expect(emailBox).not.toBeChecked();
  await emailBox.check();
  await publicBox.uncheck();
  await expect(emailBox).toBeDisabled();
  await expect(emailBox).not.toBeChecked();
  await publicBox.check();
  await emailBox.check();
  await email.fill('');
  await expect(emailBox).toBeDisabled();
  await expect(emailBox).not.toBeChecked();
});

test('a web address without https:// is completed', async ({ page }) => {
  await page.goto('/interest/');
  const website = page.getByLabel('Website', { exact: true });
  await expect(page.getByRole('button', { name: /Submit interest/i })).toBeEnabled();
  await page.getByLabel('Name (required)').fill('Ada Example');
  await website.fill('example.org');
  await website.blur();
  await expect(website).toHaveValue('https://example.org');

  await website.fill('www.example.org/loop');
  const request = page.waitForRequest((r) => r.method() === 'POST' && r.url().endsWith('/api/interest'));
  await website.press('Enter');
  expect((await request).postDataJSON().website).toBe('https://www.example.org/loop');
});

test('errors stand at their field and the first one gets the focus', async ({ page }) => {
  await page.goto('/interest/');
  const name = page.getByLabel('Name (required)');
  const email = page.getByLabel('Email', { exact: true });
  const statusEl = page.locator('[data-interest-status]');
  await email.fill('ada');
  await page.getByRole('button', { name: /Submit interest/i }).click();

  await expect(page.locator('.field-error')).toHaveText(['Please enter your name (at least 2 characters).', 'Please check the email address.']);
  await expect(name).toBeFocused();
  await expect(name).toHaveAttribute('aria-invalid', 'true');
  await expect(name).toHaveAccessibleDescription('Please enter your name (at least 2 characters).');
  await expect(email).toHaveAccessibleDescription('Optional. Without it we cannot reply to you. Please check the email address.');
  await expect(statusEl).toHaveText('Please check these fields: name, email.');

  await name.fill('Ada Example');
  await expect(name).not.toHaveAttribute('aria-invalid');
  await email.fill('ada@example.org');
  await expect(page.locator('.field-error')).toHaveCount(0);
  await expect(email).toHaveAccessibleDescription('Optional. Without it we cannot reply to you.');
  await expect(statusEl).toBeEmpty();
});

test('a counter appears when the message gets long', async ({ page }) => {
  await page.goto('/interest/');
  await expect(page.getByRole('button', { name: /Submit interest/i })).toBeEnabled();
  const message = page.locator('#message');
  const count = page.locator('[data-message-count]');
  await message.fill('a'.repeat(399));
  await expect(count).toBeHidden();
  await message.fill('a'.repeat(400));
  await expect(count).toHaveText('400 of 500');
  await expect(count).toBeVisible();
});

test('the form says so when the lab node cannot be reached', async ({ page }) => {
  await page.route('**/api/metrics', (route) => route.fulfill({ status: 503, contentType: 'application/json', body: '{}' }));
  await page.goto('/interest/');
  const statusEl = page.locator('[data-interest-status]');
  await expect(statusEl).toHaveText('The form cannot be sent at the moment. You can write to dev@mycel-ai.de instead.');
  await expect(statusEl).toHaveClass(/notice-error/);
  await expect(page.locator('[data-api-status]')).not.toHaveClass(/notice-success/);
});

test('interest form explains validation and rate-limit rejections instead of "try again later"', async ({ page }) => {
  let status = 400;
  await page.route('**/api/interest', async (route) => {
    if (route.request().method() !== 'POST') return route.fallback();
    await route.fulfill(status === 400
      ? { status, contentType: 'application/json', body: JSON.stringify({ error: { code: 'INVALID_REQUEST', message: 'Invalid request', details: { validation: { formErrors: [], fieldErrors: { website: ['Invalid URL'] } } } } }) }
      : { status, contentType: 'application/json', headers: { 'Retry-After': '600' }, body: JSON.stringify({ error: { code: 'INVALID_REQUEST', message: 'Rate limit exceeded' } }) });
  });
  await page.goto('/interest/');

  await page.getByLabel('Name (required)').fill('Ada Example');
  const submit = page.getByRole('button', { name: /Submit interest/i });
  const statusEl = page.locator('[data-interest-status]');

  await submit.click();
  await expect(statusEl).toHaveText('Please check these fields: website.');
  await expect(page.locator('.field-error')).toHaveText('Please check the website address.');
  await expect(page.getByLabel('Website', { exact: true })).toBeFocused();

  status = 429;
  await submit.click();
  await expect(statusEl).toHaveText('Too many submissions from your connection. Please wait about 10 minutes before trying again.');
  await expect(submit).toBeEnabled();
});

test('interest form mirrors the API field limits', async ({ page }) => {
  await page.goto('/interest/');
  await expect(page.getByLabel('Name (required)')).toHaveAttribute('minlength', '2');
  await expect(page.getByLabel('Name (required)')).toHaveAttribute('maxlength', '80');
  await expect(page.locator('#message')).toHaveAttribute('maxlength', '500');
});

test('interest form cannot put its fields in the URL without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto('/interest/');
  await expect(page.locator('[data-interest-form]')).toHaveAttribute('method', 'post');
  await expect(page.getByRole('button', { name: /Submit interest/i })).toBeDisabled();
  // getByText skips <noscript> content.
  await expect(page.locator('noscript .notice')).toContainText('This form needs JavaScript.');
  await context.close();
});

test('an email in the field for the website is refused', async ({ page }) => {
  let posts = 0;
  page.on('request', (r) => { if (r.method() === 'POST') posts += 1; });
  await page.goto('/interest/');
  await expect(page.getByRole('button', { name: /Submit interest/i })).toBeEnabled();
  await page.getByLabel('Name (required)').fill('Ada Example');
  const website = page.getByLabel('Website', { exact: true });
  for (const value of ['ada@example.org', 'https://ada@example.org', 'mailto:ada@example.org']) {
    await website.fill(value);
    await website.press('Enter');
    await expect(page.getByText('Please check the website address.')).toBeVisible();
    await expect(website).toHaveValue(value);
  }
  expect(posts).toBe(0);
});
