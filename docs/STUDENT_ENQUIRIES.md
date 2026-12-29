# Student programme enquiries

The new student request screen uses the existing general CRM contract v2.
Only signed-in student accounts with a verified primary email and a name can
submit an information request for an exact published outline or a request
for a psychology consultation through Help & appointments. The consultation
request uses the existing general CRM contract with no programme slug,
free text, medical details or appointment time. The academy must separately
confirm the appointment. My requests is directly reachable from the student
sidebar. It is not a
reservation, payment, enrollment, or a request for the specialist waitlist.

An additive StudentEnquiryRequest table ties each receipt to the authenticated
database user, not their email. Historic public enquiries are not backfilled.
The inquiry, ownership row, and outbox snapshot are saved in one transaction
and use a stable, user-scoped idempotency key. A database-backed account rate
limit caps new operations. The student's list displays only their owned records.

## Rollout

Keep LUMINOL_PORTAL_ENQUIRIES_ENABLED disabled until both additive migrations
have been applied to the intended database, the standalone CRM's general
contract v2 is verified, the worker is healthy, and portal-specific rollout
has been approved. The existing public website request UI remains available
according to its own configuration.

The portal must also have the same verified CRM capture/delivery configuration,
LUMINOL_CRM_WORKER_VERIFIED and LUMINOL_CRM_GENERAL_ENQUIRIES_VERIFIED. Do not copy
credentials into source control. The worker must be attached to the same database.

## Read-only CRM status

The student-facing history distinguishes a saved enquiry awaiting transport,
a delayed delivery requiring review, and a delivered request. A separate
read-only status contract may then update it once operationally verified.
It requires a dedicated credential distinct from the existing intake token,
plus LUMINOL_CRM_STUDENT_STATUS_VERIFIED=1 in the status runner environment.
Keep that flag off until the standalone CRM endpoint has been installed,
tested, credentials configured via approved secret storage, and the runner
has been verified. This is separate from the intake contract and workflow.

The status runner (`pnpm --filter @luminol/worker run:crm:student-status --require-enabled`)
queries ten due requests per run, at most once per 15-minute interval per
request. Only already-delivered portal receipts belonging to active users
with consent qualify. The server calls the previously verified HTTPS CRM
origin, never a user-supplied URL.

Request: POST /api/integrations/portal/enquiry-status with a server-only bearer,
contract_version=1, external_id=website:enquiry:portal-<64 hex>, and the
decimal string intake_id from the durable delivery receipt.
Response: exactly the same contract_version, external_id and intake_id, with
status NEW, IN_REVIEW, or CLOSED. No name, email, phone, clinical details,
payment, or enrolment information is returned. The receiver checks the exact
receipt and consent. The CRM maps Pending to NEW, Converted to IN_REVIEW and
Dismissed to CLOSED; converted does not imply contact, enrollment or payment.

The local projection is separate from the original enquiry status, does not
grant course access and does not change any CRM record. Failed, mismatched,
or stale responses never replace previously verified state. No scheduled
network access is enabled by this change; authorize and verify the runner
separately. Do not automatically associate a contact, paid course, appointment,
or Zoom link with a learner based on status, name, or email.

## Website entry and guest enquiries

The public form offers a direct account-first route into My requests for
supported information requests and consultations. Signing in before submitting
allows the portal to bind a new enquiry to the verified student identity.
Public guest forms continue to save separately and the guest success message
does not claim that a CRM reply, booking, course access, or account link exists.
The signed-in request history can only show rows explicitly bound to that
student. Do not resend a guest request merely to create an account history.
The account-first entry has no personal information in its URL. The two
event-only programmes and specialist waitlist keep their separate public
eligibility flow; the portal does not silently convert them into a different
request type.

### Remaining guest claim gate

Do not backfill by matching name, phone or email alone. In particular,
a phone-only guest message does not prove which signed-in account owns it.
Design a separate, bounded and audited ownership-verification procedure
before exposing a guest record: immutable enquiry ID, independent proof of
control of the original contact channel, verified active learner identity,
explicit confirmation to link, one claim per enquiry, concurrency and replay
protection, no record content returned prior to verification, and revocation
and deletion rules. For historical requests, an authorized operator must
verify the request and learner separately. Do not silently link bulk records.
A claim must reuse the existing CRM intake receipt, not create a duplicate
lead or grant enrollment/payment/Zoom access. The current CRM student-status
contract accepts portal-originated receipt IDs only; its reviewed extension
and paired acceptance tests are prerequisites to tracking guest status.

## Isolated round-trip acceptance

The dedicated cross-repository CI gate uses a separately migrated loopback
PostgreSQL database, an in-memory CRM at the pinned reviewed commit and
fictional learner identities (Clerk mocked). It exercises a guest programme
request and a signed-in consultation using the actual application persistence,
intake sender, CRM receiver, staff review endpoint and student status projection.
It checks a lost receipt, retry without duplicate review tasks, the original
contact not creating an ownership link, exact receipt matching, and the correct
learner seeing a closed request without granting enrolment. It does not activate
any production flags, credentials, notifications or guest claim mechanism.
A green gate is synthetic acceptance, not proof of deployed services or Clerk.

Account deletion and enquiry retention are separate. A deleted learner cannot
read their previous request history or create new requests using a stale caller.
The write transaction locks the active account before creating ownership and
outbox rows, serializing it with a concurrent account tombstone. The existing
request and staff receipt may remain subject to the approved enquiry retention
and consent rules; this guard does not silently delete a staff record.
