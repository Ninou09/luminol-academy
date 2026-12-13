# Run and change Luminol Academy

[Documentation](README.md) · [Source map](CODE_MAP.md) · [Configuration](CONFIGURATION.md) · [Release guide](deployments.md)

## Choose a starting point

Use Node.js 24 and the pnpm version pinned in [package.json](../package.json). Run workspace commands at the repository root. Enable Corepack if available, or install the pinned pnpm release before continuing.

```bash
pnpm install --frozen-lockfile
pnpm db:generate
pnpm --filter @luminol/web dev
```

Visit [English](http://localhost:3000/en), [French](http://localhost:3000/fr) and [Arabic](http://localhost:3000/ar). A successful response from [/api/health](http://localhost:3000/api/health) confirms that the web process responds. It does not exercise the database or delivery providers. Public browsing can use fallback data. A CMS-only detail page may return 404 without a published record.

## Add a disposable local database

Copy the template only if the root environment file does not exist. Check the effective DATABASE_URL in your shell and file before applying migrations. The [Prisma configuration](../packages/database/prisma.config.ts) loads the root file. An exported value can take precedence.

```bash
test -f .env || cp .env.example .env
docker compose up -d --wait postgres
pnpm --filter @luminol/database migrate:deploy
```

The Compose service listens on port 5432. The command applies committed migrations to the selected database. Use `pnpm db:migrate --name describe_change` only when intentionally developing a schema change. Review the SQL and regeneration before opening a PR. Production migrations use the [dedicated workflow](../.github/workflows/production-migrations.yml).

## Pick the application

| Task             | Command                             | What to check                                             |
| ---------------- | ----------------------------------- | --------------------------------------------------------- |
| Public page      | `pnpm --filter @luminol/web dev`    | Port 3000, language switcher, keyboard and reduced motion |
| Staff workspace  | `pnpm --filter @luminol/admin dev`  | Port 3001, Clerk identity and database permissions        |
| Learner journey  | `pnpm --filter @luminol/portal dev` | Port 3002, ownership and organization scope               |
| Editorial schema | `pnpm --filter @luminol/studio dev` | Port 3333, approved test dataset and preview              |

For app-specific runtime variables follow [Configuration](CONFIGURATION.md). Keep real credentials out of examples, screenshots and browser fixtures.

## Follow one enquiry

1. Trace the selected programme from the [detail page](../apps/web/app/programmes/%5Bslug%5D/page.tsx) to [contact](../apps/web/app/contact/page.tsx).
2. Inspect [channel selection](../apps/web/components/enquiry-form.tsx) and [retry state](../apps/web/lib/use-submission-retry.ts). Exercise an interrupted submission using test data.
3. Review [request handling](../apps/web/app/api/enquiries/route.ts) and [submission deduplication](../apps/web/lib/public-form-submission.server.ts). Confirm the retry creates only one record.
4. Check staff follow-up in the authorized [CRM workspace](../apps/admin/app/crm/page.tsx). For a queued message, follow the [delivery runbook](POST_LAUNCH_OPERATIONS.md) before resending.

## Run the release checks

```bash
pnpm security:check
pnpm lint
pnpm format:check
pnpm typecheck
pnpm test
pnpm build
pnpm exec playwright install chromium
pnpm test:e2e --workers=2 --grep-invert "authenticated launch journeys"
```

Stop the admin dev server first. The [browser suite](../playwright.config.ts) uses 3001 for a [separate CMS fixture](../tests/fixtures/programme-server.cjs) that needs a built web app. For production-mode testing, free 3000 too and set `CI=1` for the Playwright command. A focused check is `pnpm test:e2e home-motion home-mobile-readability`.

If a protected test is skipped, record it separately. The [CI job](../.github/workflows/ci.yml) also exercises migrations, worker entry points and dependency auditing. Check the actual SHA and required results before merging.
