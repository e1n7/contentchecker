# Content Checker

An independent Next.js app for comparing draft text with selected regional reference lists. It is not affiliated with or endorsed by Brainly. Results are informational and do not predict moderation decisions.

## How it works

The browser sends text to the same-origin `/api/analyze-content` route. The route runs in a Cloudflare Worker through the OpenNext adapter and reads enabled patterns from the private D1 `ban_words` table. The full reference list stays on the server. The API returns matched terms, counts, and an escaped highlighted preview for display in the browser.

Matching is case-insensitive substring matching, so a rule can match inside a longer word and produce false positives. The `Alternates` button sits beside the results heading. Original chips are display-only and include their pattern counts. Alternate view shows only available one-character forms, without counts; copy icons appear only there, and each copies only its alternate. This does not change the submitted draft or determine how another platform will moderate it. The `Preview` heading follows the alert with normal spacing; the preview box expands to fill the remaining results height and scrolls internally when needed.

Submitted text is analyzed in memory and is not written to an application content table. Avoid entering passwords or other sensitive personal information. D1 stores rate-limit buckets and short-lived analysis slots.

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

Do not add `--remote` unless you are intentionally changing a Cloudflare database.

## Cloudflare deployment

The production config, `wrangler.jsonc`, targets the `contentchecker` Worker and binds `DB` to `contentchecker-d1-migrated` (`743f8aab-6802-4a4c-bf29-fcb29f2d8dd0`). The schema is in `migrations/0001_init.sql`. Private word-list data is not included in Git and is not imported by a deployment.

The unqualified Cloudflare build, preview, and deploy scripts use the production config:

```bash
npm run cf:build
npm run preview
npm run deploy
```

`npm run deploy` deploys to the production Worker. Do not use it for staging.

The staging config, `wrangler.staging.jsonc`, targets the separate `contentchecker-staging` Worker and `contentchecker-staging-d1` database (`ae473747-4421-4de1-b130-4a27be28172d`). Use these commands for staging:

```bash
npm run cf:build:staging
npm run preview:staging
npm run deploy:staging
```

Staging is a review environment. Its rendered page metadata sets `noindex` for `workers.dev` and local preview hosts. Production keeps the canonical URL at `https://contentchecker.dpdns.org`. The public `robots.txt` and `sitemap.xml` describe the production domain.

Cloudflare Workers Builds should use the intended branch and matching Wrangler config for each Worker. Keep Preview builds disabled until a separate preview/test D1 database is configured; do not point previews at the production word list or rate-limit tables.

## Icons and branding

The public icon assets are `public/icon.svg` for light mode, `public/favicon-dark.svg` for dark mode, `public/favicon.ico` for the legacy browser icon, and `public/apple-icon.png` for Apple touch icons. `app/layout.jsx` declares these explicitly with a versioned URL so browsers can request a fresh favicon. The theme effect switches the page icon to match the app theme. Keep icon paths in metadata and the header in sync when changing the brand art.

## Checks

```bash
npm test
npm run lint
npm run cf:build:staging
```
