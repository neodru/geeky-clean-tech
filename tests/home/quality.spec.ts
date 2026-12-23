// Quality bar for the homepage, ported from gct-site.
import { test, expect, type Page } from '@playwright/test';

/** Load the page with everything that can be collapsed opened, so hidden content gets measured too. */
async function openPage(page: Page) {
  await page.goto('/', { waitUntil: 'load' });
  await page.evaluate(() => {
    document.querySelectorAll('details').forEach((d) => (d.open = true));
    document.querySelector('#nav')!.classList.add('open');
    return document.fonts.ready;
  });
}

/** Visible text that is too small, described. */
const smallText = (page: Page) =>
  page.evaluate(() => {
    // Labels that may be 14px or 15px. Everything else is body text and needs 16px.
    const secondary = '.st, .rm, .seg button, #ci button, [data-secondary]';
    const phone = innerWidth <= 560;
    return [...document.querySelectorAll<HTMLElement>('body *')]
      .filter((el) => !el.closest('svg') && el.checkVisibility())
      .filter(
        (el) =>
          el.matches('input, textarea') || [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim())
      )
      .map((el) => {
        const size = parseFloat(getComputedStyle(el).fontSize);
        const min = el.matches('input, textarea')
          ? 16
          : phone && el.matches('.rm span')
            ? 13
            : el.closest(secondary)
              ? 14
              : 16;
        // A switch draws no text; its label is checked instead.
        return size < min && !el.matches('[type=checkbox]')
          ? `${el.tagName} "${el.textContent!.trim().slice(0, 40)}" ${size}px < ${min}px`
          : '';
      })
      .filter(Boolean);
  });

/** Visible controls smaller than 44 by 44, described. A switch is tapped through its label. */
const smallTargets = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('a, button, input, textarea, select, summary')]
      .filter((el) => el.checkVisibility())
      .map((el) => {
        const target = el.matches('[type=checkbox]') ? el.closest('label')! : el;
        const { width, height } = target.getBoundingClientRect();
        const name = el.id || el.textContent!.trim().slice(0, 40);
        return width < 43.9 || height < 43.9 ? `${el.tagName} "${name}" ${width.toFixed(1)}x${height.toFixed(1)}` : '';
      })
      .filter(Boolean)
  );

/** Page overflow, plus elements poking past either edge (body clips overflow, which would hide them). */
const sideways = (page: Page) =>
  page.evaluate(() => ({
    scroll: document.documentElement.scrollWidth - innerWidth,
    outside: [...document.querySelectorAll<HTMLElement>('body *')]
      .filter((el) => !el.parentElement!.closest('svg') && el.checkVisibility())
      .filter((el) => {
        const { left, right, width } = el.getBoundingClientRect();
        return width > 0 && (left < -0.5 || right > innerWidth + 0.5);
      })
      .map((el) => `${el.tagName}#${el.id} "${el.textContent!.trim().slice(0, 40)}"`),
  }));

for (const javaScriptEnabled of [true, false]) {
  test.describe(javaScriptEnabled ? 'with JavaScript' : 'without JavaScript', () => {
    test.use({ javaScriptEnabled });

    test('text is large enough', async ({ page }) => {
      await openPage(page);
      expect(await smallText(page)).toEqual([]);
    });

    test('tap targets are at least 44px', async ({ page }) => {
      await openPage(page);
      expect(await smallTargets(page)).toEqual([]);
    });

    test('no sideways scroll at 375px', async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 850 });
      await openPage(page);
      expect(await sideways(page)).toEqual({ scroll: 0, outside: [] });
    });
  });
}

test.describe('content without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test.beforeEach(({ page }) => page.goto('/'));

  test('shows all ten services, business ones included', async ({ page }) => {
    await expect(page.locator('#sv details')).toHaveCount(10);
    for (const heading of await page.locator('#sv summary h3').all()) await expect(heading).toBeVisible();
    await expect(page.locator('#sv')).toContainText('Business IT services');
    await expect(page.locator('#sv')).toContainText('Web design');
  });

  test('shows the home, business and after-hours rates as text', async ({ page }) => {
    const rate = (name: string) => page.locator('#pricing li').filter({ hasText: new RegExp(`^${name}:`) });
    await expect(rate('Home')).toBeVisible();
    await expect(rate('Home')).toContainText('$155/hr');
    await expect(rate('Home')).toContainText('$80 diagnostic is waived');
    await expect(rate('Business')).toContainText('First hour $175, then $155/hr');
    await expect(rate('After hours')).toContainText('First hour $250, then $200/hr');
  });

  test('keeps the phone and email links', async ({ page }) => {
    for (const area of ['#top', 'footer'])
      await expect(page.locator(`${area} a[href="tel:+16192899205"]`)).toBeVisible();
    for (const area of ['#ticket', 'footer'])
      await expect(page.locator(`${area} a[href^="mailto:support@geekycleantechnology.com"]`)).toBeVisible();
  });

  test('offers no control that cannot work', async ({ page }) => {
    await expect(page.locator('button:visible:enabled, input:visible:enabled, textarea:visible:enabled')).toHaveCount(
      0
    );
  });
});

test.describe('keyboard and failure cases', () => {
  test('focus ring stands out from its background', async ({ page }) => {
    await openPage(page);
    const faint: string[] = [];
    for (const el of await page.locator('#scam button, #pricing button, #pricing input').all()) {
      if (!(await el.isVisible())) continue;
      await el.focus();
      const ratio = await el.evaluate((node) => {
        const luminance = (color: string) => {
          const [r, g, b] = color
            .match(/[\d.]+/g)!
            .slice(0, 3)
            .map((v) => {
              const c = Number(v) / 255;
              return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
            });
          return 0.2126 * r + 0.7152 * g + 0.0722 * b;
        };
        // The ring is drawn outside the element, so it sits on whatever is behind it.
        let behind = node.parentElement!;
        while (getComputedStyle(behind).backgroundColor === 'rgba(0, 0, 0, 0)') behind = behind.parentElement!;
        const [hi, lo] = [
          luminance(getComputedStyle(node).outlineColor),
          luminance(getComputedStyle(behind).backgroundColor),
        ].sort((a, b) => b - a);
        return (hi + 0.05) / (lo + 0.05);
      });
      if (ratio < 3)
        faint.push(`${(await el.textContent())!.trim() || (await el.getAttribute('id'))}: ${ratio.toFixed(2)}`);
    }
    expect(faint).toEqual([]);
  });

  test('falls back to the no-JavaScript page when the scripts do not load', async ({ page }) => {
    await page.route('**/*.js', (route) => route.abort());
    await page.goto('/', { waitUntil: 'load' });
    await expect(page.locator('html')).not.toHaveClass(/\bjs\b/);
    await expect(page.locator('#nav a').first()).toBeVisible();
    await expect(page.locator('#pricing li').first()).toBeVisible();
    await expect(page.locator('button:visible:enabled, input:visible:enabled, textarea:visible:enabled')).toHaveCount(
      0
    );
  });

  test('menu can be used from the keyboard', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 850 });
    await page.goto('/');
    await page.locator('#mb').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#nav a').first()).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(page.locator('#mb')).toBeFocused();
    await expect(page.locator('#mb')).toHaveAttribute('aria-expanded', 'false');
  });

  test('focus is not lost when the focused control goes away', async ({ page }) => {
    await page.goto('/');
    for (let i = 0; i < 6; i++) await page.click(`.rm[data-i="${i}"]`);
    await page.click('#con [data-add]');
    await page.click('#ca');
    await page.locator('#ci button').first().press('Enter');
    await expect(page.locator('#ci button').first()).toBeFocused();
    await page.locator('#ci button').first().press('Enter');
    await expect(page.locator('#fn')).toBeFocused();
    await page.locator('#again').press('Enter');
    await expect(page.locator('.rm').first()).toBeFocused();
  });
});

test.describe('layout and copy fixes', () => {
  test('a flagged scam line is pink with dark text, even under the pointer', async ({ page }) => {
    await page.goto('/');
    for (const flag of [0, 3]) {
      const line = page.locator(`#mail [data-f="${flag}"]`);
      await line.click(); // the pointer stays on the line, as a finger does on a phone
      await expect(line).toHaveCSS('background-color', 'rgb(255, 211, 211)');
      await expect(line).toHaveCSS('color', 'rgb(26, 36, 51)');
    }
  });

  test('the big price fits its column on one line from 320 to 1920px', async ({ page }, info) => {
    test.skip(info.project.name !== '1280px', 'sets its own widths');
    test.setTimeout(120_000);
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
    const bad: string[] = [];
    const seen = new Set<string>();
    // $1,221.25 is the longest price the calculator can show.
    for (const [rate, hours, expected] of [
      ['home', '2.5', '$387.50'],
      ['urgent', '8', '$1,650'],
      ['business', '7.75', '$1,221.25'],
    ]) {
      await page.click(`#rs [data-r="${rate}"]`);
      await page.fill('#hr', hours);
      await expect(page.locator('#pt2')).toHaveText(expected);
      for (let width = 320; width <= 1920; width += 8) {
        await page.setViewportSize({ width, height: 850 });
        const fit = await page.locator('#pt2').evaluate((el) => {
          const range = document.createRange();
          range.selectNodeContents(el);
          const column = el.parentElement!.getBoundingClientRect();
          const text = range.getBoundingClientRect();
          return {
            lines: range.getClientRects().length,
            over: Math.max(text.right - column.right, text.right - innerWidth),
          };
        });
        seen.add(expected);
        if (fit.lines !== 1 || fit.over > 0.5)
          bad.push(`${expected} at ${width}px: ${fit.lines} lines, ${fit.over.toFixed(0)}px over`);
      }
    }
    expect(seen.size).toBe(3);
    expect(bad).toEqual([]);
  });

  test('the header stays on one row from 320 to 1300px', async ({ page }, info) => {
    test.skip(info.project.name !== '1280px', 'sets its own widths');
    test.setTimeout(120_000);
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
    const wrapped: number[] = [];
    for (let width = 320; width <= 1300; width++) {
      await page.setViewportSize({ width, height: 850 });
      const oneRow = await page.evaluate(() => {
        const row = document.querySelector('header > div')!;
        const boxes = [...row.children].filter((el) => el.checkVisibility()).map((el) => el.getBoundingClientRect());
        return (
          Math.max(...boxes.map((b) => b.top)) < Math.min(...boxes.map((b) => b.bottom)) &&
          boxes.every((b) => b.right <= innerWidth + 0.5)
        );
      });
      if (!oneRow) wrapped.push(width);
    }
    expect(wrapped).toEqual([]);
  });

  const instructions = [
    'Tap a room to fix it',
    'Tap anything that looks wrong',
    'Switch on what is already true for you',
    'drag the clock',
  ];

  for (const failure of ['JavaScript is off', 'the scripts fail']) {
    test.describe(`when ${failure}`, () => {
      test.use({ javaScriptEnabled: failure !== 'JavaScript is off' });

      test('instructions that cannot be followed are hidden', async ({ page }) => {
        if (failure === 'the scripts fail') await page.route('**/*.js', (route) => route.abort());
        await page.goto('/', { waitUntil: 'load' });
        const text = await page.locator('body').innerText();
        for (const phrase of instructions) expect(text).not.toContain(phrase);
        // The sentences around them stay.
        for (const kept of [
          'The city lights up as you go.',
          'This practice email has five warning signs.',
          'The bank is made up',
          'Three are on as an example.',
          'Time is billed in 15-minute steps.',
        ])
          expect(text).toContain(kept);
      });
    });
  }

  test('instructions show when scripts run', async ({ page }) => {
    await page.goto('/');
    const text = await page.locator('body').innerText();
    for (const phrase of instructions) expect(text).toContain(phrase);
  });
});
