# Maintainer handoff

Public experience baseline updated 25 December 2026 against [4dd7d4b8](PROJECT_STATUS.md). [Run locally](DEVELOPMENT.md) · [Find a route](CODE_MAP.md) · [Compare open work](REVIEW.md)

## Start a change

1. Fetch the latest main branch, check the working tree and compare any competing PRs against the same base. Preserve other contributors’ work.
2. Select the affected app and follow its linked source in the code map. For a hosted preview use a `preview-*` branch. Record the SHA.
3. Exercise the affected journey in Arabic, French and English. Record the viewport, fixture state and expected result. Keep personal data out of screenshots.
4. Run the [release checks](DEVELOPMENT.md#run-the-release-checks), open a PR and wait for required checks. After merge verify the affected deployment and public routes.

## Next decisions

- **Launch verification** — distinguish actual provider replies from the local guide, check runtime database/limiter from the intended environment, and verify a single synthetic enquiry through staff receipt. Do not test this with real clients or unapproved production mutations. Follow the [runtime check](public-runtime-readiness.md) and [next-development brief](next-development-prompt.ru.md).

- **Operations** — reconcile [#40](https://github.com/Ninou09/luminol-academy/issues/40) and the open milestone tickets against live evidence. Confirm authenticated checks separately.
- **Editorial** — compare the [seed file](../apps/studio/seed/psychology-courses.ndjson) with existing records before any import. Check slugs, translations, enrolment and image approval in a test dataset. Follow [CMS operations](cms.md). Never infer that a seed file must be imported into production.
- **CRM** — identify which system owns each record and who resolves duplicate contacts before transferring data. See the [two-repository review](REVIEW.md).
- **Design** — review the [current screenshots](showcase/README.md) before proposing a new treatment. Check compact screens and keyboard use first.

## Prior owner notes · November 2026

Reconfirm time-sensitive information before publication. These notes describe the earlier discussions.

## Waiting on the academy

| Item                                                                           | Status                                                                                              |
| ------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------- |
| Team photo and short biographies                                               | Owner will send later. Confirm permission before publishing.                                        |
| Testimonials with written consent                                              | Owner will send later                                                                               |
| The four draft journal articles                                                | Hidden from search. Waiting for publish, change or remove, per article. Signed "Kheddaoui Fettouma" |
| Legal name, registration number, privacy contact, refund rule                  | Not answered yet (owner guide, part F)                                                              |
| Paid service choices: hosting plan, own domain, assistant mode, online booking | Not answered yet (owner guide, part G)                                                              |

## Decisions already made by the owner

- Contact details, address (شارع الزيات، فيلا رقم 2، البليدة) and social links are correct.
- WhatsApp: every button opens the WhatsApp Business account +213 553 14 02 93. The second line +213 556 91 45 17 is listed on the Contact page and known to the assistant.
- Consultations: individual, couples and family, mostly led by the founder, Kheddaoui Fettouma, 31+ years of experience. No parent attendance or signature is required.
- Fees: consultations have a fixed fee, but **no amounts are published**. The site says fees are accessible and explained personally by WhatsApp or phone.
- Courses: all psychology and language courses are open. A group starts once full. 18 hours each, in Arabic with some Darija and a little French, in person or online, with a certificate of attendance.
- Languages school: level programmes and a speaking programme.
- Journal articles are signed by Kheddaoui Fettouma.
