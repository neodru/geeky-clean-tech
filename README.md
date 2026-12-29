# Geeky Clean Technology — Website

Marketing site for [Geeky Clean Technology](https://geekycleantechnology.com), a San Diego IT support and technology services company (home, senior, small-business, cybersecurity, and monthly technology concierge support).

Built with [Astro 7](https://astro.build/) and [Tailwind CSS v4](https://tailwindcss.com/), starting from the open-source [AstroWind](https://github.com/arthelokyo/astrowind) template (MIT). Deployed on Cloudflare Workers (static assets plus a small Worker for the contact form).

## Getting started

Requires Node.js 22+ (see `.nvmrc`).

```sh
npm ci
npm run dev        # http://localhost:4321
```

| Command                  | What it does                                                                         |
| ------------------------ | ------------------------------------------------------------------------------------ |
| `npm run dev`            | Local dev server                                                                     |
| `npm run build`          | Production build to `dist/`                                                          |
| `npm run preview`        | Serve the production build locally                                                   |
| `npm run preview:worker` | Build, then run the site and `/api/*` in the Workers runtime (http://localhost:8787) |
| `npm run check:worker`   | Bundle the Worker without deploying (run `npm run build` first; runs in CI)          |
| `npm run check`          | `astro check` + ESLint + Prettier (runs in CI)                                       |
| `npm run fix`            | Auto-fix ESLint and Prettier issues                                                  |
| `npm run test:home`      | Homepage tests at 375, 768 and 1280px, plus the ticket and navigation (runs in CI)   |

## Where things live

| Path                                   | Purpose                                                                           |
| -------------------------------------- | --------------------------------------------------------------------------------- |
| `src/config.yaml`                      | Site name, URL, default SEO metadata, blog on/off, analytics, theme               |
| `src/navigation.ts`                    | Header and footer menus                                                           |
| `src/data/services.ts`                 | Content for every service page (features, FAQs, cross-sell, SEO)                  |
| `src/pages/[service].astro`            | Renders one page per entry in `services.ts`                                       |
| `src/data/catalog.json`                | Service menu, packages, and prices — generated from Notion, do not edit by hand   |
| `scripts/sync-catalog.mjs`             | Pulls the Notion Service Catalog into `catalog.json`                              |
| `src/utils/serviceSearch.ts`           | "Find a service" search on `/pricing` (synonyms, typos, ranking)                  |
| `src/pages/*.astro`                    | Standalone pages: home, about, contact, services, service area, monthly concierge |
| `src/home/`                            | The homepage's own design: layout, `home.css`, components, data and scripts       |
| `src/pages/privacy.md`, `terms.md`     | Legal pages                                                                       |
| `src/data/post/`                       | Blog posts (Markdown/MDX). The blog is disabled until the first post is added     |
| `functions/api/contact.ts`             | Contact form handler (→ Notion)                                                   |
| `worker/index.ts`                      | Worker entry: routes `/api/*` to the handlers in `functions/api/`                 |
| `wrangler.jsonc`                       | Cloudflare Workers configuration (static assets, routing, previews)               |
| `src/components/`, `src/layouts/`      | UI building blocks (from AstroWind, restyled)                                     |
| `src/assets/`                          | Images, favicons, global styles                                                   |
| `public/_redirects`, `public/_headers` | Cloudflare redirects, security headers, and cache headers                         |
| `.agents/skills/`                      | How-to notes for AI coding agents (add a page, component, post; styling)          |

### Adding a service page

Add an entry to `services` in `src/data/services.ts` with a new `slug`, then link it from `src/navigation.ts`. The page is generated at `/<slug>`.

### Changing prices or services

Notion is the master copy of the service menu and packages shown on `/pricing`.

1. Edit the **Service Catalog — Geeky Clean Technology** database in Notion. Only rows with **Active** checked are published.
2. Run `NOTION_TOKEN=... npm run sync:catalog` locally, or run **Sync catalog from Notion** from the GitHub Actions tab (it also runs daily). The workflow opens a pull request with the changes.
3. Merge the pull request to publish.

The sync validates every row (known Area, hours in 15-minute steps, prices filled in, one hourly rate, globally unique positive service SKUs) and changes nothing if a row is wrong. A new Area in Notion must also be added to `AREAS` in `scripts/sync-catalog.mjs`.

### Turning the blog on

1. Add posts to `src/data/post/`.
2. Set `apps.blog.isEnabled: true` in `src/config.yaml`.
3. Remove the blog rules from `public/_redirects`.

## Contact form

`/contact` posts to `/api/contact`, which the Worker (`worker/index.ts`) routes to `functions/api/contact.ts`. The handler validates the submission and creates a row in the Notion [Website Leads](https://www.notion.so/e61123ba4ee848b9ad0983d34405bff1) database (Dashboard → Sales CRM). Honeypot and optional Cloudflare Turnstile block bots; the function rejects posts from other origins.

## Configuration

Site and contact form: set in Cloudflare → Workers & Pages → the Worker → Settings. Runtime values go under Variables and secrets; build values go under Build → Variables and secrets. Previews do not inherit production runtime values, so set theirs separately (see [Worker Previews configuration](https://developers.cloudflare.com/workers/previews/configuration/)).

| Variable                       | Kind               | Purpose                                                                                            |
| ------------------------------ | ------------------ | -------------------------------------------------------------------------------------------------- |
| `NOTION_TOKEN`                 | Secret (runtime)   | Notion internal integration token; the integration must be connected to the Website Leads database |
| `NOTION_DATABASE_ID`           | Variable (runtime) | Website Leads database ID (`e61123ba4ee848b9ad0983d34405bff1`)                                     |
| `TURNSTILE_SECRET_KEY`         | Secret (runtime)   | Optional. Enables the server-side Turnstile check                                                  |
| `PUBLIC_TURNSTILE_SITE_KEY`    | Variable (build)   | Optional. Renders the Turnstile widget; set together with `TURNSTILE_SECRET_KEY`                   |
| `PUBLIC_CONTACT_FORM_ENDPOINT` | Variable (build)   | Optional. Overrides `/api/contact` (testing only)                                                  |

`PUBLIC_*` variables are baked in at **build** time, so redeploy after changing them. See `.env.example`.

Cloudflare production builds (`WORKERS_CI_BRANCH=main`, or `CF_PAGES_BRANCH=main` on Pages) reject official
Turnstile test site keys. Configure a real widget site key and its matching runtime
secret in Production; test keys belong only in the dedicated test Preview.
This guard does not require Turnstile when both keys are intentionally unset.
If the production branch changes, update the guard in `src/utils/turnstile.ts`.

Notion select names cannot contain commas. The handler removes commas from the
stored Service name while retaining the form's original label and package plan.

Catalog sync: set as a GitHub repository secret (or in your shell for local runs).

| Variable       | Kind                     | Purpose                                                                                                                      |
| -------------- | ------------------------ | ---------------------------------------------------------------------------------------------------------------------------- |
| `NOTION_TOKEN` | GitHub repository secret | Notion integration secret used by `npm run sync:catalog`. The integration must be connected to the Service Catalog database. |

Cloudflare secrets do not configure GitHub Actions. Create `NOTION_TOKEN` under
GitHub repository Settings → Secrets and variables → Actions, using a read-only
integration connected to the Service Catalog. Enable “Allow GitHub Actions to
create and approve pull requests” under Settings → Actions → General so the sync
can open an update PR, then manually run **Sync catalog from Notion**.

## Deployment

Cloudflare Workers Builds builds `main` with `npm run build` and deploys with `npx wrangler deploy`; other branches get a preview with `npx wrangler preview`. `wrangler.jsonc` serves `dist/` as static assets and runs `worker/index.ts` for `/api/*` only. GitHub Actions (`.github/workflows/actions.yaml`) runs `npm run check`, a build, a Worker bundle check, the booking tests, and the homepage tests on each PR.

The production `workers.dev` URL is off (`workers_dev: false`), so production is reachable only on the custom domain and every `*.workers.dev` hostname is a preview.

### Moving from Cloudflare Pages (one-time)

The site previously ran on Cloudflare Pages. `functions/` is unchanged, so the Pages project keeps working from the same repository until it is switched off.

1. In Cloudflare, create a Worker named `geeky-clean-tech` from this repository (Workers Builds). Build command `npm run build`, deploy command `npx wrangler deploy`, preview command `npx wrangler preview`.
2. Copy the build variable `PUBLIC_TURNSTILE_SITE_KEY` and the runtime values `NOTION_TOKEN`, `NOTION_DATABASE_ID`, and `TURNSTILE_SECRET_KEY` from the Pages project to the Worker.
3. Open a preview URL and submit a test lead; confirm the row appears in Notion.
4. Move the custom domain from the Pages project to the Worker, then repeat the test on the live domain.
5. Turn off automatic deployments on the Pages project. Delete it once the Worker has run cleanly for a week.

Known differences from Pages: `/about` → `/about/` style redirects answer `307` instead of `308`, and the `*.pages.dev` hostname does not carry over.

## License

Site content and branding © Geeky Clean Technology. Template code is MIT-licensed; see [LICENSE.md](./LICENSE.md).

## Booking verification

Install browser dependencies once with `npx playwright install --with-deps chromium`.
Run `npm run test:booking` for desktop Chromium and a mobile viewport with touch
emulation. The command builds the site and starts a local production preview.
In proxy-only Node 24 environments, enable inherited proxy support with
`NODE_USE_ENV_PROXY=1 npm run test:booking`.
GitHub Actions also runs this suite on PRs and pushes to `main`, retaining failure
evidence for seven days. It covers plain-language search, keyboard selection, exact service/package
prefill, submitted fields, success feedback, invalid inputs, recoverable server
and network errors, retries, and stale-plan clearing. Browser submissions use
mocked API responses; separate checks run the actual contact handler and Worker router with mocked
Notion calls. Neither establishes real Notion persistence. Mobile emulation does
not establish Safari or physical-device compatibility.

### Preview UI checks

Set `E2E_PREVIEW_URL` to a Cloudflare preview URL and run
`npm run test:booking:preview` to reuse the desktop/mobile UI scenarios on the
hosted build. These checks intercept form submissions and block every unmatched
POST, so they cannot create Notion leads. They verify search, keyboard access,
selection, validation, and success/error rendering with mocked responses.
When `HTTPS_PROXY` is configured, the preview browser uses it.
Open the report with `npx playwright show-report playwright-report/preview-ui`.

### Real preview-to-Notion checks

Create a **dedicated test database**, with the same properties as Website Leads:
Name (title), Lead Status, Service, Audience, Source (select), Email (email), Phone
(phone), and Message (rich text). Connect the preview's Notion integration and a
read integration used by the tests. Keep the production database out of this flow.

On a Cloudflare **preview** deployment containing these changes, configure (in the Worker's Preview settings):

- `NOTION_TOKEN`: secret with write access to the test database.
- `NOTION_DATABASE_ID`: the test database ID.
- `E2E_NOTION_TEST_DATABASE_ID`: the same test database ID. This enables the
  read-only `/api/booking-test-target` preflight on preview hostnames only.
- Leave `PUBLIC_CONTACT_FORM_ENDPOINT` unset so the form uses `/api/contact`.
- For bot verification, use Cloudflare's official test keys on the dedicated
  preview: `PUBLIC_TURNSTILE_SITE_KEY=1x00000000000000000000AA` and
  `TURNSTILE_SECRET_KEY=1x0000000000000000000000000000000AA`.
  Alternatively leave both unset on the dedicated test preview. Production bot
  verification is never changed or bypassed. Redeploy after build-variable changes.

Set these environment variables in the shell that runs the tests (do not commit
secrets):

| Variable                      | Purpose                                                                                  |
| ----------------------------- | ---------------------------------------------------------------------------------------- |
| `E2E_PREVIEW_URL`             | HTTPS preview origin, such as `https://<preview>-geeky-clean-tech.<account>.workers.dev` |
| `E2E_NOTION_TEST_DATABASE_ID` | Dedicated test database ID; production Website Leads is explicitly rejected              |
| `E2E_NOTION_TOKEN`            | Secret with read access to that database                                                 |

Run `npm run test:booking:integration`. Missing configuration skips these tests.
The preflight must confirm that the preview's actual write target matches the
expected test database before any submission. Each desktop/mobile service and
package test uses a unique synthetic name and `example.invalid` email, then
checks for exactly one matching Notion record and all submitted fields. Plans
are stored in Message as `Plan: <id>`, matching the existing handler. A second
query checks for duplicates 1.5 seconds after the initial match; this is a bounded
observation, not a guarantee against indefinitely delayed writes. Test records
remain in the dedicated database for inspection; remove them there when finished.

Open a report with `npx playwright show-report playwright-report/local` or
`npx playwright show-report playwright-report/integration`. Local failures retain
screenshots and Playwright traces in `test-results/`; traces include request data.
Integration traces are disabled to avoid retaining Notion authorization headers;
failure screenshots remain available. Reports and results are ignored by Git.

## Homepage

`/` is a separate design from every other page. `src/pages/index.astro` only assembles it; everything else is in `src/home/`:

- `HomeLayout.astro` and `home.css` replace `Layout.astro` and `tailwind.css` for this one page. The homepage CSS scans only `src/home`, and `src/assets/styles/tailwind.css` has `@source not "../../home"`, so neither design sees the other's classes. Never import `tailwind.css` or `CustomStyles.astro` from `src/home`, or `home.css` from anywhere else.
- The search and social head (title, canonical, Open Graph, JSON-LD, site verification) is `src/components/common/SiteHead.astro`, shared by both layouts. Change it there.
- There is no `<ClientRouter />` on `/`. The other pages have one; it falls back to a full page load when it navigates to `/`, which is what the homepage's scripts need. Don't add the router to the homepage.
- JetBrains Mono is declared in `astro.config.ts` and loaded only by `HomeLayout.astro`. The drawing and palette colors in `src/home` are hard-coded on purpose; the token rule applies to the rest of the site.
- The ticket posts to `/api/contact` (`functions/api/contact.ts`) using the same Turnstile setup and honeypot as `/contact`. `src/home/data/contact.ts` maps each ticket service to a value in `src/data/contactServices.ts`; `tests/home/handler.spec.ts` fails if the two drift apart.

Run `npm run test:home` (needs `npx playwright install --with-deps chromium` once). It builds the site, serves it on port 4322 and mocks `/api/contact` and Turnstile, so it never writes a lead.
