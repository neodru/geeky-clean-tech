// The ticket's Send button, in a real browser. /api/contact and Turnstile are both mocked here:
// no request ever reaches Notion, Cloudflare or the real handler, and no lead is ever written.
import { test, expect, type Page, type Request, type Route } from '@playwright/test';

const PHONE = '619-289-9205';
const SENT = 'Thanks! Your request is in. We typically respond the same business day.';

/** A stand-in for Cloudflare's script. Like the real widget it puts a token in a hidden field, and a new one after reset(). */
const turnstileStub = (injectToken: boolean) => `
  (() => {
    let widgets = 0;
    const fields = new Map();
    window.turnstile = {
      render(container, options) {
        const id = 'widget-' + ++widgets;
        window.__turnstile = { sitekey: options.sitekey, theme: options.theme, resets: 0, options };
        if (${injectToken}) {
          const field = document.createElement('input');
          field.type = 'hidden';
          field.name = 'cf-turnstile-response';
          field.value = 'token-1';
          container.appendChild(field);
          fields.set(id, { field, uses: 1 });
        }
        return id;
      },
      reset(id) {
        window.__turnstile.resets++;
        const entry = fields.get(id);
        if (entry) entry.field.value = 'token-' + ++entry.uses;
      },
    };
  })();
`;

interface Sent {
  fields: Record<string, string>;
  headers: Record<string, string>;
  method: string;
}

/** The multipart body of a request, as the fields the handler would see. */
function readFields(request: Request): Record<string, string> {
  const boundary = /boundary=(.+)$/.exec(request.headers()['content-type'])![1];
  const out: Record<string, string> = {};
  for (const part of request.postDataBuffer()!.toString('utf8').split(`--${boundary}`)) {
    const field = /^\r\nContent-Disposition: form-data; name="([^"]*)"\r\n\r\n([\s\S]*)\r\n$/.exec(part);
    if (field) out[field[1]] = field[2];
  }
  return out;
}

type Reply = { status: number; body: string; type?: string } | 'offline';
const json = (status: number, body: object): Reply => ({
  status,
  body: JSON.stringify(body),
  type: 'application/json',
});

/** Opens the homepage with /api/contact mocked. `reply` can be changed between sends; `gate` holds replies back. */
async function openTicket(page: Page, options: { token?: boolean; script?: 'ok' | 'fails' } = {}) {
  const sent: Sent[] = [];
  const state = { reply: json(200, { ok: true }) as Reply, gate: null as Promise<void> | null };
  const unexpected: string[] = [];

  // Registered first, so the specific routes below win: anything else that leaves the page is a test bug.
  await page.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/, (route) => {
    unexpected.push(route.request().url());
    return route.abort();
  });

  await page.route('https://challenges.cloudflare.com/**', (route) =>
    options.script === 'fails'
      ? route.abort('failed')
      : route.fulfill({ contentType: 'text/javascript', body: turnstileStub(options.token ?? true) })
  );
  await page.route('**/api/contact', async (route: Route) => {
    const request = route.request();
    sent.push({ fields: readFields(request), headers: request.headers(), method: request.method() });
    if (state.gate) await state.gate;
    const reply = state.reply;
    if (reply === 'offline') return route.abort('connectionfailed');
    await route.fulfill({ status: reply.status, contentType: reply.type ?? 'text/html', body: reply.body });
  });
  await page.goto('/');
  await expect(page.locator('#fn')).toBeEnabled();
  return { sent, state, unexpected };
}

/** Adds a service to the ticket. Only the first two are open to start with, so open it first. */
async function addService(page: Page, key: string) {
  const item = page.locator(`#sv details[data-k="${key}"]`);
  if (!(await item.evaluate((el: HTMLDetailsElement) => el.open))) await item.locator('summary').click();
  await item.locator('[data-add]').click();
}

const ticket = (page: Page) => page.locator('#ticket');
const status = (page: Page) => page.locator('#fs');
const sendButton = (page: Page) => page.locator('#ts');

async function fillIn(page: Page, who = { name: 'Pat Example', email: 'pat@example.invalid', phone: '619 555 0100' }) {
  await page.fill('#fn', who.name);
  await page.fill('#fe', who.email);
  await page.fill('#fp', who.phone);
  await page.fill('#fo', 'The printer is offline again.');
}

/** Typing into the form loads Turnstile; wait until its token is in the form. */
async function waitForToken(page: Page) {
  await expect(page.locator('#fm input[name="cf-turnstile-response"]')).toHaveCount(1);
}

async function send(page: Page) {
  await waitForToken(page);
  await sendButton(page).click();
}

async function expectKept(page: Page) {
  await expect(page.locator('#fn')).toHaveValue('Pat Example');
  await expect(page.locator('#fe')).toHaveValue('pat@example.invalid');
  await expect(page.locator('#fp')).toHaveValue('619 555 0100');
  await expect(page.locator('#fo')).toHaveValue('The printer is offline again.');
}

test('the ticket form has the fields, the honeypot and the Turnstile widget', async ({ page }) => {
  await openTicket(page);
  await expect(page.locator('#fn')).toHaveAttribute('required', '');
  await expect(page.locator('#fe')).toHaveAttribute('required', '');
  await expect(page.locator('#fe')).toHaveAttribute('type', 'email');
  await expect(page.locator('#fp')).not.toHaveAttribute('required', '');
  await expect(page.locator('#fa option')).toHaveText(['Home / Personal', 'Senior / Family', 'Business']);
  await expect(page.locator('label[for="fa"]')).toContainText('Who is this for?');
  const honeypot = page.locator('#fh');
  await expect(honeypot).toHaveAttribute('name', '_gotcha');
  await expect(honeypot).toBeHidden();
  await expect(honeypot).toHaveValue('');
  await expect(page.locator('#fm [data-turnstile]')).toHaveAttribute('data-sitekey', '1x00000000000000000000AA');
  await expect(ticket(page)).not.toContainText('Nothing is sent from this page');
});

test.describe('success', () => {
  test('says sent only after the server returns ok, and sends the right fields once', async ({ page }) => {
    const { sent, state, unexpected } = await openTicket(page);
    let release!: () => void;
    state.gate = new Promise<void>((resolve) => (release = resolve));
    await fillIn(page);
    await send(page);

    // The request is out and unanswered: nothing says "sent" yet.
    await expect(sendButton(page)).toHaveAttribute('aria-disabled', 'true');
    await expect(sendButton(page)).toHaveText('Sending…');
    await expect.poll(() => sent.length).toBe(1);
    await expect(ticket(page)).not.toContainText('Your request is in');
    await expect(status(page)).toBeHidden();

    release();
    await expect(status(page)).toHaveText(SENT);
    await expect(status(page)).toHaveAttribute('data-kind', 'success');
    await expect(sendButton(page)).toBeEnabled();
    await expect(sendButton(page)).toHaveText('Send my request');

    expect(sent).toHaveLength(1);
    const [request] = sent;
    expect(request.method).toBe('POST');
    expect(request.headers['accept']).toContain('application/json');
    expect(request.headers['origin']).toBe(new URL(page.url()).origin);
    expect(request.fields).toMatchObject({
      name: 'Pat Example',
      email: 'pat@example.invalid',
      phone: '619 555 0100',
      audience: 'Home / Personal',
      service: 'Other / Not sure',
      _gotcha: '',
      'cf-turnstile-response': 'token-1',
    });
    expect(request.fields.message).toContain('The printer is offline again.');

    // A finished ticket is cleared, so the same one cannot go twice by accident.
    await expect(page.locator('#fn')).toHaveValue('');
    await expect(page.locator('#fo')).toHaveValue('');
    expect(unexpected).toEqual([]);
  });

  test('the widget uses the site key, and the token is reset after each try', async ({ page }) => {
    const { sent, state } = await openTicket(page);
    await fillIn(page);
    await waitForToken(page);
    expect(await page.evaluate(() => (window as unknown as { __turnstile: object }).__turnstile)).toMatchObject({
      sitekey: '1x00000000000000000000AA',
    });
    await sendButton(page).click();
    await expect(status(page)).toHaveText(SENT);
    expect(sent[0].fields['cf-turnstile-response']).toBe('token-1');

    // Tokens are single use: the second ticket carries a fresh one.
    state.reply = json(200, { ok: true });
    await fillIn(page);
    await sendButton(page).click();
    await expect.poll(() => sent.length).toBe(2);
    expect(sent[1].fields['cf-turnstile-response']).toBe('token-2');
  });

  test('the first selected service is the service, the rest stay in the message', async ({ page }) => {
    const { sent } = await openTicket(page);
    await addService(page, 'repair');
    await addService(page, 'security');
    await addService(page, 'home');
    await fillIn(page);
    await send(page);
    await expect(status(page)).toHaveText(SENT);
    expect(sent[0].fields.service).toBe('Computer Repair');
    for (const name of ['Computer repair', 'Cybersecurity', 'Home IT support'])
      expect(sent[0].fields.message).toContain(`- ${name}`);
  });
});

test.describe('"Who is this for?"', () => {
  test('starts from the Home/Business switch and follows it until the visitor picks one', async ({ page }) => {
    const { sent } = await openTicket(page);
    await expect(page.locator('#fa')).toHaveValue('Home / Personal');
    await page.click('header [data-m="business"]');
    await expect(page.locator('#fa')).toHaveValue('Business');
    await page.click('header [data-m="home"]');
    await expect(page.locator('#fa')).toHaveValue('Home / Personal');

    await page.locator('#fa').selectOption('Senior / Family');
    await page.click('header [data-m="business"]');
    await expect(page.locator('#fa')).toHaveValue('Senior / Family');

    await fillIn(page);
    await send(page);
    await expect(status(page)).toHaveText(SENT);
    expect(sent[0].fields.audience).toBe('Senior / Family');
    await expect(ticket(page)).toContainText('For: Senior / Family');
  });

  test('Business mode sends Business', async ({ page }) => {
    const { sent } = await openTicket(page);
    await page.click('header [data-m="business"]');
    await fillIn(page);
    await send(page);
    await expect(status(page)).toHaveText(SENT);
    expect(sent[0].fields.audience).toBe('Business');
  });
});

test.describe('when the server says no', () => {
  const cases: { name: string; reply: Reply; shows: string }[] = [
    {
      name: '403, the security check failed',
      reply: json(403, { ok: false, error: 'Please complete the verification and try again.' }),
      shows: 'Please complete the verification and try again.',
    },
    {
      name: '422, a field was refused',
      reply: json(422, { ok: false, error: 'Please enter a valid email address.' }),
      shows: 'Please enter a valid email address.',
    },
    {
      name: '502, the lead could not be saved',
      reply: json(502, { ok: false, error: 'Your message could not be saved.' }),
      shows: 'Sorry, your request could not be sent.',
    },
    {
      name: '503, not configured',
      reply: json(503, { ok: false, error: 'The contact form is temporarily unavailable.' }),
      shows: 'Sorry, your request could not be sent.',
    },
    {
      name: '502 from a proxy, with an HTML page',
      reply: { status: 502, body: '<html>Bad gateway</html>' },
      shows: 'Sorry, your request could not be sent.',
    },
    {
      name: '200 that is not the handler (an HTML page)',
      reply: { status: 200, body: '<html>Welcome</html>' },
      shows: 'Sorry, your request could not be sent.',
    },
    {
      name: '200 without ok: true',
      reply: json(200, { ok: false }),
      shows: 'Sorry, your request could not be sent.',
    },
    {
      name: 'no connection',
      reply: 'offline',
      shows: 'We could not reach the server. Check your connection and try again.',
    },
  ];

  for (const { name, reply, shows } of cases) {
    test(`${name}: keeps what was typed, shows the error, offers the phone number, and a retry works`, async ({
      page,
    }) => {
      const { sent, state } = await openTicket(page);
      await addService(page, 'network');
      state.reply = reply;
      await fillIn(page);
      await send(page);

      await expect(status(page)).toContainText(shows);
      await expect(status(page)).toHaveAttribute('data-kind', 'error');
      await expect(status(page).locator('a[href="tel:+16192899205"]')).toHaveText(PHONE);
      await expect(status(page)).toContainText(`You can also call ${PHONE}.`);
      // Never "sent".
      await expect(ticket(page)).not.toContainText('Your request is in');
      await expect(sendButton(page)).toBeEnabled();
      await expect(sendButton(page)).toHaveText('Send my request');
      // Everything is still there, including the service on the ticket.
      await expectKept(page);
      await expect(page.locator('#ci button')).toHaveCount(1);
      await expect(page.locator('#tx')).toContainText('Network support');
      // The single-use token was replaced.
      expect(
        await page.evaluate(() => (window as unknown as { __turnstile: { resets: number } }).__turnstile.resets)
      ).toBe(1);

      state.reply = json(200, { ok: true });
      await sendButton(page).click();
      await expect(status(page)).toHaveText(SENT);
      expect(sent).toHaveLength(2);
      expect(sent[1].fields['cf-turnstile-response']).toBe('token-2');
      expect(sent[1].fields.service).toBe('Network Support');
    });
  }
});

test.describe('double sends', () => {
  test('a double click sends one request', async ({ page }) => {
    const { sent, state } = await openTicket(page);
    let release!: () => void;
    state.gate = new Promise<void>((resolve) => (release = resolve));
    await fillIn(page);
    await waitForToken(page);
    await sendButton(page).dblclick();
    await sendButton(page)
      .click({ force: true })
      .catch(() => {}); // a third try on the disabled button
    await expect.poll(() => sent.length).toBe(1);
    await page.waitForTimeout(300);
    expect(sent).toHaveLength(1);
    release();
    await expect(status(page)).toHaveText(SENT);
    expect(sent).toHaveLength(1);
  });

  test('pressing Enter twice in a field sends one request', async ({ page }) => {
    const { sent, state } = await openTicket(page);
    let release!: () => void;
    state.gate = new Promise<void>((resolve) => (release = resolve));
    await fillIn(page);
    await waitForToken(page);
    await page.locator('#fn').focus();
    await page.keyboard.press('Enter');
    await page.keyboard.press('Enter');
    await expect.poll(() => sent.length).toBe(1);
    await page.waitForTimeout(300);
    expect(sent).toHaveLength(1);
    release();
    await expect(status(page)).toHaveText(SENT);
    expect(sent).toHaveLength(1);
  });
});

test.describe('a long message', () => {
  test('is flagged as soon as it is too long, is not sent, and nothing typed is lost', async ({ page }) => {
    const { sent } = await openTicket(page);
    await fillIn(page);
    await page.fill('#fo', 'x'.repeat(5200));
    await expect(page.locator('#fl')).toBeVisible();
    await expect(page.locator('#fl')).toContainText('the limit is 5,000');
    await waitForToken(page);
    await sendButton(page).click();
    await expect(status(page)).toContainText('the limit is 5,000');
    await expect(status(page)).toContainText(`You can also call ${PHONE}.`);
    expect(sent).toHaveLength(0);
    await expect(page.locator('#fo')).toHaveValue('x'.repeat(5200));
    await expect(page.locator('#fn')).toHaveValue('Pat Example');

    // Shorten it and the warning goes, and it sends.
    await page.fill('#fo', 'x'.repeat(1000));
    await expect(page.locator('#fl')).toBeHidden();
    await sendButton(page).click();
    await expect(status(page)).toHaveText(SENT);
    expect(sent).toHaveLength(1);
  });

  test('counts line breaks the way the server does', async ({ page }) => {
    const { sent } = await openTicket(page);
    await fillIn(page);
    // 4,500 characters as typed, 6,000 as sent: a plain length check would let it through.
    await page.fill('#fo', 'ab\n'.repeat(1500));
    await expect(page.locator('#fl')).toBeVisible();
    await waitForToken(page);
    await sendButton(page).click();
    expect(sent).toHaveLength(0);
  });

  test('a message right under the limit is sent, and arrives under the limit', async ({ page }) => {
    const { sent } = await openTicket(page);
    await fillIn(page);
    // Fill until the warning would show, then back off to the last length that does not trigger it.
    await page.fill('#fo', 'ab\n'.repeat(1100));
    await expect(page.locator('#fl')).toBeHidden();
    await send(page);
    await expect(status(page)).toHaveText(SENT);
    expect(sent[0].fields.message.length).toBeLessThanOrEqual(5000);
    // The browser really does send line breaks as CRLF, which is why they are counted twice.
    expect(sent[0].fields.message).toContain('ab\r\nab\r\n');
  });
});

test.describe('Turnstile', () => {
  test('does not send until the check has a token, and says so', async ({ page }) => {
    const { sent } = await openTicket(page, { token: false });
    await fillIn(page);
    await expect.poll(() => page.evaluate(() => 'turnstile' in window)).toBe(true);
    await sendButton(page).click();
    await expect(status(page)).toContainText('The security check is still loading.');
    expect(sent).toHaveLength(0);
    await expectKept(page);
  });

  test('if the check cannot load, nothing is sent and the phone number is offered', async ({ page }) => {
    const { sent } = await openTicket(page, { script: 'fails' });
    await fillIn(page);
    await sendButton(page).click();
    await expect(status(page)).toContainText('The security check could not load.');
    // Regression: a failed third-party script once switched the whole page to its no-JavaScript fallback.
    await expect(page.locator('html')).toHaveClass(/\bjs\b/);
    await expect(page.locator('#fm')).toBeVisible();
    await expect(status(page).locator('a[href="tel:+16192899205"]')).toBeVisible();
    expect(sent).toHaveLength(0);
    await expectKept(page);
  });

  test('is not loaded until the ticket is near, so it costs nothing on first paint', async ({ page }) => {
    const loaded: string[] = [];
    page.on('request', (request) => request.url().includes('challenges.cloudflare.com') && loaded.push(request.url()));
    await openTicket(page);
    // The hero is on screen and the ticket is thousands of pixels down.
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(500);
    expect(await page.evaluate(() => 'turnstile' in window)).toBe(false);
    expect(loaded).toHaveLength(0);
    await page.locator('#ticket').scrollIntoViewIfNeeded();
    await expect.poll(() => page.evaluate(() => 'turnstile' in window)).toBe(true);
  });
});

test.describe('hard cases', () => {
  test('a request that never answers ends in the offline message, keeps the text and can be retried', async ({
    page,
  }) => {
    await page.clock.install();
    const { sent, state } = await openTicket(page);
    state.gate = new Promise<void>(() => {}); // the server never answers
    await fillIn(page);
    await send(page);
    await expect(sendButton(page)).toHaveText('Sending…');
    await expect.poll(() => sent.length).toBe(1);

    await page.clock.fastForward(21_000);
    await expect(status(page)).toContainText('We could not reach the server.');
    await expect(status(page).locator('a[href="tel:+16192899205"]')).toBeVisible();
    await expect(sendButton(page)).toHaveText('Send my request');
    await expect(sendButton(page)).not.toHaveAttribute('aria-disabled', 'true');
    await expectKept(page);

    state.gate = null;
    await sendButton(page).click();
    await expect(status(page)).toHaveText(SENT);
  });

  test('focus stays on the Send button while a request is out', async ({ page }) => {
    const { state } = await openTicket(page);
    let release!: () => void;
    state.gate = new Promise<void>((resolve) => (release = resolve));
    await fillIn(page);
    await waitForToken(page);
    await sendButton(page).focus();
    await page.keyboard.press('Enter');
    await expect(sendButton(page)).toHaveText('Sending…');
    await expect(sendButton(page)).toBeFocused();
    release();
    await expect(status(page)).toHaveText(SENT);
    await expect(sendButton(page)).toBeFocused();
  });

  test('what is typed while the request is out is not wiped when it succeeds', async ({ page }) => {
    const { state } = await openTicket(page);
    let release!: () => void;
    state.gate = new Promise<void>((resolve) => (release = resolve));
    await fillIn(page);
    await send(page);
    await expect(sendButton(page)).toHaveText('Sending…');
    await page.fill('#fo', 'A second problem: the router keeps restarting.');
    await addService(page, 'network');
    release();
    await expect(status(page)).toHaveText(SENT);
    await expect(page.locator('#fn')).toHaveValue(''); // unchanged since sending, so cleared
    await expect(page.locator('#fo')).toHaveValue('A second problem: the router keeps restarting.');
    await expect(page.locator('#tx')).toContainText('Network support');
  });

  test('the status region is always in the page, so its text is announced', async ({ page }) => {
    await openTicket(page);
    await expect(page.locator('#fs')).toHaveAttribute('role', 'status');
    await expect(page.locator('#fs')).not.toHaveAttribute('hidden', /.*/);
    await expect(page.locator('#fs')).toBeEmpty();
  });

  test('if the Turnstile widget itself fails, the visitor is told and nothing is sent', async ({ page }) => {
    const { sent } = await openTicket(page, { token: false });
    await fillIn(page);
    type Stub = { __turnstile?: { options: Record<string, () => void> } };
    await expect.poll(() => page.evaluate(() => Boolean((window as unknown as Stub).__turnstile))).toBe(true);
    await page.evaluate(() => (window as unknown as Stub).__turnstile!.options['error-callback']());
    await sendButton(page).click();
    await expect(status(page)).toContainText('The security check could not load.');
    expect(sent).toHaveLength(0);
    await expectKept(page);
  });
});

test.describe('backups and no JavaScript', () => {
  test('email and copy are still there, and "nothing is sent" is gone', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: 'http://127.0.0.1:4322' });
    await openTicket(page);
    await fillIn(page);
    await expect(page.locator('#te')).toHaveAttribute(
      'href',
      /^mailto:support@geekycleantechnology\.com\?subject=Service%20request&body=.*Pat%20Example.*pat%40example\.invalid/
    );
    await page.click('#tc');
    await expect(page.locator('#tm')).toContainText('Copied.');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('Email: pat@example.invalid');
    await expect(page.locator('body')).not.toContainText('Nothing is sent from this page');
  });

  test.describe('without JavaScript', () => {
    test.use({ javaScriptEnabled: false });

    test('the form is gone and a link to /contact takes its place', async ({ page }) => {
      await page.goto('/');
      await expect(page.locator('#fm')).toBeHidden();
      await expect(ticket(page).locator('a[href="/contact"]')).toBeVisible();
      await expect(ticket(page).locator('a[href="tel:+16192899205"]')).toBeVisible();
      await expect(ticket(page).locator('a[href^="mailto:support@geekycleantechnology.com"]').first()).toBeVisible();
      await expect(page.locator('body')).not.toContainText('Nothing is sent from this page');
    });
  });

  test('with JavaScript the link to /contact is not shown', async ({ page }) => {
    await page.goto('/');
    await expect(ticket(page).locator('a[href="/contact"]')).toBeHidden();
  });
});
