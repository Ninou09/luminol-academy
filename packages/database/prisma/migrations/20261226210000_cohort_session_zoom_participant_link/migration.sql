-- Additive, empty table. Existing sessions and enrollment data remain unchanged.
-- No link is usable until the server feature flag is explicitly enabled.
CREATE TABLE "CohortSessionZoomLink" (
    "sessionId" TEXT NOT NULL,
    "participantUrl" VARCHAR(2048) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "CohortSessionZoomLink_pkey" PRIMARY KEY ("sessionId"),
    CONSTRAINT "CohortSessionZoomLink_participant_url_check" CHECK (
      "participantUrl" ~ '^https://([a-z0-9-]+[.])*zoom[.]us/j/[0-9]{9,11}([?]pwd=[A-Za-z0-9._~%-]+)?$'
    )
);

ALTER TABLE "CohortSessionZoomLink"
ADD CONSTRAINT "CohortSessionZoomLink_sessionId_fkey"
FOREIGN KEY ("sessionId") REFERENCES "CohortSession"("id")
ON DELETE CASCADE ON UPDATE CASCADE;
