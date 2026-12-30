CREATE TYPE "PortalRegistrationDeliveryStatus" AS ENUM ('PENDING','PROCESSING','DELIVERED','NEEDS_REVIEW','SUPERSEDED');
ALTER TABLE "PortalRegistrationOutbox"
  ADD COLUMN "deliveryStatus" "PortalRegistrationDeliveryStatus" NOT NULL DEFAULT 'PENDING',
  ADD COLUMN "attempts" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "nextAttemptAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ADD COLUMN "lockedUntil" TIMESTAMP(3),
  ADD COLUMN "lockToken" TEXT,
  ADD COLUMN "errorCode" TEXT,
  ADD COLUMN "receiptStatus" TEXT,
  ADD COLUMN "deliveredAt" TIMESTAMP(3);
CREATE INDEX "PortalRegistrationOutbox_deliveryStatus_nextAttemptAt_idx"
  ON "PortalRegistrationOutbox"("deliveryStatus","nextAttemptAt");
CREATE INDEX "PortalRegistrationOutbox_deliveryStatus_lockedUntil_idx"
  ON "PortalRegistrationOutbox"("deliveryStatus","lockedUntil");
