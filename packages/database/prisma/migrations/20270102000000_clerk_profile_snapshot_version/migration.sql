-- Nullable for existing identities: their provider snapshot version is unknown.
-- Never infer it from local timestamps; the first verified provider snapshot records it.
ALTER TABLE "User" ADD COLUMN "clerkProfileUpdatedAt" TIMESTAMP(3);
