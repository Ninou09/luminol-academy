-- Aggregate operational state only. Never return event or learner IDs, timestamps of individual events, or credentials.
-- Stored timestamps are UTC without timezone. Derived readiness is not a new delivery status or remote CRM confirmation.
WITH classified AS (
  SELECT "event", "deliveryStatus",
    CASE
      WHEN "deliveryStatus" = 'PENDING' THEN
        CASE
          WHEN "attempts" > 0 AND "nextAttemptAt" <= statement_timestamp() AT TIME ZONE 'UTC' THEN 'RETRY_DUE'
          WHEN "attempts" > 0 THEN 'RETRY_SCHEDULED'
          WHEN "nextAttemptAt" <= statement_timestamp() AT TIME ZONE 'UTC' THEN 'PENDING_DUE'
          ELSE 'PENDING_SCHEDULED'
        END
      WHEN "deliveryStatus" = 'PROCESSING' THEN
        CASE
          WHEN "lockedUntil" IS NULL OR NULLIF("lockToken", '') IS NULL THEN 'LEASE_INCOMPLETE'
          WHEN "lockedUntil" <= statement_timestamp() AT TIME ZONE 'UTC' THEN 'LEASE_EXPIRED'
          ELSE 'LEASE_ACTIVE'
        END
      WHEN "deliveryStatus" = 'DELIVERED' THEN
        CASE
          WHEN "deliveredAt" IS NOT NULL AND (
            ("event" = 'VERIFIED_STUDENT_DELETED' AND "receiptStatus" = 'DELETED') OR
            ("event" = 'VERIFIED_STUDENT_REGISTERED' AND "receiptStatus" IN ('NEW', 'REVIEWED', 'DELETED'))
          ) THEN 'RECEIPT_RECORDED'
          ELSE 'RECEIPT_INCOMPLETE'
        END
      WHEN "deliveryStatus" = 'NEEDS_REVIEW' THEN 'NEEDS_REVIEW'
      WHEN "deliveryStatus" = 'SUPERSEDED' THEN 'SUPERSEDED'
      ELSE 'UNKNOWN'
    END AS "operationalState"
  FROM "PortalRegistrationOutbox"
)
SELECT "event", "deliveryStatus", "operationalState", COUNT(*) AS count
FROM classified
GROUP BY "event", "deliveryStatus", "operationalState"
ORDER BY "event", "deliveryStatus", "operationalState";
