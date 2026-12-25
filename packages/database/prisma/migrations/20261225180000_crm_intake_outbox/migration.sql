CREATE TYPE "CrmIntakeStatus" AS ENUM ('PENDING', 'PROCESSING', 'DELIVERED', 'NEEDS_REVIEW');
CREATE TYPE "CrmIntakeWaitlistRole" AS ENUM ('PSYCHOLOGIST', 'PRACTITIONER');
CREATE TABLE "CrmIntakeOutbox" (
  "id" TEXT NOT NULL,
  "enquiryId" TEXT NOT NULL,
  "payload" JSONB NOT NULL,
  "waitlistRole" "CrmIntakeWaitlistRole",
  "status" "CrmIntakeStatus" NOT NULL DEFAULT 'PENDING',
  "attempts" INTEGER NOT NULL DEFAULT 0,
  "nextAttemptAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "lockedUntil" TIMESTAMP(3),
  "lockToken" TEXT,
  "errorCode" TEXT,
  "receiptId" TEXT,
  "receiptTaskId" TEXT,
  "deliveredAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "CrmIntakeOutbox_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "CrmIntakeOutbox_enquiryId_fkey" FOREIGN KEY ("enquiryId") REFERENCES "Enquiry"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "CrmIntakeOutbox_enquiryId_key" ON "CrmIntakeOutbox"("enquiryId");
CREATE INDEX "CrmIntakeOutbox_status_nextAttemptAt_idx" ON "CrmIntakeOutbox"("status", "nextAttemptAt");
CREATE INDEX "CrmIntakeOutbox_status_lockedUntil_idx" ON "CrmIntakeOutbox"("status", "lockedUntil");
