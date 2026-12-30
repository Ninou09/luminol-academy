CREATE TABLE "StudentEnquiryRequest" (
  "enquiryId" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "StudentEnquiryRequest_pkey" PRIMARY KEY ("enquiryId")
);
CREATE INDEX "StudentEnquiryRequest_userId_createdAt_idx" ON "StudentEnquiryRequest"("userId", "createdAt");
ALTER TABLE "StudentEnquiryRequest" ADD CONSTRAINT "StudentEnquiryRequest_enquiryId_fkey"
  FOREIGN KEY ("enquiryId") REFERENCES "Enquiry"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "StudentEnquiryRequest" ADD CONSTRAINT "StudentEnquiryRequest_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
