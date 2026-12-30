# Code map

[Start developing](DEVELOPMENT.md) · [Architecture](ARCHITECTURE.md) · [Public route descriptions](PUBLIC_WEBSITE.md)

This index follows tracked App Router entry points at 40f0779. Brackets indicate parameters. Prefix public page paths with `/ar`, `/fr` or `/en`. Staff and learner entries require their normal authorization checks. Directory names are source locations, not access grants.

## Web · 22 page templates

| Path                             | Entry point                                                            |
| -------------------------------- | ---------------------------------------------------------------------- |
| `/about/founder`                 | [page.tsx](../apps/web/app/about/founder/page.tsx)                     |
| `/about`                         | [page.tsx](../apps/web/app/about/page.tsx)                             |
| `/approach`                      | [page.tsx](../apps/web/app/approach/page.tsx)                          |
| `/certificates/[verificationId]` | [page.tsx](../apps/web/app/certificates/%5BverificationId%5D/page.tsx) |
| `/consultations`                 | [page.tsx](../apps/web/app/consultations/page.tsx)                     |
| `/contact`                       | [page.tsx](../apps/web/app/contact/page.tsx)                           |
| `/events`                        | [page.tsx](../apps/web/app/events/page.tsx)                            |
| `/journal/[slug]`                | [page.tsx](../apps/web/app/journal/%5Bslug%5D/page.tsx)                |
| `/journal`                       | [page.tsx](../apps/web/app/journal/page.tsx)                           |
| `/legal/[document]`              | [page.tsx](../apps/web/app/legal/%5Bdocument%5D/page.tsx)              |
| `/newsletter/unsubscribe`        | [page.tsx](../apps/web/app/newsletter/unsubscribe/page.tsx)            |
| `/`                              | [page.tsx](../apps/web/app/page.tsx)                                   |
| `/privacy`                       | [page.tsx](../apps/web/app/privacy/page.tsx)                           |
| `/programmes/[slug]`             | [page.tsx](../apps/web/app/programmes/%5Bslug%5D/page.tsx)             |
| `/programmes/compare`            | [page.tsx](../apps/web/app/programmes/compare/page.tsx)                |
| `/programmes`                    | [page.tsx](../apps/web/app/programmes/page.tsx)                        |
| `/psy-library`                   | [page.tsx](../apps/web/app/psy-library/page.tsx)                       |
| `/psy-library/visual-resources`  | [page.tsx](../apps/web/app/psy-library/visual-resources/page.tsx)      |
| `/schools/[school]`              | [page.tsx](../apps/web/app/schools/%5Bschool%5D/page.tsx)              |
| `/schools`                       | [page.tsx](../apps/web/app/schools/page.tsx)                           |
| `/search`                        | [page.tsx](../apps/web/app/search/page.tsx)                            |
| `/workshops/family-after-trauma` | [page.tsx](../apps/web/app/workshops/family-after-trauma/page.tsx)     |

## Admin · 32 page templates

| Path                      | Entry point                                                           |
| ------------------------- | --------------------------------------------------------------------- |
| `/activity`               | [page.tsx](../apps/admin/app/activity/page.tsx)                       |
| `/ai-operator`            | [page.tsx](../apps/admin/app/ai-operator/page.tsx)                    |
| `/ai-provider`            | [page.tsx](../apps/admin/app/ai-provider/page.tsx)                    |
| `/analytics`              | [page.tsx](../apps/admin/app/analytics/page.tsx)                      |
| `/approvals`              | [page.tsx](../apps/admin/app/approvals/page.tsx)                      |
| `/campaign-links`         | [page.tsx](../apps/admin/app/campaign-links/page.tsx)                 |
| `/certificates`           | [page.tsx](../apps/admin/app/certificates/page.tsx)                   |
| `/clients`                | [page.tsx](../apps/admin/app/clients/page.tsx)                        |
| `/cohorts`                | [page.tsx](../apps/admin/app/cohorts/page.tsx)                        |
| `/cohorts/sessions`       | [page.tsx](../apps/admin/app/cohorts/sessions/page.tsx)               |
| `/consultations`          | [page.tsx](../apps/admin/app/consultations/page.tsx)                  |
| `/content-calendar`       | [page.tsx](../apps/admin/app/content-calendar/page.tsx)               |
| `/crm/contacts/[id]`      | [page.tsx](../apps/admin/app/crm/contacts/%5Bid%5D/page.tsx)          |
| `/crm/events/[offerId]`   | [page.tsx](../apps/admin/app/crm/events/%5BofferId%5D/page.tsx)       |
| `/crm/leads/[id]`         | [page.tsx](../apps/admin/app/crm/leads/%5Bid%5D/page.tsx)             |
| `/crm/leads/new`          | [page.tsx](../apps/admin/app/crm/leads/new/page.tsx)                  |
| `/crm`                    | [page.tsx](../apps/admin/app/crm/page.tsx)                            |
| `/crm/pipeline`           | [page.tsx](../apps/admin/app/crm/pipeline/page.tsx)                   |
| `/crm/search`             | [page.tsx](../apps/admin/app/crm/search/page.tsx)                     |
| `/crm/sections/[section]` | [page.tsx](../apps/admin/app/crm/sections/%5Bsection%5D/page.tsx)     |
| `/enquiries`              | [page.tsx](../apps/admin/app/enquiries/page.tsx)                      |
| `/finance`                | [page.tsx](../apps/admin/app/finance/page.tsx)                        |
| `/notifications`          | [page.tsx](../apps/admin/app/notifications/page.tsx)                  |
| `/office-payments`        | [page.tsx](../apps/admin/app/office-payments/page.tsx)                |
| `/organizations`          | [page.tsx](../apps/admin/app/organizations/page.tsx)                  |
| `/`                       | [page.tsx](../apps/admin/app/page.tsx)                                |
| `/search`                 | [page.tsx](../apps/admin/app/search/page.tsx)                         |
| `/sign-in/[[...sign-in]]` | [page.tsx](../apps/admin/app/sign-in/%5B%5B...sign-in%5D%5D/page.tsx) |
| `/social-publishing`      | [page.tsx](../apps/admin/app/social-publishing/page.tsx)              |
| `/tasks`                  | [page.tsx](../apps/admin/app/tasks/page.tsx)                          |
| `/team`                   | [page.tsx](../apps/admin/app/team/page.tsx)                           |
| `/today`                  | [page.tsx](../apps/admin/app/today/page.tsx)                          |

## Portal · 26 page templates

| Path                                              | Entry point                                                                                    |
| ------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `/account`                                        | [page.tsx](../apps/portal/app/account/page.tsx)                                                |
| `/catalogue`                                      | [page.tsx](../apps/portal/app/catalogue/page.tsx)                                              |
| `/requests`                                       | [page.tsx](../apps/portal/app/requests/page.tsx)                                               |
| `/certificates/[certificateId]`                   | [page.tsx](../apps/portal/app/certificates/%5BcertificateId%5D/page.tsx)                       |
| `/courses`                                        | [page.tsx](../apps/portal/app/courses/page.tsx)                                                |
| `/courses/[slug]/lessons/[lessonSlug]`            | [page.tsx](../apps/portal/app/courses/%5Bslug%5D/lessons/%5BlessonSlug%5D/page.tsx)            |
| `/courses/[slug]`                                 | [page.tsx](../apps/portal/app/courses/%5Bslug%5D/page.tsx)                                     |
| `/finance`                                        | [page.tsx](../apps/portal/app/finance/page.tsx)                                                |
| `/instructor/cohorts/[cohort]/analytics`          | [page.tsx](../apps/portal/app/instructor/cohorts/%5Bcohort%5D/analytics/page.tsx)              |
| `/instructor/cohorts/[cohort]`                    | [page.tsx](../apps/portal/app/instructor/cohorts/%5Bcohort%5D/page.tsx)                        |
| `/instructor/cohorts/[cohort]/sessions/[session]` | [page.tsx](../apps/portal/app/instructor/cohorts/%5Bcohort%5D/sessions/%5Bsession%5D/page.tsx) |
| `/instructor`                                     | [page.tsx](../apps/portal/app/instructor/page.tsx)                                             |
| `/languages`                                      | [page.tsx](../apps/portal/app/languages/page.tsx)                                              |
| `/languages/placement/[attemptId]`                | [page.tsx](../apps/portal/app/languages/placement/%5BattemptId%5D/page.tsx)                    |
| `/languages/results/[attemptId]`                  | [page.tsx](../apps/portal/app/languages/results/%5BattemptId%5D/page.tsx)                      |
| `/notifications`                                  | [page.tsx](../apps/portal/app/notifications/page.tsx)                                          |
| `/organization/analytics`                         | [page.tsx](../apps/portal/app/organization/analytics/page.tsx)                                 |
| `/organization`                                   | [page.tsx](../apps/portal/app/organization/page.tsx)                                           |
| `/`                                               | [page.tsx](../apps/portal/app/page.tsx)                                                        |
| `/progress`                                       | [page.tsx](../apps/portal/app/progress/page.tsx)                                               |
| `/projects`                                       | [page.tsx](../apps/portal/app/projects/page.tsx)                                               |
| `/reviews/[submission]`                           | [page.tsx](../apps/portal/app/reviews/%5Bsubmission%5D/page.tsx)                               |
| `/reviews`                                        | [page.tsx](../apps/portal/app/reviews/page.tsx)                                                |
| `/schedule`                                       | [page.tsx](../apps/portal/app/schedule/page.tsx)                                               |
| `/search`                                         | [page.tsx](../apps/portal/app/search/page.tsx)                                                 |
| `/sign-in/[[...sign-in]]`                         | [page.tsx](../apps/portal/app/sign-in/%5B%5B...sign-in%5D%5D/page.tsx)                         |
| `/sign-up/[[...sign-up]]`                         | [page.tsx](../apps/portal/app/sign-up/%5B%5B...sign-up%5D%5D/page.tsx)                         |
| `/support`                                        | [page.tsx](../apps/portal/app/support/page.tsx)                                                |

## Request handlers

| App    | Path                                                                                                             | Methods |
| ------ | ---------------------------------------------------------------------------------------------------------------- | ------- |
| admin  | [`/api/internal/social-publishing/dispatch`](../apps/admin/app/api/internal/social-publishing/dispatch/route.ts) | GET     |
| admin  | [`/api/webhooks/clerk`](../apps/admin/app/api/webhooks/clerk/route.ts)                                           | POST    |
| portal | [`/schedule/[sessionId]/join`](../apps/portal/app/schedule/%5BsessionId%5D/join/route.ts)                        | POST    |
| web    | [`/api/assistant`](../apps/web/app/api/assistant/route.ts)                                                       | POST    |
| web    | [`/api/enquiries`](../apps/web/app/api/enquiries/route.ts)                                                       | POST    |
| web    | [`/api/events/[id]/calendar`](../apps/web/app/api/events/%5Bid%5D/calendar/route.ts)                             | GET     |
| web    | [`/api/health`](../apps/web/app/api/health/route.ts)                                                             | GET     |
| web    | [`/api/newsletter`](../apps/web/app/api/newsletter/route.ts)                                                     | POST    |
| web    | [`/api/social-preview`](../apps/web/app/api/social-preview/route.tsx)                                            | GET     |
| web    | [`/api/webhooks/clerk`](../apps/web/app/api/webhooks/clerk/route.ts)                                             | POST    |
| web    | [`/api/webhooks/sanity`](../apps/web/app/api/webhooks/sanity/route.ts)                                           | POST    |
| web    | [`/workshops/family-after-trauma/calendar`](../apps/web/app/workshops/family-after-trauma/calendar/route.ts)     | GET     |

## Studio and shared packages

Editorial changes start in [Studio configuration](../apps/studio/sanity.config.ts) and [schema types](../apps/studio/schemaTypes). The application boundaries below come from direct workspace dependencies in each manifest. Transitive consumers may also rebuild.

| Package                                                            | Direct application consumers |
| ------------------------------------------------------------------ | ---------------------------- |
| [`@luminol/analytics`](../packages/analytics/package.json)         | portal                       |
| [`@luminol/auth`](../packages/auth/package.json)                   | admin, portal, web           |
| [`@luminol/certificates`](../packages/certificates/package.json)   | admin                        |
| [`@luminol/config`](../packages/config/package.json)               | admin, portal, studio, web   |
| [`@luminol/database`](../packages/database/package.json)           | admin, portal, web           |
| [`@luminol/emails`](../packages/emails/package.json)               | No direct app dependency     |
| [`@luminol/finance`](../packages/finance/package.json)             | admin, portal                |
| [`@luminol/language`](../packages/language/package.json)           | portal                       |
| [`@luminol/localization`](../packages/localization/package.json)   | admin, portal, web           |
| [`@luminol/notifications`](../packages/notifications/package.json) | web                          |
| [`@luminol/professional`](../packages/professional/package.json)   | admin, portal                |
| [`@luminol/types`](../packages/types/package.json)                 | admin                        |
| [`@luminol/ui`](../packages/ui/package.json)                       | admin, portal, web           |
| [`@luminol/utils`](../packages/utils/package.json)                 | No direct app dependency     |
| [`@luminol/validation`](../packages/validation/package.json)       | admin, portal, web           |
| [`@luminol/worker`](../packages/worker/package.json)               | No direct app dependency     |
