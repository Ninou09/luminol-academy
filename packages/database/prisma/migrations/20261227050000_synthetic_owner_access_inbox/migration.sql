-- Additive synthetic-only ledger. No enrollment/entitlement or staff data changes.
CREATE TYPE "SyntheticOwnerAccessDecision" AS ENUM ('GRANT_PAID', 'GRANT_FREE', 'GRANT_LEGACY', 'REVOKE');

CREATE TABLE "SyntheticOwnerAccessReceipt" (
    "commandId" TEXT NOT NULL,
    "contractVersion" INTEGER NOT NULL,
    "scope" TEXT NOT NULL,
    "ownerDecisionRef" TEXT NOT NULL,
    "learnerId" TEXT NOT NULL,
    "enrollmentRef" TEXT NOT NULL,
    "courseRef" TEXT NOT NULL,
    "cohortRef" TEXT NOT NULL,
    "decision" "SyntheticOwnerAccessDecision" NOT NULL,
    "version" BIGINT NOT NULL,
    "decidedAt" TIMESTAMPTZ(3) NOT NULL,
    "evidenceRef" TEXT,
    CONSTRAINT "SyntheticOwnerAccessReceipt_pkey" PRIMARY KEY ("commandId"),
    CONSTRAINT "synthetic_access_contract" CHECK ("contractVersion" = 1 AND "scope" = 'ACCOUNT_ADMINISTRATION_ONLY'),
    CONSTRAINT "synthetic_access_version" CHECK ("version" BETWEEN 1 AND 9007199254740991),
    CONSTRAINT "synthetic_access_paid_evidence" CHECK (("decision" = 'GRANT_PAID') = ("evidenceRef" IS NOT NULL)),
    CONSTRAINT "synthetic_access_bindings" CHECK (
      "learnerId" ~ '^c[a-z0-9]{24}$' AND "enrollmentRef" ~ '^c[a-z0-9]{24}$' AND
      "courseRef" ~ '^c[a-z0-9]{24}$' AND "cohortRef" ~ '^c[a-z0-9]{24}$' AND
      "learnerId" <> "enrollmentRef" AND "learnerId" <> "courseRef" AND "learnerId" <> "cohortRef" AND
      "enrollmentRef" <> "courseRef" AND "enrollmentRef" <> "cohortRef" AND "courseRef" <> "cohortRef"
    ),
    CONSTRAINT "synthetic_access_refs" CHECK (
      "commandId" ~ '^crm:access-decision:[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$' AND
      "ownerDecisionRef" ~ '^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$' AND
      ("evidenceRef" IS NULL OR "evidenceRef" ~ '^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$')
    )
);

CREATE UNIQUE INDEX "SyntheticOwnerAccessReceipt_ownerDecisionRef_key" ON "SyntheticOwnerAccessReceipt"("ownerDecisionRef");
CREATE UNIQUE INDEX "SyntheticOwnerAccessReceipt_evidenceRef_key" ON "SyntheticOwnerAccessReceipt"("evidenceRef");
CREATE UNIQUE INDEX "SyntheticOwnerAccessReceipt_enrollmentRef_version_key" ON "SyntheticOwnerAccessReceipt"("enrollmentRef", "version");
