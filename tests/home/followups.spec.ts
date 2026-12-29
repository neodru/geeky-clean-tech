// Fixes made right after launch: checkup answers per mode, the menu on short screens, what a
// successful send clears, and two lines of copy. /api/contact and Turnstile are mocked; no lead is sent.
import { test, expect, type Page } from '@playwright/test';

test('a home answer does not count for the business question', async ({ page }) => {
  await page.goto('/');
  const last = page.locator('#cq label').last();
  const business = (on: boolean) => page.click(`header [data-m="${on ? 'business' : 'home'}"]`);

  await page.locator('#q7').check();
  await expect(page.locator('#cs')).toHaveText('35');
  await business(true);
  await expect(last).toContainText('We confirm payment changes by phone');
  await expect(page.locator('#q7')).not.toBeChecked();
  await expect(page.locator('#cs')).toHaveText('25');

  // Each mode remembers its own answer, and the shared answers carry over.
  await page.locator('#q0').check();
  await business(false);
  await expect(page.locator('#q7')).toBeChecked();
  await expect(page.locator('#q0')).toBeChecked();
  await expect(page.locator('#cs')).toHaveText('55');
});

test('every menu link can be reached on a phone held sideways', async ({ page }) => {
  await page.setViewportSize({ width: 667, height: 280 });
  await page.goto('/');
  await page.click('#mb');
  const nav = page.locator('#nav');
  const box = (await nav.boundingBox())!;
  expect(box.y + box.height).toBeLessThanOrEqual(280.5);
  await nav.hover();
  await page.mouse.wheel(0, 1000);
  await expect(nav.locator('a').last()).toBeInViewport({ ratio: 1 });
});

test('the menu does not scroll when it fits', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 850 });
  await page.goto('/');
  await page.click('#mb');
  expect(await page.locator('#nav').evaluate((el) => el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(0);
});

test('the checkup says when answers are sent, and the veteran-owned status is given in full', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#checkup')).toContainText(
    'Nothing you choose leaves this page unless you add it to your ticket and send it.'
  );
  await expect(page.getByText('Service-Disabled Veteran-Owned', { exact: true })).toBeVisible();
  await expect(page.locator('#about')).toContainText('Service-Disabled Veteran-Owned Small Business');
});

test.describe('a successful send clears only what was sent', () => {
  /** Fills in the ticket and presses send, with the answer held back until release() is called. */
  async function sendHeld(page: Page, prepare: () => Promise<void>) {
    let release!: () => void;
    const gate = new Promise<void>((resolve) => (release = resolve));
    await page.route('https://challenges.cloudflare.com/**', (route) =>
      route.fulfill({
        contentType: 'text/javascript',
        body: `window.turnstile = { reset() {}, render(el) {
          el.append(Object.assign(document.createElement('input'), { type: 'hidden', name: 'cf-turnstile-response', value: 't' }));
          return 'w';
        } };`,
      })
    );
    await page.route('**/api/contact', async (route) => {
      await gate;
      await route.fulfill({ contentType: 'application/json', body: '{"ok":true}' });
    });
    await page.goto('/');
    await prepare();
    await page.fill('#fn', 'Pat Example');
    await page.fill('#fe', 'pat@example.invalid');
    await expect(page.locator('#fm input[name="cf-turnstile-response"]')).toHaveCount(1);
    await page.click('#ts');
    await expect(page.locator('#ts')).toHaveText('Sending…');
    return async () => {
      release();
      await expect(page.locator('#fs')).toContainText('Your request is in');
    };
  }
  const add = (page: Page, key: string) => page.click(`#sv [data-add="${key}"]`);
  const chips = (page: Page) => page.locator('#ci button');

  test('everything that was sent is cleared', async ({ page }) => {
    const finish = await sendHeld(page, async () => {
      await add(page, 'home');
      await page.click('#pa');
      await page.click('#ca');
    });
    await finish();
    await expect(chips(page)).toHaveCount(0);
  });

  test('an estimate and gaps added while sending are kept', async ({ page }) => {
    const finish = await sendHeld(page, () => add(page, 'home'));
    await page.click('#pa');
    await page.click('#ca');
    await finish();
    await expect(chips(page)).toHaveText(['Security gaps ×', 'Estimate $310 ×']);
  });

  test('a service added while sending is kept, without the ones already sent', async ({ page }) => {
    const finish = await sendHeld(page, async () => {
      await add(page, 'home');
      await page.click('#pa');
    });
    await add(page, 'senior');
    await finish();
    await expect(chips(page)).toHaveText(['Senior tech support ×']);
  });

  test('an estimate changed while sending is kept', async ({ page }) => {
    const finish = await sendHeld(page, () => page.click('#pa'));
    await page.locator('#hr').fill('3');
    await finish();
    await expect(chips(page)).toHaveText(['Estimate $465 ×']);
  });
});
