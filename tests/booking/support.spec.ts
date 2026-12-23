import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  // Never load the live Notion form from a test.
  await page.route('https://*.notion.site/**', (route) => route.fulfill({ contentType: 'text/html', body: 'stub' }));
});

test('support page loads the intake form only on request and offers fallbacks', async ({ page }) => {
  const notion: string[] = [];
  page.on('request', (request) => {
    if (request.url().includes('notion.site')) notion.push(request.url());
  });
  await page.goto('/support');
  await page.waitForLoadState('networkidle');
  expect(notion).toEqual([]);
  await page.getByText('Open the request form').click();
  await expect.poll(() => notion.length).toBeGreaterThan(0);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Open a Support Request');
  await expect(page.locator('iframe[title="Geeky Clean Technology support request form"]')).toHaveAttribute(
    'src',
    /notion\.site\/ebd\/\/f66c6d4311a448bb989ecb6004a6348e$/
  );
  await expect(page.getByRole('link', { name: 'Open it in a new tab' })).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});
