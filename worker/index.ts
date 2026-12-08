/**
 * Cloudflare Worker entry point.
 *
 * Static pages are served straight from ./dist (see wrangler.jsonc); this
 * script only runs for /api/*. It routes those requests to the same handlers
 * the Cloudflare Pages project used (functions/api/*), so both platforms
 * answer identically while the site moves from Pages to Workers.
 */

import { onRequestPost as contactPost } from '../functions/api/contact';
import { onRequestGet as bookingTestTargetGet } from '../functions/api/booking-test-target';

interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
  NOTION_TOKEN?: string;
  NOTION_DATABASE_ID?: string;
  TURNSTILE_SECRET_KEY?: string;
  E2E_NOTION_TEST_DATABASE_ID?: string;
}

type Handler = (context: { request: Request; env: Env }) => Response | Promise<Response>;

const routes: Record<string, Partial<Record<string, Handler>>> = {
  '/api/contact': { POST: contactPost },
  '/api/booking-test-target': { GET: bookingTestTargetGet },
};

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const path = new URL(request.url).pathname.replace(/\/+$/, '');
    const route = routes[path];
    const handler = route?.[request.method];
    if (handler) return handler({ request, env });

    // No handler for this method: reads fall through to the static 404 page,
    // anything else is refused, as it was on Pages.
    if (request.method === 'GET' || request.method === 'HEAD') return env.ASSETS.fetch(request);
    return new Response(null, { status: 405 });
  },
};
