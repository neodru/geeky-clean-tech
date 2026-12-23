// Behavior contract for the homepage, ported from gct-site.
import { test, expect, type Page } from '@playwright/test';

const url = '/';
let errors: string[] = [];
test.beforeEach(async ({ page }) => {
  errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(url, { waitUntil: 'domcontentloaded' });
});
test.afterEach(() => expect(errors).toEqual([]));

const mode = (p: Page, m: string) => p.click(`header [data-m="${m}"]`);
const hours = (p: Page, h: string) =>
  p.locator('#hr').evaluate((e: HTMLInputElement, v) => {
    e.value = v;
    e.dispatchEvent(new Event('input', { bubbles: true }));
  }, h);

test('page has one h1, every section and no sideways scroll', async ({ page }) => {
  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.locator('h1')).toHaveText('San Diego IT support that comes to you');
  for (const id of ['top', 'services', 'scam', 'checkup', 'pricing', 'about', 'ticket'])
    await expect(page.locator(`#${id}`)).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

test('tapping rooms fixes them, and each mode remembers its own', async ({ page }) => {
  await expect(page.locator('.rm')).toHaveCount(6);
  await page.click('.rm[data-i="0"]');
  await expect(page.locator('.rm.ok')).toHaveCount(1);
  await expect(page.locator('#con')).toContainText('1 of 6 fixed');
  await mode(page, 'business');
  await expect(page.locator('.rm.ok')).toHaveCount(0);
  for (let i = 0; i < 6; i++) await page.click(`.rm[data-i="${i}"]`);
  await expect(page.locator('#con')).toContainText('All clear');
  await mode(page, 'home');
  await expect(page.locator('.rm.ok')).toHaveCount(1);
});

test('rooms work from the keyboard', async ({ page }) => {
  await page.locator('.rm[data-i="2"]').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.rm[data-i="2"]')).toHaveClass(/ok/);
});

test('ten services', async ({ page }) => {
  await expect(page.locator('#sv details')).toHaveCount(10);
});

test('scam test counts, reveals and resets', async ({ page }) => {
  await page.click('#mail [data-f="0"]');
  await expect(page.locator('#pn')).toHaveText('1/5');
  await page.click('#pr');
  await expect(page.locator('#pn')).toHaveText('5/5');
  await page.click('#pr');
  await expect(page.locator('#pn')).toHaveText('0/5');
});

test('checkup scores by weight', async ({ page }) => {
  await expect(page.locator('#cs')).toHaveText('25');
  await page.locator('#q0').check();
  await expect(page.locator('#cs')).toHaveText('45');
  await expect(page.locator('#cl li').first()).toContainText('backup');
});

for (const [rate, h, price] of [
  ['home', '0.25', '$80'],
  ['home', '1', '$155'],
  ['home', '2.5', '$387.50'],
  ['business', '1', '$175'],
  ['business', '2.5', '$407.50'],
  ['urgent', '1', '$250'],
  ['urgent', '2.5', '$550'],
])
  test(`price: ${rate} ${h} hr is ${price}`, async ({ page }) => {
    await page.click(`#rs [data-r="${rate}"]`);
    await hours(page, h);
    await expect(page.locator('#pt2')).toHaveText(price);
  });

test('ticket collects everything, and typed text stays text', async ({ page }) => {
  await page.click('.rm[data-i="0"]');
  await page.click('#con [data-add]');
  await page.click('#ca');
  await page.click('#pa');
  await page.fill('#fn', '<img src=x onerror=alert(1)>');
  await expect(page.locator('#ci button')).toHaveCount(3);
  await expect(page.locator('#tx')).toContainText('Data recovery and backup');
  await expect(page.locator('#tx')).toContainText('<img src=x');
  await expect(page.locator('#tx img')).toHaveCount(0);
  await expect(page.locator('#te')).toHaveAttribute('href', /^mailto:support@geekycleantechnology\.com\?/);
});
