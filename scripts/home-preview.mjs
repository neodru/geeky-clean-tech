// Serves dist/ for the homepage tests on port 4322, so they can run next to the
// booking tests (port 4321). Same programmatic preview as booking-preview.mjs.
import { preview } from 'astro';

const server = await preview({ root: process.cwd(), server: { host: '127.0.0.1', port: 4322 } });
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, async () => {
    await server.stop();
    process.exit(0);
  });
}
