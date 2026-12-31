# Student portal: payment confirmation and participant access contract

Status: non-production incremental design, based on the verified phase-one
portal plus the disabled-by-default Zoom compatibility increment documented
below. No payment collection, provider credentials, payment webhook, Zoom
meeting creation, production migration or deployment is included.

## What exists today

- The portal trusts the server-side authenticated user and the canonical
  `Enrollment` lifecycle. The shared learner gate excludes pending, cancelled,
  expired and unpublished access. Completed enrollments retain eligible read
  access.
- `Invoice` and `PaymentIntent` have customer and invoice references, but
  `InvoiceLineItem` has only a description and monetary fields. There is no
  enrollment/course reference. `OfficePayment` records a purpose, optional
  client/appointment and receipt, but there is no linked course/enrollment or
  verified portal User link. The CRM deal/offer workflow is independent.
- The finance service updates invoices, payments and refunds, not enrollments.
  A payment provider adapter interface exists, but this alone is not a
  configured provider or a verified payment webhook. The finance administration
  screen is a summary; no checkout flow is implied.
- `CohortSession` stores schedule and status, not meeting identity or a
  participant join URL directly. The new separate, optional participant-link
  table and protected join operation are described below; the flag defaults
  off.

## Safe staff compatibility workflow

The existing administration actions remain behind the persisted
`academy:manage` permission. A newly created enrollment is PENDING by default.
Activating a PENDING record requires the staff member's explicit attestation
that payment was verified or an approved free/sponsored place was documented.
Confirmation can be performed at creation or for an existing pending
learner/course pair. The server verifies the learner still exists, the course is
published, the pending access has not expired, and the status transition is
still current. Creation and activation, when both requested, occur in one
transaction and produce separate lifecycle events.

This is a manual compatibility control, not a financial integration or the final
staff workflow. The existing status event records who performed the transition
and when; the checked attestation does not prove or persist a particular
receipt, invoice, amount or approval record. The standalone CRM is the intended
staff interface and must eventually provide the verified evidence/decision to
the portal through the backend integration below. Existing valid ACTIVE and
COMPLETED enrollments are not rewritten or revoked. Existing cancellation,
completion and legacy reopening remain intact.

## Standalone CRM to portal entitlement

Implement the following only after the actual CRM identity and finance
contracts, source of payment truth, access policy and staging environment have
been approved.

1. Establish an explicit, verified mapping from an immutable CRM contact or
   student ID to the portal authentication subject/local User ID. Make the
   mapping unique where appropriate, auditable and operator-approved. Email,
   phone, display name and similar-looking identifiers never establish ownership
   by themselves.
2. Keep Enrollment as the canonical learner access lifecycle. Use an audited
   entitlement confirmation/evidence record with exact enrollment, user and
   course identifiers, a bounded source type and an immutable evidence ID:
   verified invoice line allocation, verified office receipt allocation,
   approved complimentary or sponsored place, or explicitly reviewed legacy
   grant. Capture approved amount/currency and terms for a paid allocation,
   confirming actor/source, timestamp, idempotency identity and status.
   Never use invoice descriptions, guessed prices, CRM deal stage, signup or a
   generic `PAID` label alone. The payer is not necessarily the learner;
   sponsorship and permitted third-party payments need explicit allocation.
3. The standalone CRM backend, not a browser or learner, supplies the confirmed
   evidence through a service-to-service endpoint limited to this operation.
   Authenticate its service identity, validate every identifier/permission and
   verify the financial source. The portal—not the client request—chooses
   whether evidence qualifies. Free/sponsored access requires an authorized
   staff approval, not a student checkbox.
4. Freeze the purchase allocation when the order is approved. Verify actual
   successful payment transactions, net settled amount, currency and
   allocation; require a matching non-void recorded office receipt where
   applicable. Process evidence, entitlement status and audit atomically under
   suitable transactional locking or serializable isolation. An idempotency key
   must be bound to the exact source, target and normalized payload: replay
   returns the same result; mismatched reuse fails closed.
5. Where a payment provider is introduced, independently verify provider
   webhook signatures, event identity, reference, amount and currency before
   processing. Do not copy existing finance helpers into entitlement code
   blindly: `transitionInvoice` can set invoice status, `recordPayment`
   looks up retries by key and currently sums only SUCCEEDED intents, and the
   broad `isPaymentSettled` helper includes refunded states. Neither invoice
   status nor those helpers alone establishes an entitlement. Concurrent
   payments/retries, refunds, partial refunds, chargebacks and office receipt
   voids need verified allocation-aware accounting and a documented access
   policy. Preserve unaffected enrollments and independent complimentary grants.
6. Keep existing ACTIVE/COMPLETED records unless separately reviewed. Do not
   fabricate payment confirmation for legacy rows or revoke them in bulk.
   Backfill only with exact evidence or an authorized legacy grant, retain
   migration provenance, and test that dual-write/replay does not alter access
   unexpectedly.

## Participant-only live-session access

Use a distinct server-owned meeting configuration associated one-to-one with
the exact `CohortSession` (not a public catalogue field). Store only the
necessary opaque provider meeting reference and protected participant-join
material; prefer provider-issued participant-specific, short-lived
authorization where supported. Host/start links, host keys, privileged
organizer signatures and provider credentials must never be fields returned
to learner pages, sent to client state, included in public calendars, or put
in learner-visible logs/audit events.

Meeting configuration is created or updated only by the approved staff or
trusted CRM/backend operation, validated against the academy's approved Zoom
account and participant-link contract. Reject arbitrary URL schemes,
credentials in URLs, unapproved destinations, host/start URLs and
unexpected redirects. Do not infer a participant link from a host link.
Record changes and rotation without logging sensitive raw URLs.

The learner-facing join operation should accept only a session ID and use the
same verified Clerk-to-database user as course access. It must recheck the
following at the server immediately before any redirect:

- caller owns an eligible, unexpired ACTIVE enrollment for the exact published
  course, with verified evidence once the entitlement integration is enabled;
- active cohort membership links that exact enrollment and session's cohort;
- cohort is active for a live event and the session is scheduled, not cancelled
  or completed;
- approved meeting configuration exists, is enabled and belongs to the exact
  session;
- current server time is within the configured participant join window (for
  example, opens 15 minutes before start and closes at the end; choose and
  document the actual academy policy);
- participant destination is provider-approved and current.

The join control belongs to a protected same-origin POST/server action or
equivalent CSRF-protected endpoint, with no private URL in the schedule list.
Return a minimal denial/not-found response, avoiding membership enumeration,
and disable shared caching (`Cache-Control: private, no-store`). Redirect
only to the authorized participant destination. The learner will necessarily
see the participant link when joining: a reusable shared URL may be copied, so
the production meeting configuration must independently enforce attendance
policy (prefer per-participant authorization). The portal's access check does
not enforce provider-side restrictions after a reusable link is disclosed.

Do not reuse the existing historical schedule projection for authorization.
The calendar now retains current scheduled sessions until their end time and
queries the next 100 independently of the 100 latest historical sessions.
History intentionally includes the learner's earlier membership, even when it is inactive.
Schedule visibility alone still does not authorize participant access. Completed
enrollment read access is separate from permission to attend a new live
session; explicitly decide any business exception before implementation.

## Rollout and test gates

Use synthetic users, courses, payments and participant links in an isolated
staging environment (no real money, client records or invitations). Verify:

- registered but unconfirmed, paid/confirmed, approved free/sponsored,
  legacy completed, expired/cancelled, refunded and another learner;
- invalid or mismatched course/learner/CRM/evidence, duplicate key with
  different payload, partial payment, currency mismatch, refund and receipt
  void, concurrent retries and transaction rollback;
- inactive or wrong cohort, missing/disabled/cancelled meeting, host-link
  rejection, wrong participant destination, and start-window/close-window
  boundaries including a currently-running session;
- unauthenticated direct route access, cross-learner ID guessing, no URL or
  privileged meeting data in schedule HTML/network/calendar/history/logs;
- no disruption to legitimate pre-existing enrollments and rollback of any
  schema extension before production approval.

An implementation that lacks the verified payment/CRM link or approved Zoom
participant configuration must fail closed for newly proposed automated grants or
joins. It must continue to show existing valid course access and historical
records through their existing access policy. A preview is not evidence that
payments or meetings work in production.

## Preview implementation: manual Zoom participant links

The compatibility cohort session screen now supports setting, replacing and
removing a participant-only Zoom URI. The new `CohortSessionZoomLink` table is
one-to-one with the exact session. It starts empty and has a foreign key,
unique session ownership and a participant URL format constraint. The
protected database stores the participant URI (potentially with a passcode);
do not copy it into any logs, support tickets or public surfaces. This
increment does not create Zoom meetings, use a Zoom API, handle staff
credentials or confirm payments.

The server flag `LUMINOL_ZOOM_PARTICIPANT_LINKS_ENABLED` is disabled unless
exactly `1`. No new-table access or join/assignment action is attempted while
disabled. Keep it off in both portal and admin until the additive migration
`20261226210000_cohort_session_zoom_participant_link` is applied and verified
in an isolated staging database, the academy has approved its participant
access policy and the application security checks have passed. Only then
enable both server-side flags in staging. Reverting the flags to `0`
immediately disables access after the appropriate deployment; no destructive
migration is required.

For compatibility, the platform academy administrator can enter a direct
HTTPS `zoom.us/j/{meeting-id}` or Zoom subdomain equivalent, with an optional
`pwd` parameter only. The link field is blank on every render, including
replacement; the page exposes assignment status only. Host/start links,
additional tokens, non-Zoom destinations, non-HTTPS and unsupported URL paths
are rejected rather than translated. Audit events record the actor, cohort and
session identifiers, never the URL. The standalone CRM remains the intended
staff interface; the future backend bridge must follow the same authority and
participant-link rules.

The portal returns only eligible session IDs to its schedule. A same-origin
authenticated POST at the join button rechecks the exact session, ACTIVE and
unexpired enrollment for its published course, active current membership,
active cohort and scheduled status, and a window from 15 minutes before
starting until the session ends. It revalidates the stored participant URI and
redirects using a private, no-store, no-referrer 303 response without a URL in
the page HTML, list, public calendar, audit history or response body. The
learner must be signed in, and this policy remains independent of any later
payment-evidence integration.

A same-origin failed join now shows a static, localized recovery page (EN/FR/AR) with a link back to the schedule. Disabled, unknown, ineligible and unauthorized joins remain indistinguishable `404` responses for the same locale; dependency failures remain `503`. The page is private/no-store/no-referrer and contains no request or session data, participant URI, exception text, script or external resource. Cross-origin or missing-Origin requests still return empty `404` responses and perform no protected lookups. A successful `303` still has an empty body.

A shared Zoom participant URI can be copied by a recipient after the
authorized redirect; the portal cannot enforce subsequent provider-side
attendance. Use Zoom-side attendance controls appropriate to the academy
before going live, and rotate or remove the link if necessary. Actual Zoom
meeting links and provider-authenticated browser journeys require separate
staging verification by the academy; they have not been fabricated or
exercised in this increment.
