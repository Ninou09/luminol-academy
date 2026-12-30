CREATE TYPE "PortalRegistrationEvent" AS ENUM ('VERIFIED_STUDENT_REGISTERED', 'VERIFIED_STUDENT_DELETED');

-- No relation to User: retain the minimal deletion event after account removal.
CREATE TABLE "PortalRegistrationOutbox" (
    "id" TEXT NOT NULL,
    "learnerId" TEXT NOT NULL,
    "event" "PortalRegistrationEvent" NOT NULL,
    "verifiedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "PortalRegistrationOutbox_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "PortalRegistrationOutbox_contract_check" CHECK (
      "learnerId" ~ '^c[a-z0-9]{24}$'
      AND "id" = CASE "event"
        WHEN 'VERIFIED_STUDENT_REGISTERED' THEN 'website:registration:' || "learnerId"
        ELSE 'website:registration-deleted:' || "learnerId"
      END
    )
);
CREATE INDEX "PortalRegistrationOutbox_verifiedAt_id_idx" ON "PortalRegistrationOutbox"("verifiedAt", "id");

-- Deletion is terminal and must still project when capture has been switched off.
-- The account row lock serializes this with registration capture. The receiver
-- must honor the deletion tombstone even if commands arrive out of order.
CREATE FUNCTION "queue_portal_registration_deletion"() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE event_time timestamp(3);
BEGIN
    IF TG_OP = 'UPDATE' THEN
      IF OLD."deletedAt" IS NOT NULL OR NEW."deletedAt" IS NULL THEN
        RETURN NEW;
      END IF;
      event_time := NEW."deletedAt";
    ELSE
      event_time := COALESCE(OLD."deletedAt", CURRENT_TIMESTAMP AT TIME ZONE 'UTC');
    END IF;
    INSERT INTO "PortalRegistrationOutbox" ("id", "learnerId", "event", "verifiedAt")
    SELECT 'website:registration-deleted:' || OLD."id", OLD."id",
           'VERIFIED_STUDENT_DELETED', event_time
    WHERE EXISTS (
      SELECT 1 FROM "PortalRegistrationOutbox" WHERE "id" = 'website:registration:' || OLD."id"
    )
    ON CONFLICT ("id") DO NOTHING;
    IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
    RETURN NEW;
END;
$$;

CREATE TRIGGER "portal_registration_delete_event"
AFTER UPDATE OF "deletedAt" OR DELETE ON "User"
FOR EACH ROW EXECUTE FUNCTION "queue_portal_registration_deletion"();
