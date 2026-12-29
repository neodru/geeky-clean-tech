import { defineConfig } from '@playwright/test';

// Homepage tests (src/home): the two behavior and quality specs from gct-site, plus
// the ticket and navigation specs. Run with `npm run test:home`. The booking tests
// have their own config and port, so the two never share a server.
//
// The built site is served on port 4322. /api/contact is not served there: the
// specs mock it, and Turnstile and Notion are never reached.
// The official Turnstile test key makes the widget render; its script is stubbed in the specs.
export default defineConfig({
  testDir: './tests/home',
  fullyParallel: true,
  retries: 0,
  workers: 2,
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report/home' }]],
  outputDir: 'test-results/home',
  use: {
    baseURL: 'http://127.0.0.1:4322',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  webServer: {
    command: 'npm run build && node scripts/home-preview.mjs',
    url: 'http://127.0.0.1:4322',
    reuseExistingServer: false,
    timeout: 120_000,
    env: { PUBLIC_CONTACT_FORM_ENDPOINT: '/api/contact', PUBLIC_TURNSTILE_SITE_KEY: '1x00000000000000000000AA' },
  },
  projects: [
    // The browser specs run at three widths.
    ...[375, 768, 1280].map((width) => ({
      name: `${width}px`,
      testIgnore: /handler\.spec/,
      use: { viewport: { width, height: 850 } },
    })),
    // The handler spec has no page, so it runs once.
    { name: 'handler', testMatch: /handler\.spec/ },
  ],
});
