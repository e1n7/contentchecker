# Content Checker

An independent Next.js app for comparing draft text with selected regional reference lists. It is not affiliated with or endorsed by Brainly, and results are informational rather than moderation decisions.

## How it works

The browser sends text to the same-origin `/api/analyze-content` route. The route runs in a Cloudflare Worker through the OpenNext adapter, reads enabled patterns from the private D1 `ban_words` table, and returns matches, occurrence counts, and an escaped highlighted preview. The word list is never sent to the browser or stored in this repository.

Matching is case-insensitive substring matching, so a rule can match inside a longer word and produce false positives. Submitted text is analyzed in memory and is not written to an application content table. Avoid entering passwords or other sensitive personal information.

D1 also stores rate-limit buckets and short-lived analysis slots. The Wrangler `DB` binding points to the existing `contentchecker-d1-migrated` database. Do not replace that database or its data as part of a code deployment.

## Supported reference lists

- United States (`US`)
- Brazil (`BR`)
- Romania (`RO`)
- Philippines (`PH`)

## Local development

```bash
npm ci
npm run dev
```

Open <http://localhost:3000>. `next.config.mjs` initializes the OpenNext Cloudflare development integration, and Wrangler uses a local D1 simulation. To apply the checked-in schema migration to that local database only, run:

```bash
npx wrangler d1 migrations apply contentchecker-d1-migrated --local
```

Do not add `--remote` unless you are intentionally changing the existing Cloudflare database.

To build and run the app locally in the Workers runtime, use `npm run preview`. To deploy manually with Cloudflare credentials, use `npm run deploy`; it builds with OpenNext and deploys the generated Worker.

## Cloudflare deployment

The app runs on Cloudflare Workers through `@opennextjs/cloudflare`. `wrangler.jsonc` targets the `contentchecker` Worker, uses `.open-next/worker.js` and `.open-next/assets`, enables `nodejs_compat`, and binds D1 as `DB` to `contentchecker-d1-migrated` (`743f8aab-6802-4a4c-bf29-fcb29f2d8dd0`). The D1 schema is in `migrations/0001_init.sql`; private word-list data is not included in Git and is not imported by a deployment.

For Cloudflare Workers Builds, configure the repository root as `/`, the production branch as `main`, the build command as `npx @opennextjs/cloudflare build`, and the deploy command as `npx @opennextjs/cloudflare deploy`. OpenNext's adapter commands build the Worker and deploy it to Cloudflare. A production deployment updates Worker code but does not recreate or seed the D1 database.

Worker Previews require a `previews` block in Wrangler configuration. Because this app reads data from D1, configure a separate preview/test D1 database before enabling Preview builds; do not point previews at the production word list or rate-limit tables. Until that is set up, keep Preview builds disabled.

## Google site verification

The verification files are kept in `public/` and are served from the site root:

- `/googleb5bf89e18c0c4001.html`
- `/googlecfdf486f910c800d.html`

## Checks

```bash
npm test
npm run lint
npm run cf:build
```
