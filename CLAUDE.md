# CLAUDE.md — GCT Astro + Cloudflare Site

## Project

- **Client:** Geeky Clean Technology (GCT's own site; San Diego mobile and remote IT support for homes, seniors, and small businesses)
- **Site:** geekycleantechnology.com, an 18-page marketing site (10 standalone pages + 8 generated service pages; blog built in but disabled)
- **Owner/maintainer:** Geeky Clean Technology (GCT). Dru Macasieb is the final reviewer.
- **Audience:** San Diego-area individuals, seniors and their families, and small-business owners looking for on-site or remote IT help
- **Primary conversion:** booking request through the `/contact` form ("Schedule IT Support"); secondary is a phone call to 619-289-9205

## Stack (do not change without asking)

- **Framework:** Astro (static output, `output: 'static'`), built from the AstroWind template. Check `package.json` for the version.
- **Styling:** Tailwind v4 (via `@tailwindcss/vite`). Tokens live in `src/components/CustomStyles.astro` (`--aw-*` variables) and are mapped to Tailwind in `src/assets/styles/tailwind.css`. There is no `tokens.css`.
- **Content:** service pages come from `src/data/services.ts`; prices and packages from `src/data/catalog.json` (generated from Notion, never edit by hand); blog posts in `src/data/post/` with the schema in `src/content.config.ts`. Site-wide settings are in `src/config.yaml`, menus in `src/navigation.ts`.
- **Hosting:** Cloudflare **Workers** with static assets (NOT Pages). Configured in `wrangler.jsonc`; `worker/index.ts` runs for `/api/*` only and calls the handlers in `functions/api/`. The old Pages project stays as a fallback until the domain cutover is confirmed.
- **Account:** GCT-owned Cloudflare account. Never reference, create, or move resources in a client account.
- **Repo:** GitHub `neodru/geeky-clean-tech`. `main` is production.
- **Package manager:** npm (`package-lock.json`; CI runs `npm ci`). Use only this one; never commit a second lockfile.

## Commands

```bash
npm ci
npm run dev             # local dev at http://localhost:4321
npm run build           # must pass with zero errors before any commit
npm run preview         # check the production build locally
npm run check           # astro check + ESLint + Prettier (same as CI)
npm run fix             # auto-fix ESLint and Prettier issues
npm run test:booking    # Playwright booking-flow tests, desktop and mobile
npm run sync:catalog    # pull the Notion Service Catalog into catalog.json (needs NOTION_TOKEN)
npm run preview:worker  # build, then run the site and /api/* in the Workers runtime (http://localhost:8787)
npm run check:worker    # bundle the Worker without deploying (needs a build first)
npx wrangler deploy     # PRODUCTION. Only when Dru explicitly says "deploy".
```

Workers Builds deploys production when a PR merges to `main`. Only Dru merges.

When an agent starts the dev server, use background mode: `astro dev --background`. Manage it with `astro dev stop`, `astro dev status`, and `astro dev logs`.

## Hard rules

1. **Static-first.** Ship zero client JS by default. Only use `client:*` directives when interactivity is truly required, and prefer `client:visible` or `client:idle` over `client:load`. Justify each one in the PR description. (The site currently has no `client:*` islands; it does use `<ClientRouter />` and small inline scripts.)
2. **No new dependencies** without asking first. That includes UI kits, icon packs, and animation libraries. Native CSS and Astro built-ins come first. Icons come from the bundled `tabler` set via `astro-icon`.
3. **Design tokens only.** Never hard-code hex colors, font sizes, or spacing. Use the `--aw-*` variables and the Tailwind theme colors (`primary`, `secondary`, `accent`, `muted`). If a value is missing, propose a new token instead of inventing one inline.
4. **Images:** use `~/components/common/Image.astro` (wraps `astro:assets` and `unpic`) with explicit `width`, `height`, and meaningful `alt`. Source images go in `src/assets/images/`, never `public/`. The only exception is favicons and OG images.
5. **No secrets in the repo.** Use `wrangler secret put` (or the Worker's Settings → Variables and secrets) for runtime secrets, and `.dev.vars` locally (gitignored). Previews have their own secrets and do not inherit production's. Never print or log secrets. See `.env.example` for the variable names.
6. **Never deploy, force-push, rewrite git history, or touch DNS/Cloudflare settings** unless Dru explicitly asks in this session.
7. **Don't rewrite site copy.** Fix typos and flag awkward phrasing, but keep the meaning. Mark any copy you draft yourself with `<!-- DRAFT: needs Dru's approval -->`.
8. **Verify Astro APIs.** Use the `astro-docs` MCP server (or https://docs.astro.build) before using any Astro API you aren't certain about, since APIs change between major versions. Don't rely on memory for config options. Read the matching guide before related work:
   - [Routing, dynamic routes, middleware](https://docs.astro.build/en/guides/routing/)
   - [Astro components](https://docs.astro.build/en/basics/astro-components/)
   - [Framework components (React, Vue, Svelte)](https://docs.astro.build/en/guides/framework-components/)
   - [Content collections](https://docs.astro.build/en/guides/content-collections/)
   - [Styling and Tailwind](https://docs.astro.build/en/guides/styling/)
   - [Internationalization](https://docs.astro.build/en/guides/internationalization/)

## Project structure

```
src/
  components/    # widgets/ (page sections), ui/, common/, blog/; PascalCase .astro, one per file
  layouts/       # Layout.astro wraps every page (SEO, fonts, JSON-LD); PageLayout.astro adds header/footer
  pages/         # file-based routes; [service].astro renders one page per services.ts entry
  data/          # services.ts, catalog.json (generated), contactServices.ts, post/ (blog)
  assets/        # images/, favicons/, styles/tailwind.css
  utils/         # permalinks, blog, serviceSearch
  config.yaml    # site name, URL, default SEO, blog on/off, theme
  navigation.ts  # header and footer menus
worker/          # index.ts, the Worker entry that routes /api/*
functions/api/   # request handlers (contact.ts, booking-test-target.ts)
scripts/         # sync-catalog.mjs
tests/           # Playwright booking-flow tests
vendor/          # AstroWind integration (reads config.yaml); don't edit casually
public/          # robots.txt, _headers, _redirects only
wrangler.jsonc   # Cloudflare Workers configuration
```

- Components accept typed `Props` interfaces.
- Keep components presentational; data comes from `src/data/` or props.
- Every page uses `PageLayout` (or `MarkdownLayout` for legal pages) and passes `metadata` with `title` and `description`.
- How-to notes for adding a page, component, or post are in `.agents/skills/`.

## Design system

- **Brand:** dark, premium, modern tech: near-black background with electric cyan glow accents; "white-glove" and patient in tone
- **Fonts:** Space Grotesk (headings) / Inter (body). Self-hosted through the Astro Fonts API with the Fontsource provider (`astro.config.ts`); never a Google Fonts `<link>`.
- **Palette:** defined in `CustomStyles.astro`. Primary `--aw-color-primary` (#22d3ee cyan), secondary `--aw-color-secondary` (#a855f7 violet), accent `--aw-color-accent` (#e8d9b5 champagne gold), page background #0a0a0f. The theme is `dark:only`; never build light-mode styles.
- **Figma source:** none on record. Build from the existing components and tokens. <!-- TODO Dru: add the Figma URL if one exists -->
- **Layout:** mobile-first. Test at 375px, 768px, 1280px, and 1920px.
- **Accessibility:** WCAG 2.2 AA. Use semantic landmarks, one `<h1>` per page, visible focus states, 4.5:1 text contrast, and respect `prefers-reduced-motion`.

## SEO and metadata (every page)

- Unique `<title>` (≤60 chars) and meta description (≤155 chars). Service pages set these as `metaTitle` and `metaDescription` in `services.ts`.
- Canonical URL and Open Graph + Twitter card tags (via `Layout.astro` and `Metadata.astro`)
- JSON-LD `LocalBusiness` + `ProfessionalService` and `Organization` in `Layout.astro`
- `@astrojs/sitemap` enabled; the build appends the sitemap to `robots.txt`
- 301 redirects for legacy URLs go in `public/_redirects`, which is also the old-to-new URL map (there is no `docs/redirects.md`).

## Performance budget (fail the task if exceeded)

| Metric                                          | Budget                                      |
| ----------------------------------------------- | ------------------------------------------- |
| Lighthouse Performance (mobile)                 | ≥ 95                                        |
| Lighthouse Accessibility / SEO / Best Practices | 100 / 100 / ≥ 95                            |
| LCP                                             | < 2.0 s                                     |
| CLS                                             | < 0.05                                      |
| Total JS shipped per page                       | < 30 KB gzipped (target 0)                  |
| Hero image                                      | ≤ 200 KB, AVIF/WebP, `fetchpriority="high"` |

## Cloudflare notes

- `wrangler.jsonc` serves `./dist` as static assets and sends only `/api/*` to the Worker (`run_worker_first`). Don't add `@astrojs/cloudflare` (SSR adapter) unless the task requires server rendering; ask first.
- `workers_dev` is `false` on purpose: production is reachable only on the custom domain, so every `*.workers.dev` hostname is a preview. The booking test preflight depends on that.
- Security headers are in `public/_headers`: `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy`, and a CSP limited to `frame-ancestors`, `base-uri`, and `object-src`. They apply to static files, not to `/api/*` responses. A `script-src` policy is not set because the site uses inline scripts and styles.
- Forms: `/contact` posts to `/api/contact`, handled by `functions/api/contact.ts`, which validates the submission and creates a row in the Notion **Website Leads** database. A honeypot, an origin check, and optional Cloudflare Turnstile block bots. Never use a `mailto:` form.
- Custom domain and DNS are managed by Dru in the GCT Cloudflare dashboard. Don't script them.

## Definition of done (run before saying a task is complete)

1. `npm run check` (astro check, ESLint, Prettier) and `npm run build` pass with no warnings. Use `npm run fix` for lint and formatting.
2. `npm run test:booking` and `npm run check:worker` pass if the change touches `/contact`, `/pricing`, the catalog, `functions/`, `worker/`, or `wrangler.jsonc`
   - If a step fails, fix the root cause and re-run every step. Never suppress a lint rule or skip a failing test.
3. Screenshots at 375px and 1280px of every changed page (use Playwright MCP if available)
4. Lighthouse mobile run on changed pages meets the budget above
5. No new hard-coded colors or sizes. `grep -rnE '#[0-9a-fA-F]{3,6}|rgba\(' src/components src/pages` already returns about 40 matches (mostly cyan glow shadows); the count must not go up.
6. All links resolve and every image has meaningful `alt`
7. Write a summary: what changed, files touched, anything needing Dru's approval, and any follow-ups

## Review before finishing

Read your full `git diff` before calling a task complete:

- **Scope:** only changes the task needs. Revert accidental edits to unrelated files.
- **Cleanup:** no debug code (`console.log`, `debugger`), orphaned imports, or commented-out blocks.
- **Secrets:** no credentials, tokens, API keys, or `.env` values in code or commits.
- **Docs:** update the README and inline comments when a public interface or configuration changes.
- **Tests:** every bug fix gets a regression test; every feature gets tests for the happy path and edge cases. Tests must not depend on live external services (mock Notion and Turnstile, as `tests/booking/` does).

## Git workflow

- Branch: `feat/<short-desc>`, `fix/<short-desc>`, or `content/<short-desc>`
- Conventional Commits (`feat:`, `fix:`, `style:`, `content:`, `chore:`)
- Small commits that each build on their own. Open a PR to `main`; Dru merges. CI (`.github/workflows/actions.yaml`) runs check, build, and the booking tests on every PR.

## Working style

- For anything touching more than 3 files, propose a short plan first and wait for "go".
- If a request conflicts with these rules, say so instead of silently picking one.
- If you're unsure about intent, ask one specific question. Don't guess.
- Stop and ask Dru after 3 failed attempts at the same build or test error, before any destructive operation (force push, history rewrite, production infrastructure change), and when requirements conflict with existing patterns or would break a public URL or API.
- Log time-relevant work in the final summary (start/end, task) for GCT billing.

## Client-specific notes

- Notion is the master copy of prices and services. Change them in the **Service Catalog — Geeky Clean Technology** database, then run the sync; the **Sync catalog from Notion** workflow also runs daily and opens a PR. Never hand-edit `src/data/catalog.json`.
- To add a service page, add an entry to `services` in `src/data/services.ts` and link it from `src/navigation.ts`. The `service-area` entry is the exception: it has its own page file.
- The blog is off (`apps.blog.isEnabled: false` in `src/config.yaml`) and its URLs redirect to `/` in `public/_redirects`. To turn it on: add posts, flip the flag, and remove those redirect rules.
- The contact form's service dropdown and the function's allow-list both come from `src/data/contactServices.ts`. Change them there so the form and the server stay in step.
- GCT is mobile and remote only, with no walk-ins. Don't add a street address, map pin, or storefront hours to copy or JSON-LD.
- `PUBLIC_*` variables are baked in at build time (Worker → Settings → Build → Variables and secrets), so a redeploy is needed after changing them.
- `.pnpmrc` is left over from the AstroWind template. The project uses npm.
