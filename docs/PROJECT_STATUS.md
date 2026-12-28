# Luminol Academy Project Status

## Development preview evidence · 28 December 2026

The public site, Student Portal and standalone CRM have separate green development checks. These are pinned preview results, not confirmation of a new deployment, authenticated acceptance, real client operations or commercial readiness.

| Preview                                                                               | Tested commit                              | CI evidence                                                                            | Result                                                                                                                                                                                                                              |
| ------------------------------------------------------------------------------------- | ------------------------------------------ | -------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Public site PR #672](https://github.com/Ninou09/luminol-academy/pull/672)            | `86400a990ef4d764d7376c3cb8a554362ff25037` | [52390106612](https://github.com/Ninou09/luminol-academy/actions/runs/52390106612)     | 1,526 Vitest and 410 public browser tests passed; 2 browser tests skipped.                                                                                                                                                          |
| [Student Portal draft PR #669](https://github.com/Ninou09/luminol-academy/pull/669)   | `a7f6470dacd431a886f32d10e2e73e54871823b5` | [52390009643](https://github.com/Ninou09/luminol-academy/actions/runs/52390009643)     | 1,798 Vitest (1 conditional test skipped in the normal job), 41 Node and 392 public browser tests passed (2 browser tests skipped); a separate paired synthetic test actually executed and passed with the pinned CRM commit below. |
| [Standalone CRM draft PR #16](https://github.com/Ninou09/luminol-academy-crm/pull/16) | `2dae9488483aa0f956d04af801484a02eb287186` | [52381900854](https://github.com/Ninou09/luminol-academy-crm/actions/runs/52381900854) | 164 isolated tests passed, with typecheck, build and dependency audit.                                                                                                                                                              |

The Academy quality jobs also passed frozen installation, secret and action-pin checks, ephemeral PostgreSQL migration replay and worker/queue checks, documentation checks, lint, formatting, strict typecheck, builds and production dependency audit. The configured authenticated preview smoke test step was skipped in both jobs. The paired job used a pinned CRM fixture and synthetic records, not working accounts or live services.

Eight new public browser screenshots passed at the exact public-site revision: [CI artifact](https://github.com/Ninou09/luminol-academy/actions/runs/52390106612/artifacts/18091025981). Captured at 1440 × 900 or 390 × 844 in English, French and Arabic, from an isolated public fixture without authenticated learner data. The Portal policy-navigation test is also green; existing policy links are not legal approval of draft terms. Earlier production snapshots below are historical.

### Application boundaries and data flow

- Visitors discover programmes and resources on `apps/web` (EN/FR/AR) and submit a validated enquiry. Public content uses Sanity and reviewed fallbacks. Request intake uses an idempotent queue/outbox with a separately controlled staff delivery path.
- Learners use `apps/portal`, with server-side identity and role checks, PostgreSQL/Prisma-backed scoped data, and access/attendance/notification contracts. Existing `apps/admin` remains a separate monorepo application; the standalone CRM is an independent operational application.
- Standalone CRM holds staff operational records in its own store. The tested cross-repo path replays synthetic CRM access commands into an isolated PostgreSQL inbox, preserving exact references and repeat/deny/revoke handling. Production identity, approval and payment settlement, transport/acknowledgment and data-sharing are not established by this fixture.
- External identity, AI, messaging, meeting and storage providers require separately approved configuration and operational acceptance; code presence is not provider availability.

### Release decisions still required

1. Approve an isolated staging environment and dedicated test identities for learner A/B, owner, staff and instructor; verify authorized signup/sign-in/reset/deletion, account recovery, scoped reads and writes, session revocation and rejection on mismatched identity.
2. Approve exact learner/course/cohort/enrollment references, payment evidence and owner authorization (including free, legacy and revoke rules). Prove an authorized enquiry-to-staff and registration-to-access journey, duplicates, failure and retry. Do not equate CRM status with payment or attendance evidence.
3. Approve privacy, retention and notice, payment/refund and Coins rules, legal/publication decisions, domain and production provider configuration. Validate Zoom instance/attendance and participant-only links, and approved private storage with expiring access; no genuine consultation or client data in fixtures.
4. Appoint backup and operations owners, verify restore against an isolated database, confirm migration compatibility and rollback, notification delivery to controlled test recipients, worker schedule and operational monitoring.
5. Reconcile current main and both Academy branches using exact merged SHA/CI and verify the paired CRM pin; resolve failures and inspect screenshots (if produced). Obtain separate owner approval before any merge, production migration, deployment or provider activation.

## Student portal and standalone CRM · 27 December 2026

The student-portal and standalone CRM changes remain under review in [portal PR #669](https://github.com/Ninou09/luminol-academy/pull/669) and [CRM PR #16](https://github.com/Ninou09/luminol-academy-crm/pull/16). See the [current release evidence and acceptance steps (RU)](student-portal-v2.ru.md) for what has passed CI and what still requires an isolated operational test. Production public photographs were separately approved and delivered; see [approved school photos](DECEMBER_APPROVED_SCHOOL_PHOTOS.md).

## Public experience · 25 December 2026

[PR #645](https://github.com/Ninou09/luminol-academy/pull/645) merged at [4dd7d4b8](https://github.com/Ninou09/luminol-academy/commit/4dd7d4b82c565bf16ee2688fef14a417b98b20d7). GitHub Actions quality run [51690733318](https://github.com/Ninou09/luminol-academy/actions/runs/51690733318) succeeded and the production web alias resolved to the new READY Vercel release. The update adds seven individually themed page backgrounds (15 themes total), improved text contrast, translated page location navigation and restored photographic motion. [Latest visual showcase](showcase/README.md).

The refreshed assistant interface and documentation accompany this visual delivery. The interface itself does not establish that the real AI-provider account, database-backed limiter, CRM delivery or protected sessions are verified. Test and record those independently using [public runtime readiness](public-runtime-readiness.md) and [public enquiry readiness](public-enquiry-readiness.md).

Priorities before a commercial launch: confirm the runtime database and provider mode, complete a synthetic request-to-staff handoff without using real client data, verify roles using authorized test accounts, and obtain owner-approved final domain/legal and notification-provider settings. See [the next-development brief](next-development-prompt.ru.md).

## Blida album · 14 December 2026

Built on [ac92907](https://github.com/Ninou09/luminol-academy/commit/ac92907e169029e28c09ba48005e31b3f2db8134). See the [editor guide](BLIDA.md) and [owner brief](OWNER_BRIEF.md). No live contact cutover or new licence is implied by this release.

## Release snapshot · 13 December 2026

The [journey update](JOURNEYS.md) builds on [#627](https://github.com/Ninou09/luminol-academy/pull/627). It adds compact discovery, visual baselines, documentation checks and an admin pipeline drawer. Physical phone results, restricted preview evidence and the data cutover remain separate release decisions.

The prior application baseline was [40f0779](https://github.com/Ninou09/luminol-academy/commit/40f07796dda37fbf72353265d831327a5355bcb2). [#623](https://github.com/Ninou09/luminol-academy/pull/623) added retry protection to public submissions. [#624](https://github.com/Ninou09/luminol-academy/pull/624) added delivery monitoring. [#625](https://github.com/Ninou09/luminol-academy/pull/625) introduced the public visual system. [#626](https://github.com/Ninou09/luminol-academy/pull/626) shipped the panoramic banner, staged gallery, continuous linework and single tree rendering. The earlier arch and settings menu are retired.

[Current screenshots](showcase/README.md) · [Repository review](REVIEW.md) · [Open issues](https://github.com/Ninou09/luminol-academy/issues) · [Release verification](POST_LAUNCH_OPERATIONS.md)

The admin tree contains the CRM and operations routes for milestones 21–23. Issues #562, #568 and #572 remained open at review. Check operational evidence independently of code presence.

## Historical implementation record

The following milestone notes retain their original release context. For current deployment decisions use the snapshot above and the linked issue tracker.

Luminol Academy is a production-oriented multilingual platform with a public website, learner portal, administration application, Sanity Studio, PostgreSQL persistence, Clerk authentication, database-backed RBAC, language learning, professional development, finance foundations, notifications, certificates, deterministic search and discovery, governed Arabic/French/English localization, first-class organization/team learning, privacy-safe learning analytics, instructor/cohort delivery, cohort sessions and attendance, and a governed professional-project submission/review workflow.

The canonical branch is `main`.

Milestone 20 repository implementation reference:

`3b65c6160de6fd35cb350d39ac13c22b25deef55`

Stable production application aliases:

- Public website: `https://luminol-academy-web.vercel.app`
- Learner portal: `https://luminol-academy-portal.vercel.app`
- Administration: `https://luminol-academy-admin.vercel.app`

Milestones 1 through 18 are complete with recorded production evidence. Milestone 19 is repository-complete but remains open for its explicitly required exact-merged-head protected deployment evidence. Milestone 20 is repository-complete and its governing issue is closed; protected authenticated browser journeys remain a separate operational evidence requirement under #40 rather than a reason to weaken application authorization.

Milestone 20 implementation issue #270 is closed as completed after Slices A–F merged through PRs #271–#276. The final Slice F exact-head quality run passed frozen install, security/dependency checks, Prisma generation and migration-chain validation, lint, strict repository formatting, type checking, tests, fixture reconciliation, production builds, Playwright installation, and public smoke tests. The protected authenticated preview journey remained skipped because the required protected test state/configuration is not available, so this status does not claim that protected production browser verification is complete.

## Delivered milestones

### Milestones 1–16

The previously delivered foundation remains intact:

- production monorepo, shared packages, Prisma/PostgreSQL and CI
- Clerk synchronization, database-backed roles/permissions and protected server routes
- accessible design system and RTL/reduced-motion foundations
- governed public website and Sanity CMS
- learner portal, guided course workspace and account experience
- administration operations
- CEFR language platform and placement workflows
- professional-development domain/workflows
- finance and payment lifecycle foundations
- notifications and verifiable certificate lifecycle
- production hardening, launch, search/discovery and AR/FR/EN localization
- organizations, teams, seats, organization-manager scope and audited organization operations

Milestone 16 production database migration/backfill/integrity verification completed successfully on 2026-08-15. Issue #214 is closed as completed.

### Milestone 17 — Privacy-safe Learning Analytics and Outcomes

Status: Complete through PRs #247–#252; governing issue #246 is closed as completed after production deployment verification.

Delivered:

- typed analytics privacy/visibility contracts
- learner-self aggregate learning outcomes
- protected learner outcomes presentation
- academy programme aggregates behind `academy:manage`
- minimum group size of five with fail-closed suppression
- organization-manager aggregates scoped to existing organization membership
- Arabic/French/English presentation and analytics documentation

Production evidence now covers both protected application sides: the READY administration production build at `e548b8a4850a752a62a71ccef3fca74d5bc794a5` is a descendant of the final Milestone 17 merge and explicitly contains `/analytics`, while the READY portal production build at `3b65c6160de6fd35cb350d39ac13c22b25deef55` contains the learner/organization analytics surfaces. Signed-out verification fails closed and fresh runtime-error checks are clear. Full authenticated smoke-account journeys remain separately tracked under #40. No learner ranking, sensitive-trait inference, or parallel raw analytics event store was introduced.

### Milestone 18 — Instructor Cohorts, Ownership, and Delivery Operations

Status: Complete through PRs #254–#259; governing issue #253 is closed as completed after production deployment verification.

Delivered:

- explicit cohort/instructor authorization contracts
- persisted cohorts, instructor assignments and cohort memberships
- exact-assignment instructor workspace and minimal teaching view
- audited academy cohort delivery and assignment/reassignment operations
- privacy-suppressed instructor/cohort analytics

The READY portal production build at `3b65c6160de6fd35cb350d39ac13c22b25deef55` is a descendant of the final Milestone 18 merge and its production build output includes `/instructor`, `/instructor/cohorts/[cohort]`, and `/instructor/cohorts/[cohort]/analytics`. Signed-out verification fails closed and the production runtime-error check is clear. Instructor access is derived only from persisted server-verified assignment or an explicit academy authority; it is never inferred from request input or activity history.

### Milestone 19 — Cohort Sessions, Attendance, and Learner Schedule

Repository status: Complete through PRs #264–#269.

Delivered:

- first-party session lifecycle and attendance states
- session/attendance persistence with cohort and enrolment invariants
- academy create/reschedule/cancel operations with audit history
- exact-assignment instructor attendance workspace
- learner self-only session schedule and attendance state
- privacy-bounded attendance aggregates

Production-live follow-up remains tracked under #263 because that issue explicitly requires protected portal/admin deployment verification on the exact merged head. No external calendar/video integration was invented.

### Milestone 20 — Professional Project Submissions and Review Workflow

Repository status: Complete through PRs #271–#276. Governing issue #270 is closed as completed.

Delivered:

- persistent professional project and submission lifecycle
- learner draft/submit/status/revision/resubmission workspace
- persisted explicit reviewer assignment with exact reviewer scope
- human review decisions and append-only structured review history
- learner-visible structured feedback
- privacy-safe, idempotent in-app transition notifications using the existing notification infrastructure
- privacy-suppressed academy professional-project workflow aggregates

The implementation keeps learner-authored project content, reviewer feedback and professional scores out of aggregate analytics. It does not add AI grading, learner ranking, automatic reviewer assignment, or automatic certification decisions.

## Public experience and no-cost polish

The original no-cost public hardening audit tracked by #235 is closed as completed. Subsequent focused launch-readiness work has continued through small protected PRs without redesigning the site or weakening privacy and authorization boundaries.

Current public hardening includes premium localized layouts, governed programme/founder media, skip navigation and focus states, reduced-motion behavior, mobile navigation, metadata/canonical/`hreflang` improvements, robots/sitemap hardening, verified organization/founder structured data, safer enquiry transport, phone/WhatsApp-first enquiry handling, campaign attribution safeguards, public regression coverage, bounded social-preview caching, production dependency-audit safeguards, a provider-independent privacy-safe conversion event vocabulary, and 320px regression coverage for critical Arabic consultation and programme enquiry paths.

Public production discoverability issue #241 was resolved and revalidated on 2026-08-28. The public web project no longer requires Vercel login; anonymous `/en`, `/ar`, `/fr`, `/robots.txt`, and `/sitemap.xml` checks succeeded without protection-generated `noindex`. Preview aliases remain non-indexable and learner/admin protection remains enabled.

The canonical roadmap/status documents distinguish repository completion, deployment evidence, and still-blocked authenticated/browser requirements rather than treating them as the same gate.

## Active external or operational dependencies

- **Protected browser verification — #40:** a restricted administration smoke account and authenticated Playwright storage-state/base-URL configuration are still required before protected administration and learner journeys can be verified in CI/production.
- **Outbound learner email — #40:** a verified Luminol sender domain and a controlled monitored delivery/retry/dead-letter check are still required before real learner email is enabled.
- **Backup operations — #40:** a backup operator is still required before broader promotion or planned primary-operator absence.
- **Reviewed public legal notices — #150:** privacy, terms and cookie copy must come from reviewed approved legal/operator information rather than technical inference.
- **TypeScript 7 — #115:** migration remains deliberately deferred until the repository's lint/tooling ecosystem officially supports the chosen architecture.

Resolved public-discoverability work under #241 must remain resolved without weakening Clerk or private-route protection.

## Repository governance baseline

`Protect main` requires changes to reach `main` through a pull request and requires the GitHub Actions `quality` check before merge. Force pushes and deletion are blocked and review conversations must be resolved. Do not weaken or rename the quality gate, introduce broad bypass permissions, or fabricate an unavailable second reviewer merely to clear a merge.

The required repository quality path remains:

- frozen dependency installation
- secret/dependency security checks and production dependency audit
- Prisma generation plus migration-chain validation when applicable
- lint and repository formatting
- strict type checking across workspaces
- unit/integration tests
- production builds
- public Playwright smoke tests
- authenticated smoke tests when protected test credentials/configuration are available
- exact-head GitHub CI before merge

Vercel deployments and post-deploy production observations are supplementary evidence gates. A merged repository change is not automatically production-live.

## Milestone 21 — Academy Operations (in review)

Governing issue #562 commits an internal operating system inside the administration app: governed staff roles and Team page, clients and consultation scheduling, an immutable DZD office payments ledger, staff tasks with owner approval requests, and a role-aware Today view. Implementation is in review through stacked pull requests (#563 staff access, #565 clients and consultations, then office payments, tasks and Today). The security dependency update #564 must merge first so the production audit gate passes.

Nothing in Milestone 21 is production-live until its migrations are applied by the production migration workflow and protected admin journeys are verified. See `docs/MILESTONE_21_OPERATIONS.md` for roles, workflows and boundaries.

## Milestone 22 — CRM workspace (production-live)

Governing issue #568; PRs #569 and #570 merged and the `m22_crm_activities` migration applied in production on 2026-11-13.

## Milestone 23 — CRM section workspaces

Governing issue #572. Slice A (#573) merged; migration `20261114090000_m23_offers_deals` applied in production on 2026-11-13 and admin, web and portal deployments succeeded. Slice B (daily operations dashboard, sidebar, approvals, activity log, event rosters, section insights) is in review and needs no migration. Authenticated admin journeys have not been browser-verified. See `docs/MILESTONE_23_OPERATIONS.md`.

## Next product milestone

No Milestone 24 is committed. The next numbered milestone should not be invented from momentum alone.

## Launch gate verification · 25 December 2026

The public production and preview liveness endpoints returned 200. In an isolated PostgreSQL 17.12 database, all 62 migrations applied and 70 targeted infrastructure tests passed. A separate synthetic programme/consultation intake exercise confirmed the browser → API → PostgreSQL → staff notification path without external messages or automatic booking; 46 targeted intake tests and eight form browser checks passed. These are local results, not proof of production database write access, AI entitlement, or restricted user sessions.

The intake now validates local/international phone syntax without guessing a country code and accepts Arabic-Indic digit input. The public Arabic-only historical workshop redirects non-Arabic aliases to its canonical Arabic URL. See [enquiry verification](enquiry-launch-verification.md) and [search readiness and domain migration](seo-launch-review.ru.md). Production AI provider mode, web database privileges, authenticated role synchronization and external delivery remain separate verification gates.
