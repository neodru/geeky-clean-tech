// The homepage has no <ClientRouter />; every other page does. Moving between them must always
// leave the homepage's scripts running, so each landing here runs the page's interactions.
import { test, expect, type Page } from '@playwright/test';

let errors: string[] = [];
test.beforeEach(({ page }) => {
  errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
});
test.afterEach(() => expect(errors).toEqual([]));

declare global {
  interface Window {
    __marker?: string;
  }
}

const mark = (page: Page) => page.evaluate(() => (window.__marker = 'same document'));
const marker = (page: Page) => page.evaluate(() => window.__marker);

/**
 * Home link in the other pages' header. On phones the menu is collapsed, so it is the logo. From 768px the
 * logo is partly covered by the menu's own "Home" link (as on the live site today), so use that one.
 */
const homeLink = (page: Page) =>
  page.viewportSize()!.width >= 768
    ? page.locator('header nav a[href="/"]')
    : page.locator('header a[href="/"]').first();

/** One pass through everything on the homepage that needs its scripts. */
async function useEverything(page: Page) {
  await expect(page.locator('html')).toHaveClass(/\bjs\b/);
  await expect(page.locator('.rm:enabled')).toHaveCount(6);

  // header: the Home/Business switch changes the page, and back
  await page.click('header [data-m="business"]');
  await expect(page.locator('body')).toHaveAttribute('data-mode', 'business');
  await page.click('header [data-m="home"]');
  await expect(page.locator('body')).toHaveAttribute('data-mode', 'home');

  // rooms
  await page.click('.rm[data-i="0"]');
  await expect(page.locator('#con')).toContainText('1 of 6 fixed');

  // services: add one to the ticket
  await page.locator('#sv [data-add="home"]').click();
  await expect(page.locator('#sv [data-add="home"]')).toHaveAttribute('aria-pressed', 'true');

  // scam test
  await page.click('#mail [data-f="0"]');
  await expect(page.locator('#pn')).toHaveText('1/5');

  // checkup
  await page.locator('#q0').check();
  await expect(page.locator('#cs')).toHaveText('45');

  // pricing
  await page.click('#rs [data-r="business"]');
  await page.locator('#hr').evaluate((el: HTMLInputElement) => {
    el.value = '1';
    el.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await expect(page.locator('#pt2')).toHaveText('$175');

  // ticket: the service added above is a chip, and typing reaches the ticket text
  await page.fill('#fn', 'Pat Example');
  await expect(page.locator('#tx')).toContainText('Pat Example');
  await expect(page.locator('#ci button')).toHaveCount(1);

  // menu on narrow screens
  const menu = page.locator('#mb');
  if (await menu.isVisible()) {
    await menu.click();
    await expect(page.locator('#nav a').first()).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(menu).toHaveAttribute('aria-expanded', 'false');
  }
}

test('from /about to /: a full page load, and every interaction works', async ({ page }) => {
  await page.goto('/about');
  await mark(page);
  await homeLink(page).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator('h1')).toHaveText('San Diego IT support that comes to you');
  // The homepage has no router, so leaving a router page for it is a new document.
  expect(await marker(page)).toBeUndefined();
  await useEverything(page);
});

test('back from / to /about, then forward to / again', async ({ page }) => {
  await page.goto('/about');
  await homeLink(page).click();
  await expect(page.locator('h1')).toHaveText('San Diego IT support that comes to you');

  await page.goBack();
  await expect(page).toHaveURL(/\/about\/?$/);
  await expect(page.locator('#header')).toBeVisible();
  await expect(page.locator('meta[name="astro-view-transitions-enabled"]')).toHaveCount(1);

  await page.goForward();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator('h1')).toHaveText('San Diego IT support that comes to you');
  await useEverything(page);
});

test('from / to /about by link, then back to /', async ({ page }) => {
  await page.goto('/');
  await mark(page);
  await page.locator('footer a[href="/about"]').click();
  await expect(page).toHaveURL(/\/about\/?$/);
  expect(await marker(page)).toBeUndefined();
  await expect(page.locator('#header')).toBeVisible();

  await page.goBack();
  await expect(page).toHaveURL(/\/$/);
  await useEverything(page);
});

test('through a router page: /about to /pricing to /', async ({ page }) => {
  await page.goto('/about');
  await mark(page);
  const toggle = page.locator('header [data-aw-toggle-menu]');
  if (await toggle.isVisible()) await toggle.click(); // phones collapse the other pages' menu
  await page.locator('header nav a[href="/pricing"]').click();
  await expect(page).toHaveURL(/\/pricing\/?$/);
  // /about and /pricing both have the router, so this one is a client-side swap.
  expect(await marker(page)).toBe('same document');
  await homeLink(page).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator('h1')).toHaveText('San Diego IT support that comes to you');
  expect(await marker(page)).toBeUndefined();
  await useEverything(page);
});

test('each design keeps its own look', async ({ page }) => {
  const background = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  await page.goto('/');
  expect(await background()).toBe('rgb(7, 12, 24)');
  await expect(page.locator('meta[name="astro-view-transitions-enabled"]')).toHaveCount(0);
  // Nothing from the other design's stylesheet.
  expect(await page.locator('.glass-card, #header').count()).toBe(0);

  await page.goto('/about');
  expect(await background()).toBe('rgb(10, 10, 15)');
  // Nothing from the homepage's stylesheet reaches the other pages.
  expect(await page.evaluate(() => getComputedStyle(document.body).fontFamily.includes('Space Grotesk'))).toBe(false);
  expect(await page.locator('.band, .rm, #con').count()).toBe(0);
});
