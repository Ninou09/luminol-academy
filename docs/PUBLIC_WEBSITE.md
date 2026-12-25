# Public website

**English** · [العربية](ar/PUBLIC_WEBSITE.md)

`apps/web` is the academy's public face. It presents the three schools, turns interest into consultation and programme enquiries, and builds trust through clear, calm and fully localized content. This guide covers what the site contains, how its main features behave, and the rules every change must respect.

## Routes

Every route exists in Arabic, French and English under `/ar`, `/fr` and `/en`.

| Route                            | Content                                                                         |
| -------------------------------- | ------------------------------------------------------------------------------- |
| `/`                              | Home: the three schools, featured programmes, upcoming events, team, newsletter |
| `/schools`                       | Schools hub with a short quiz that suggests the right school                    |
| `/schools/[school]`              | Psychology, Languages and Professional Development school pages                 |
| `/programmes`                    | Programme catalogue with search and URL-preserved filters                       |
| `/programmes/[slug]`             | Programme detail with enrolment status and a programme-specific enquiry         |
| `/consultations`                 | Psychological consultations and the consultation request form                   |
| `/approach`                      | The academy's therapeutic and teaching approach, including the ACT model        |
| `/events`                        | Upcoming workshops and past meetings in Algeria time                            |
| `/workshops/family-after-trauma` | Workshop participant pages with schedule, FAQ and calendar download             |
| `/journal`, `/journal/[slug]`    | Editorial articles. Draft articles are excluded from search indexing            |
| `/about`, `/contact`             | Academy story, team, address, opening hours and contact channels                |
| `/certificates/[verificationId]` | Public certificate verification that never reveals unknown records              |
| `/privacy`                       | Privacy policy                                                                  |
| `/psy-library`                   | Psychology reading library                                                      |
| `/about/founder`                 | Founder profile                                                                 |
| `/programmes/compare`            | Compare courses                                                                 |
| `/psy-library/visual-resources`  | Printable worksheets and maps                                                   |
| `/search`                        | Site search                                                                     |
| `/legal/[document]`              | Terms, refunds and cookies                                                      |
| `/newsletter/unsubscribe`        | Subscription management                                                         |

See the [API map](CODE_MAP.md) for all handlers including health, Sanity and Clerk webhooks. [View the journeys](showcase/README.md).

## Features

### Enquiries

Consultation, programme and contact forms share one enquiry pipeline (see [Architecture](ARCHITECTURE.md#enquiries-and-leads)). Visitors choose WhatsApp, phone or email. The form remembers entered contacts while the visitor switches channel, submits only the selected channel, keeps optional details collapsed, requires consent, and preserves input after a failure so the visitor can retry. The academy confirms each appointment by contacting the visitor; the site never promises a booked time.

### AI assistant

A floating assistant answers questions about schools, programmes, consultations, opening hours and contacts using published academy facts. With AI enabled, it also provides clearly distinguished general educational guidance. Its responsive floating panel uses the academy’s navy/gold visual language. It asks for consent before the first message, refuses to give diagnosis or treatment, and answers crisis messages with emergency and human contacts without calling the model. Configure it with `ANTHROPIC_API_KEY`; without the key, or if the provider or rate-limit storage fails, it uses published site facts and limited study guidance. See [Configuration](CONFIGURATION.md#public-website-appsweb) and the [runtime operator check](public-runtime-readiness.md). The chat visibly identifies local fallback answers and lets the visitor start a new conversation (clears displayed history and context for subsequent requests, not provider-held data). Screenshots alone cannot verify provider mode.

### Navigation and visual chapters

The shared header highlights the active page and presents a compact localized breadcrumb on interior pages. The [navigation component](../apps/web/components/site-location.tsx) handles EN/FR/AR labels and dynamic article/programme details; the homepage does not show redundant breadcrumbs.

Fifteen approved decorative background designs are assigned through [the public background stylesheet](../apps/web/app/page-backgrounds.css). On long pages, reflected tiles meet continuously; text uses localized, restrained edge shadows on bright artwork. Decorative backgrounds do not substitute for governed academy photography or carry semantic information. Restored photo entrances respect reduced motion. Review the [current showcase](showcase/README.md) at desktop and mobile widths.

### Search

Programme search maps everyday words in English, French, Arabic and Algerian Darja to the topics and school they usually mean. A visitor typing "my child does not listen" or "قلق" still finds relevant programmes when those exact words do not appear in a title.

### Events and calendars

Upcoming events appear on the home page, and past events move to `/events`. Each event offers an `.ics` download in Algeria time, so it opens in any calendar application.

### Accessibility and comfort

A full-width seminar photograph opens the homepage. Three school cards align at both edges. Four square archive pictures share the same top edge and collapse to two columns on phones. Visible ribbons drift at rest. The golden tree poster disappears on the first rendered WebGL frame. The display menu was removed in #626. System reduced motion, data saving and previously saved calm preferences still suppress the motion controller. Verify keyboard focus and both text directions with the [browser suite](DEVELOPMENT.md#run-the-release-checks).

### Learner portal link

The header and footer open the localized **My account** information page (`/account`). It displays public sign-in and registration links only after `LUMINOL_LEARNER_PORTAL_READY=1` is deliberately enabled on both web and portal, following verification of production Clerk and synchronization. Until then, it provides the academy contact path and blocks any invitation to enter test credentials. When enabled, the entry targets come from `NEXT_PUBLIC_PORTAL_URL`; the portal independently requires a production Clerk publishable key before displaying its forms.

## Localization rules

- Arabic is right-to-left. The root layout sets `lang` and `dir` on the document, and components use logical CSS properties (`inline-start`, `inline-end`) so layouts mirror correctly.
- Arabic text uses Noto Sans Arabic without Latin letter spacing. Latin text uses Manrope and Cormorant Garamond.
- Every visible string, image alternative text and metadata field exists in all three languages. Canonical URLs, `hreflang` alternates and an `x-default` fallback are published for every page.
- Check phone numbers, prices and dates inside Arabic sentences in the browser: they must keep their left-to-right digit order.

## Media rules

- Each page uses its own photographs. The same image is not repeated on another page.
- Every image is a WebP with explicit dimensions, alternative text in three languages, and a crop intent that keeps faces and subjects in frame.
- Media is never fabricated to represent real people, clients or events. Placeholder or unreviewed imagery is not published.
- Commissioned artwork and photo credits are recorded in [Cinematic public-site media](cinematic-media.md).

## Academy facts used on the site

| Fact          | Value                                                                                       |
| ------------- | ------------------------------------------------------------------------------------------- |
| Address       | Villa No. 2, Ezzayat Street, Blida, Algeria                                                 |
| Opening hours | Saturday to Thursday, 08:00–17:00. Closed on Friday                                         |
| WhatsApp      | +213 553 14 02 93 (WhatsApp Business, used by every button) · second line +213 556 91 45 17 |
| Reception     | +213 777 07 71 97                                                                           |
| Email         | luminolacademy09@gmail.com                                                                  |

Keep these values in `apps/web/lib/contact-channels.ts` and the localized copy in sync when they change. Client records from the CRM are never published on the website.

## Related documents

- [Public site review](PUBLIC_SITE_REVIEW.md): annotated screenshots of the main journeys
- [Design system](design-system.md) and [design rationale](DESIGN_RATIONALE.md)
- [Public enquiry readiness](public-enquiry-readiness.md)
- [Milestone 15 public localization validation](milestone-15-public-localization-validation.md)

The preview-only localized route `/account/demo` is a synthetic visual review of sign-in, sign-up and the learner workspace. It uses `learner@example.test` and illustrative code `246810` entirely in browser memory. No real account, mail, authentication cookie, API or CRM data is used. It is not available on production or a self-hosted production build. Actual learner access uses the email-code Clerk flow on the separate portal, after enabling the Clerk email OTP sign-in and sign-up methods, verification, live project keys, and signed synchronization. The user-facing screens no longer offer GitHub or other social buttons; no identity verification is bypassed. Test real production access with an owner-controlled mailbox after configuration, including same-origin, data isolation, expiration and invalid codes. Existing accounts requiring additional factors fail closed.
