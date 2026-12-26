# Student programme enquiries

The new student request screen uses the existing general CRM contract v2.
Only signed-in student accounts with a verified primary email and a name can
submit an information request for an exact published outline. It is not a
reservation, payment, enrollment, or a request for the specialist waitlist.

An additive StudentEnquiryRequest table ties each receipt to the authenticated
database user, not their email. Historic public enquiries are not backfilled.
The inquiry, ownership row, and outbox snapshot are saved in one transaction
and use a stable, user-scoped idempotency key. A database-backed account rate
limit caps new operations. The student's list displays only their owned records.

## Rollout

Keep LUMINOL_PORTAL_ENQUIRIES_ENABLED disabled until the additive migration
has been applied to the intended database, the standalone CRM's general
contract v2 is verified, the worker is healthy, and portal-specific rollout
has been approved. The existing public website request UI remains available
according to its own configuration.

The portal must also have the same verified CRM capture/delivery configuration,
LUMINOL_CRM_WORKER_VERIFIED and LUMINOL_CRM_GENERAL_ENQUIRIES_VERIFIED. Do not copy
credentials into source control. The worker must be attached to the same database.

The portal records the website-side intake state; a CRM receipt confirms delivery
only. A CRM operator marking a case contacted or closed does not automatically
update this portal until a separately authenticated status synchronization is
implemented. Existing enrollment, payment, and course access rules are unchanged.
