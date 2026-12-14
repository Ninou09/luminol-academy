# Academy journeys and release checks

[Album controls, guided reading and reviewed contact batches](BLIDA.md)

[Showcase](showcase/README.md) · [Routes](CODE_MAP.md) · [Commands](COMMANDS.md) · [Review](REVIEW.md)

## Visitors

Use the pause control on the banner to stop decorative motion. The choice is stored on the current browser. Reduced motion and data saving settings take precedence. On touch screens the tree uses its poster. A fine pointer and a viewport wider than 800 px enable the live tree when motion is allowed. The poster disappears once the first frame is painted.

Follow one of the three branches on the homepage or use the [school directory](https://luminol-academy-web.vercel.app/en/schools). The speed of the photograph entrances is independent of pointer movement. The catalogue shows the number of matches per school for the last submitted query. On phones, expand Filters to change school, language or delivery mode. Apply the filters, or clear them to see all programmes again. Comparison rows with different values have a brass edge. A missing value means the information has not been published.

In the worksheet reader, Previous and Next follow the current filtered list. A direct link outside that list opens the full sequence. Use the consultation or contact form to request a reply. A submitted enquiry does not guarantee a booking.

## Staff and record ownership

In the admin pipeline, choose Quick view to check the school, owner, source, consent warning and next action. Escape returns focus to the same card. The drawer uses the current permission-scoped result. Open the full record to make changes.

Use the academy PostgreSQL workspace for the new workflow. The separate SQLite application remains independent. There is no dual write. One enquiry can produce one client through the existing unique source reference. Different enquiries can belong to one person. Shared family numbers and addresses require review.

| Record   | Source and proposed destination                | Review before transferring                                                      |
| -------- | ---------------------------------------------- | ------------------------------------------------------------------------------- |
| Person   | SQLite contacts → PostgreSQL Client            | Verify identity and guardian relationships. Keep archived records separate.     |
| Interest | opportunities → Enquiry or CrmDeal             | Preserve source, owner and programme. Check for an open deal before adding one. |
| Learning | enrollments → Enrollment                       | Resolve a learner identity and a cohort first.                                  |
| Payment  | charges, payments and refunds → finance review | Reconcile DZD units, reversals and totals separately with the finance owner.    |

### Read-only contact rehearsal

Use Node 24, a consistent offline SQLite copy and a read-only PostgreSQL test replica. Supply `CRM_REVIEW_DATABASE_URL` through the local secret manager. Keep both data sources outside Git. Run from the repository root.

```sh
node packages/database/scripts/reconcile-contacts.mjs /secure/offline/academy.sqlite
pnpm exec vitest run scripts/reconcile-contacts.test.mjs
```

Only aggregate counts are printed. Each input row belongs to one category.

- **matched** means two normalized identifiers agree on one active record and both consent flags are true. This is a candidate for human review.
- **review** includes single identifiers, disagreements, absent consent and archived records.
- **ambiguous** includes shared identifiers in the source or multiple destination candidates.
- **newCandidate** has no matching identifier. **unidentified** lacks a usable identifier.

The script cannot import, delete or expand consent. It reads both contact sets into memory. For cutover, require a named data owner, an approved identity crosswalk, a verified restore, a write freeze on the old system and a signed reconciliation of open tasks and balances. Rehearse one synthetic enquiry twice and verify a single owner and next action. Stop before switching systems if totals differ. Keep the prior system and snapshot available for recovery.

## Release evidence

1. Run `python3 scripts/check-docs.py`. Add new page and handler links to the code map. After changing package scripts run `python3 scripts/check-docs.py --write` and review the command diff. This check covers relative Markdown links and headings, not remote website availability.
2. Run the [release checks](DEVELOPMENT.md#run-the-release-checks). The Linux Chromium run compares the compact French banner, Arabic mobile banner and English gallery against reviewed PNGs. The pages use bundled photography. Review the actual, expected and difference images before regenerating with `pnpm test:e2e journey-visual --update-snapshots` on Linux. Avoid refreshing snapshots for unrelated failures.
3. For authenticated preview runs use the restricted state files and URLs in [CI](../.github/workflows/ci.yml). Seed one synthetic open enquiry for an English-speaking staff account with enquiry and certificate permissions. Check the registry, queue, focus after closing the drawer, learner account and finance page. Missing credentials leave these checks pending under [#40](https://github.com/Ninou09/luminol-academy/issues/40). Never attach storage files or customer screenshots.
4. To measure animation, start the public build. Run `node scripts/profile-motion.mjs http://127.0.0.1:3000/en`. The output is a three-second frame sample per section and preference with a long-task count. For a dedicated Android test phone, forward Chrome locally with `adb forward tcp:9222 localabstract:chrome_devtools_remote` and run `node scripts/profile-motion.mjs https://luminol-academy-web.vercel.app/en --device`. Remove the forwarding with `adb forward --remove tcp:9222`. Record the model, browser, power mode and median of five runs separately from emulation. A false tree flag on a phone means the fallback was tested.
5. Record the merged commit, Actions run and deployment status together. Verify the three public locales and review the screenshots again after deployment.

## Rights and publication

Public visibility alone grants no general reuse licence. No new code licence is issued here. Obtain written authorization from the relevant rights holders before redistributing code, branding, portraits or academy photographs. Check consent for each proposed publication channel. Keep consent evidence private. Third-party assets retain their own terms and attribution requirements. Check [media sources](public-web-data-and-media.md) and [film provenance](cinematic-media.md) before replacing any image or clip. Screenshots inherit the restrictions of their contents.
