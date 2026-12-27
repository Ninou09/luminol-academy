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
