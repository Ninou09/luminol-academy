ALTER TABLE "StudentEnquiryRequest"
  ADD COLUMN "crmStatus" "EnquiryStatus",
  ADD COLUMN "lastCrmCheckAt" TIMESTAMP(3);
CREATE INDEX "StudentEnquiryRequest_lastCrmCheckAt_enquiryId_idx"
  ON "StudentEnquiryRequest"("lastCrmCheckAt", "enquiryId");
