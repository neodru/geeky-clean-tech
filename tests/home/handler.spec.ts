// The homepage ticket against the real contact handler (functions/api/contact.ts).
// The handler and the ticket's own payload code are bundled together, then a request is built the
// way a browser builds it. Only Notion and Turnstile are mocked, so nothing real is ever written or checked.
import { test, expect } from '@playwright/test';
import { buildSync } from 'esbuild';
import { mkdtempSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const bundleDir = mkdtempSync(join(tmpdir(), 'gct-home-handler-'));
const bundlePath = join(bundleDir, 'bundle.cjs');
buildSync({
  stdin: {
    contents: `
      export * from './functions/api/contact.ts';
      export { allowedContactServices } from './src/data/contactServices.ts';
      export { leadFields, serverLength, ticketMessage, emptyTicket } from './src/home/lib/ticket.ts';
      export { audiences, audienceFor, contactService, otherService, limits } from './src/home/data/contact.ts';
      export { services } from './src/home/data/services.ts';
    `,
    resolveDir: fileURLToPath(new URL('../../', import.meta.url)),
    loader: 'ts',
  },
  outfile: bundlePath,
  bundle: true,
  platform: 'node',
  format: 'cjs',
});
const lib = createRequire(import.meta.url)(bundlePath) as typeof import('../../functions/api/contact') &
  Pick<typeof import('../../src/data/contactServices'), 'allowedContactServices'> &
  Pick<typeof import('../../src/home/lib/ticket'), 'leadFields' | 'serverLength' | 'ticketMessage' | 'emptyTicket'> &
  Pick<
    typeof import('../../src/home/data/contact'),
    'audiences' | 'audienceFor' | 'contactService' | 'otherService' | 'limits'
  > &
  Pick<typeof import('../../src/home/data/services'), 'services'>;
const { onRequestPost, validate, allowedContactServices, leadFields, serverLength, emptyTicket } = lib;
const { audiences, audienceFor, contactService, otherService, limits, services } = lib;
test.afterAll(() => rmSync(bundleDir, { recursive: true, force: true }));

type Ticket = typeof emptyTicket;
const ticket = (patch: Partial<Ticket> = {}): Ticket => ({
  ...emptyTicket,
  name: 'Pat Example',
  email: 'pat@example.invalid',
  phone: '619 555 0100',
  ...patch,
});

/** What the ticket script sends: the lead fields, an empty honeypot and, when there is one, the Turnstile token. */
function formFor(t: Ticket, token = '') {
  const form = new FormData();
  for (const [key, value] of Object.entries(leadFields(t))) form.append(key, value);
  form.append('_gotcha', '');
  if (token) form.append('cf-turnstile-response', token);
  return form;
}

/**
 * Posts like a browser does. The body goes through a real multipart round trip first, because
 * that is where a browser turns every line break into CRLF.
 */
async function post(form: FormData, env: Record<string, string> = {}) {
  const sent = new Request('https://test.example/api/contact', { method: 'POST', body: form });
  const request = new Request('https://test.example/api/contact', {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      Origin: 'https://test.example',
      'Content-Type': sent.headers.get('content-type')!,
    },
    body: await sent.arrayBuffer(),
  });
  const originalFetch = globalThis.fetch;
  const calls: { url: string; body: unknown }[] = [];
  globalThis.fetch = async (url, options) => {
    const target = String(url);
    calls.push({ url: target, body: options?.body });
    if (target.startsWith('https://challenges.cloudflare.com/')) {
      const response = (options?.body as FormData).get('response');
      return Response.json({ success: response === 'good-token' });
    }
    return Response.json({ id: 'synthetic-notion-page' });
  };
  try {
    const response = await onRequestPost({
      request,
      env: { NOTION_TOKEN: 'synthetic-token', NOTION_DATABASE_ID: 'synthetic-database', ...env },
    });
    const notion = calls.filter((call) => call.url === 'https://api.notion.com/v1/pages');
    return { status: response.status, json: await response.json(), calls, notion };
  } finally {
    globalThis.fetch = originalFetch;
  }
}

const text = (parts: { text: { content: string } }[]) => parts.map((part) => part.text.content).join('');

test.describe('every service the ticket can send is one the server accepts', () => {
  test('there is a contact value for each of the ten ticket services', () => {
    expect(Object.keys(contactService).sort()).toEqual(services.map((s) => s.key).sort());
    expect(services).toHaveLength(10);
  });

  for (const service of services) {
    test(`${service.name} goes through the handler as "${contactService[service.key]}"`, async () => {
      expect(allowedContactServices()).toContain(contactService[service.key]);
      const result = await post(formFor(ticket({ cart: [service.key] })));
      expect(result.status).toBe(200);
      expect(result.json).toEqual({ ok: true });
      expect(result.notion).toHaveLength(1);
      const properties = JSON.parse(String(result.notion[0].body)).properties;
      expect(properties.Service.select.name).toBe(contactService[service.key].replaceAll(',', ''));
    });
  }

  test('with nothing selected the service is "Other / Not sure", which the server accepts', async () => {
    expect(allowedContactServices()).toContain(otherService);
    expect(leadFields(ticket()).service).toBe(otherService);
    const result = await post(formFor(ticket()));
    expect(result.status).toBe(200);
    expect(JSON.parse(String(result.notion[0].body)).properties.Service.select.name).toBe(otherService);
  });

  test('every "Who is this for?" choice is one the server accepts', async () => {
    expect([...audiences]).toEqual(['Home / Personal', 'Senior / Family', 'Business']);
    for (const audience of audiences) {
      const result = await post(formFor(ticket({ audience })));
      expect(result.status, audience).toBe(200);
      expect(JSON.parse(String(result.notion[0].body)).properties.Audience.select.name).toBe(audience);
    }
    expect(audienceFor('home')).toBe('Home / Personal');
    expect(audienceFor('business')).toBe('Business');
  });
});

test('the first selected service is the service, and every selected service is in the message', async () => {
  const t = ticket({
    cart: ['repair', 'security', 'web'],
    note: 'Laptop is slow and I clicked a bad link.',
    est: true,
    rate: 'business',
    hrs: 2,
  });
  const result = await post(formFor(t));
  expect(result.status).toBe(200);
  const properties = JSON.parse(String(result.notion[0].body)).properties;
  expect(properties.Service.select.name).toBe('Computer Repair');
  const message = text(properties.Message.rich_text);
  for (const name of ['Computer repair', 'Cybersecurity', 'Web design']) expect(message).toContain(`- ${name}`);
  expect(message).toContain('Laptop is slow and I clicked a bad link.');
  expect(message).toContain('Estimate viewed: Business, 2 hr, $330 before parts');
  expect(text(properties.Name.title)).toBe('Pat Example');
  expect(properties.Email.email).toBe('pat@example.invalid');
  expect(properties.Phone.phone_number).toBe('619 555 0100');
});

test('phone is optional', async () => {
  const result = await post(formFor(ticket({ phone: '' })));
  expect(result.status).toBe(200);
  expect(JSON.parse(String(result.notion[0].body)).properties.Phone.phone_number).toBeNull();
});

test('email is required: the handler refuses a ticket without one and writes nothing', async () => {
  const result = await post(formFor(ticket({ email: '' })));
  expect(result.status).toBe(422);
  expect(result.notion).toHaveLength(0);
});

test.describe('the 5,000 character limit', () => {
  /** A ticket whose message is exactly `length` characters as the server counts them. */
  function ticketOfLength(length: number, lineBreaks = false): Ticket {
    const unit = lineBreaks ? 'ab\n' : 'x';
    const perUnit = lineBreaks ? 4 : 1; // a line break counts as two
    const base = serverLength(leadFields(ticket({ note: 'x' })).message) - 1;
    // Start a little under, then top up with plain characters until the count is exact.
    let t = ticket({ note: unit.repeat(Math.max(1, Math.floor((length - base) / perUnit) - 1)) });
    while (serverLength(leadFields(t).message) < length) t = ticket({ note: t.note + 'x' });
    return t;
  }

  test('a message of exactly 5,000 characters is accepted', async () => {
    const t = ticketOfLength(limits.message);
    expect(serverLength(leadFields(t).message)).toBe(limits.message);
    const result = await post(formFor(t));
    expect(result.status).toBe(200);
  });

  test('one character more is refused by the handler, and the ticket counts it as too long first', async () => {
    const t = ticketOfLength(limits.message + 1);
    expect(serverLength(leadFields(t).message)).toBeGreaterThan(limits.message);
    const result = await post(formFor(t));
    expect(result.status).toBe(422);
    expect(result.notion).toHaveLength(0);
  });

  test('line breaks count twice, as they do on the server', async () => {
    // Short as typed, long as sent: this is the case a plain length check would let through.
    const t = ticket({ note: 'ab\n'.repeat(1500) });
    const raw = leadFields(t).message.length;
    expect(raw).toBeLessThan(limits.message);
    expect(serverLength(leadFields(t).message)).toBeGreaterThan(limits.message);
    expect((await post(formFor(t))).status).toBe(422);

    // And a message that only just fits by the CRLF count is accepted.
    const fits = ticketOfLength(limits.message, true);
    expect(fits.note).toContain('\n');
    expect(serverLength(leadFields(fits).message)).toBe(limits.message);
    expect((await post(formFor(fits))).status).toBe(200);
  });
});

test.describe('Turnstile (mocked)', () => {
  const env = { TURNSTILE_SECRET_KEY: 'synthetic-secret' };

  test('a good token is verified once and the lead is written', async () => {
    const result = await post(formFor(ticket(), 'good-token'), env);
    expect(result.status).toBe(200);
    const checks = result.calls.filter((call) => call.url.startsWith('https://challenges.cloudflare.com/'));
    expect(checks).toHaveLength(1);
    expect((checks[0].body as FormData).get('response')).toBe('good-token');
    expect(result.notion).toHaveLength(1);
  });

  test('a missing or rejected token is a 403 and nothing is written', async () => {
    for (const token of ['', 'bad-token']) {
      const result = await post(formFor(ticket(), token), env);
      expect(result.status).toBe(403);
      expect(result.json).toEqual({ ok: false, error: 'Please complete the verification and try again.' });
      expect(result.notion).toHaveLength(0);
    }
  });
});

test('a filled honeypot looks like success but writes nothing', async () => {
  const form = formFor(ticket());
  form.set('_gotcha', 'bot');
  const result = await post(form);
  expect(result.status).toBe(200);
  expect(result.notion).toHaveLength(0);
});

test('validate() accepts the ticket payload for a typical ticket', () => {
  const form = new FormData();
  for (const [key, value] of Object.entries(leadFields(ticket({ cart: ['home'], note: 'Printer is offline.' }))))
    form.set(key, value);
  expect(validate(form).ok).toBe(true);
});
