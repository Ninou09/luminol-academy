-- Aggregate operational state only. Never return event or learner IDs, timestamps of individual events, or credentials.
SELECT "event", "deliveryStatus", COUNT(*) AS count
FROM "PortalRegistrationOutbox"
GROUP BY "event", "deliveryStatus"
ORDER BY "event", "deliveryStatus";
