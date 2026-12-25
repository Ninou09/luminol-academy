-- Read-only operational check. No identifiers, payloads or customer records printed.
BEGIN TRANSACTION READ ONLY;
SET LOCAL statement_timeout = '3000ms';
DO $$
DECLARE
  queue_now timestamp := statement_timestamp() AT TIME ZONE 'UTC';
  overdue boolean;
  stale_lease boolean;
  review_required boolean;
BEGIN
  SELECT EXISTS (
    SELECT 1 FROM "CrmIntakeOutbox"
    WHERE "status" = 'PENDING' AND "nextAttemptAt" < queue_now - INTERVAL '30 minutes'
  ) INTO overdue;
  SELECT EXISTS (
    SELECT 1 FROM "CrmIntakeOutbox"
    WHERE "status" = 'PROCESSING'
      AND ("lockedUntil" IS NULL OR "lockedUntil" < queue_now - INTERVAL '15 minutes')
  ) INTO stale_lease;
  SELECT EXISTS (
    SELECT 1 FROM "CrmIntakeOutbox" WHERE "status" = 'NEEDS_REVIEW'
  ) INTO review_required;
  IF overdue OR stale_lease OR review_required THEN
    RAISE EXCEPTION 'CRM queue needs review (overdue: %, stale lease: %, manual review: %)',
      overdue, stale_lease, review_required;
  END IF;
END $$;
ROLLBACK;
