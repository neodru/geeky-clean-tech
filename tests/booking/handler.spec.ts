import { test, expect } from '@playwright/test';
import { buildSync } from 'esbuild';
import { mkdtempSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { onRequestGet } from '../../functions/api/booking-test-target';
import { syntheticLead } from './helpers';

// Bundle JSON as Pages does, without requiring modern import attributes in
// application code that Cloudflare's older Functions compiler cannot parse.
const bundleDir = mkdtempSync(join(tmpdir(), 'gct-booking-handler-'));
const bundlePath = join(bundleDir, 'contact.cjs');
buildSync({
  stdin: {
    contents:
      "export * from './functions/api/contact.ts'; export { allowedContactServices } from './src/data/contactServices.ts'; export { default as worker } from './worker/index.ts';",
    resolveDir: fileURLToPath(new URL('../../', import.meta.url)),
    loader: 'ts',
  },
  outfile: bundlePath,
  bundle: true,
  platform: 'node',
  format: 'cjs',
});
const { onRequestPost, validate, notionPage, allowedContactServices, worker } = createRequire(import.meta.url)(
  bundlePath
) as typeof import('../../functions/api/contact') &
  Pick<typeof import('../../src/data/contactServices'), 'allowedContactServices'> & {
    worker: (typeof import('../../worker/index'))['default'];
  };
test.afterAll(() => rmSync(bundleDir, { recursive: true, force: true }));

// Exercise the actual contact handler with only the external Notion call mocked.
// These checks do not establish persistence in a real Notion database.
for (const selection of [
  { service: 'Wi-Fi & Home Network Fix', plan: '' },
  { service: 'Package: Wi-Fi That Just Works', plan: 'wi-fi-that-just-works' },
  {
    service: 'Package: New Phone, Made Easy',
    plan: 'new-phone-made-easy',
    notionService: 'Package: New Phone Made Easy',
  },
]) {
  test(`Contact handler writes complete ${selection.service} payload once`, async () => {
    const lead = { ...syntheticLead(), service: selection.service, plan: selection.plan };
    const form = new FormData();
    for (const [key, value] of Object.entries(lead)) form.set(key, value);
    const originalFetch = globalThis.fetch;
    const writes: { url: string; body: string }[] = [];
    globalThis.fetch = async (url, options) => {
      writes.push({ url: String(url), body: String(options?.body) });
      return Response.json({ id: 'synthetic-notion-page' });
    };
    try {
      const response = await onRequestPost({
        request: new Request('https://test.example/api/contact', {
          method: 'POST',
          headers: { Accept: 'application/json', Origin: 'https://test.example' },
          body: form,
        }),
        env: { NOTION_TOKEN: 'synthetic-test-token', NOTION_DATABASE_ID: 'synthetic-test-database' },
      });
      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({ ok: true });
      expect(writes).toHaveLength(1);
      expect(writes[0].url).toBe('https://api.notion.com/v1/pages');
      const payload = JSON.parse(writes[0].body);
      expect(payload.parent.database_id).toBe('synthetic-test-database');
      const properties = payload.properties;
      const text = (parts: { text: { content: string } }[]) => parts.map((part) => part.text.content).join('');
      expect(text(properties.Name.title)).toBe(lead.name);
      expect(properties.Email.email).toBe(lead.email);
      expect(properties.Phone.phone_number).toBe(lead.phone);
      expect(properties.Audience.select.name).toBe(lead.audience);
      expect(properties.Service.select.name).toBe(selection.notionService ?? lead.service);
      expect(text(properties.Message.rich_text)).toBe(
        lead.plan ? `${lead.message}\n\nPlan: ${lead.plan}` : lead.message
      );
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
}

test('every offered service produces valid Notion select names after form validation', () => {
  for (const service of allowedContactServices()) {
    const form = new FormData();
    for (const [key, value] of Object.entries({ ...syntheticLead(), service })) form.set(key, value);
    const result = validate(form);
    expect(result.ok, `Form choice must be accepted: ${service}`).toBe(true);
    if (!result.ok) throw new Error(result.error);
    for (const value of Object.values(notionPage('synthetic-test-database', result.lead).properties)) {
      if ('select' in value) {
        expect(value.select.name).not.toContain(',');
        expect(value.select.name.trim()).not.toBe('');
      }
    }
  }
});

test('server rejects invalid inputs and cross-origin requests without writing', async () => {
  const originalFetch = globalThis.fetch;
  let writes = 0;
  globalThis.fetch = async () => {
    writes++;
    return Response.json({});
  };
  try {
    for (const [field, value, origin, status] of [
      ['name', '', 'https://test.example', 422],
      ['email', 'invalid', 'https://test.example', 422],
      ['service', 'Unknown service', 'https://test.example', 422],
      ['name', 'E2E TEST', 'https://other.example', 403],
    ] as const) {
      const form = new FormData();
      for (const [key, content] of Object.entries({ ...syntheticLead(), service: 'Home IT Support' }))
        form.set(key, content);
      form.set(field, value);
      const response = await onRequestPost({
        request: new Request('https://test.example/api/contact', {
          method: 'POST',
          headers: { Accept: 'application/json', Origin: origin },
          body: form,
        }),
        env: { NOTION_TOKEN: 'synthetic-test-token', NOTION_DATABASE_ID: 'synthetic-test-database' },
      });
      expect(response.status).toBe(status);
    }
    expect(writes).toBe(0);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('integration preflight rejects production, mismatched targets, and production bot secrets', () => {
  const id = '11111111111111111111111111111111';
  const valid = { NOTION_DATABASE_ID: id, E2E_NOTION_TEST_DATABASE_ID: id };
  const probe = (host: string, env = valid) =>
    onRequestGet({ request: new Request(`https://${host}/api/booking-test-target`), env });
  expect(probe('abc.project.pages.dev').status).toBe(200);
  expect(probe('branch-geeky-clean-tech.account.workers.dev').status).toBe(200);
  expect(probe('project.pages.dev').status).toBe(404);
  expect(probe('workers.dev').status).toBe(404);
  expect(probe('branch-geeky-clean-tech.account.workers.dev.evil.example').status).toBe(404);
  expect(probe('geekycleantechnology.com').status).toBe(404);
  expect(probe('abc.project.pages.dev', { ...valid, NOTION_DATABASE_ID: 'different' }).status).toBe(404);
  expect(
    probe('abc.project.pages.dev', {
      NOTION_DATABASE_ID: 'e61123ba4ee848b9ad0983d34405bff1',
      E2E_NOTION_TEST_DATABASE_ID: 'e61123ba4ee848b9ad0983d34405bff1',
    }).status
  ).toBe(404);
  expect(
    onRequestGet({
      request: new Request('https://abc.project.pages.dev/api/booking-test-target'),
      env: { ...valid, TURNSTILE_SECRET_KEY: 'production-secret' },
    }).status
  ).toBe(404);
});

test('Worker routes /api requests to the handlers and everything else to static assets', async () => {
  const assetRequests: string[] = [];
  const env = {
    ASSETS: {
      fetch: async (request: Request) => {
        assetRequests.push(`${request.method} ${new URL(request.url).pathname}`);
        return new Response('static 404 page', { status: 404 });
      },
    },
  };
  const send = (method: string, path: string, init: RequestInit = {}) =>
    worker.fetch(new Request(`https://test.example${path}`, { method, ...init }), env);
  const emptyForm = () => ({ body: new FormData(), headers: { Accept: 'application/json' } });

  // The contact handler answers POSTs, with or without a trailing slash.
  expect((await send('POST', '/api/contact', emptyForm())).status).toBe(422);
  expect((await send('POST', '/api/contact/', emptyForm())).status).toBe(422);
  // A plain form post (no JavaScript) is redirected back to the contact page.
  const plain = await send('POST', '/api/contact', { body: new FormData() });
  expect(plain.status).toBe(303);
  expect(plain.headers.get('Location')).toBe('https://test.example/contact/#send-error');
  // The preflight stays hidden outside a configured test preview.
  expect((await send('GET', '/api/booking-test-target')).status).toBe(404);
  expect(assetRequests).toEqual([]);

  // Reads without a handler get the static 404 page; other methods are refused.
  expect((await send('GET', '/api/contact')).status).toBe(404);
  expect((await send('HEAD', '/api/unknown')).status).toBe(404);
  expect(assetRequests).toEqual(['GET /api/contact', 'HEAD /api/unknown']);
  for (const [method, path] of [
    ['PUT', '/api/contact'],
    ['POST', '/api/booking-test-target'],
    ['POST', '/api/unknown'],
    ['DELETE', '/api'],
  ]) {
    expect((await send(method, path)).status, `${method} ${path}`).toBe(405);
  }
  expect(assetRequests).toHaveLength(2);
});
