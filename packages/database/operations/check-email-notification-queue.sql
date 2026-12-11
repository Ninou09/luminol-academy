SET statement_timeout = '3000ms';

DO $$
DECLARE
  queue_now timestamp := statement_timestamp() AT TIME ZONE 'UTC';
  overdue boolean;
  stale_lease boolean;
  dead_letter boolean;
BEGIN
  SELECT EXISTS (
    SELECT 1 FROM "Notification"
    WHERE "channel" = 'EMAIL'
      AND "status" IN ('PENDING', 'RETRY_SCHEDULED')
      AND "scheduledAt" < queue_now - INTERVAL '1 hour'
  ) INTO overdue;

  SELECT EXISTS (
    SELECT 1 FROM "Notification"
    WHERE "channel" = 'EMAIL'
      AND "status" = 'PROCESSING'
      AND COALESCE("lockedUntil", "updatedAt") < queue_now - INTERVAL '30 minutes'
  ) INTO stale_lease;

  SELECT EXISTS (
    SELECT 1 FROM "Notification"
    WHERE "channel" = 'EMAIL'
      AND "status" = 'DEAD_LETTER'
      AND "updatedAt" >= queue_now - INTERVAL '24 hours'
  ) INTO dead_letter;

  IF overdue OR stale_lease OR dead_letter THEN
    RAISE EXCEPTION 'Email queue needs review (overdue: %, stale lease: %, recent dead letter: %)',
      overdue, stale_lease, dead_letter;
  END IF;
END $$;
