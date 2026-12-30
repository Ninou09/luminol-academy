-- Additive, disabled by default. No policy, reward, credit or redemption is seeded.
CREATE TYPE "LuminolPointsEntryKind" AS ENUM ('EARN', 'REDEMPTION_RESERVED', 'REFUND_REVERSAL', 'REDEMPTION_RELEASED');
CREATE TYPE "LuminolPointsRewardKind" AS ENUM ('DISCOUNT', 'FREE_MATERIAL');

CREATE TABLE "LuminolPointsPolicy" (
  "id" TEXT PRIMARY KEY,
  "enabled" BOOLEAN NOT NULL DEFAULT false,
  "currency" CHAR(3) NOT NULL,
  "earningBlockMinor" INTEGER NOT NULL,
  "pointsPerBlock" INTEGER NOT NULL,
  "maxPointsPerPayment" INTEGER NOT NULL,
  "eligibleFrom" TIMESTAMP(3) NOT NULL,
  "refundMode" TEXT NOT NULL,
  "createdByUserId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK ("currency" = 'DZD'),
  CHECK ("earningBlockMinor" > 0 AND "pointsPerBlock" > 0 AND "maxPointsPerPayment" BETWEEN 1 AND 1000000),
  CHECK ("refundMode" = 'REVERSE_ALL_ON_ANY_REFUND')
);
CREATE UNIQUE INDEX "LuminolPointsPolicy_one_enabled" ON "LuminolPointsPolicy" ("enabled") WHERE "enabled";

CREATE TABLE "LuminolPointsReward" (
  "id" TEXT PRIMARY KEY,
  "kind" "LuminolPointsRewardKind" NOT NULL,
  "title" TEXT NOT NULL CHECK (length(trim("title")) BETWEEN 1 AND 200),
  "pointsCost" INTEGER NOT NULL CHECK ("pointsCost" BETWEEN 1 AND 1000000),
  "enabled" BOOLEAN NOT NULL DEFAULT false,
  "createdByUserId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "LuminolPointsAccount" (
  "userId" TEXT PRIMARY KEY REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "balance" INTEGER NOT NULL DEFAULT 0,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "LuminolPointsEntry" (
  "operationKey" TEXT PRIMARY KEY,
  "userId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "actorUserId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "kind" "LuminolPointsEntryKind" NOT NULL,
  "delta" INTEGER NOT NULL,
  "policyId" TEXT REFERENCES "LuminolPointsPolicy"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "paymentIntentId" TEXT REFERENCES "PaymentIntent"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "enrollmentId" TEXT REFERENCES "Enrollment"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "rewardId" TEXT REFERENCES "LuminolPointsReward"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "reversesKey" TEXT UNIQUE REFERENCES "LuminolPointsEntry"("operationKey") ON DELETE RESTRICT ON UPDATE CASCADE,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK (
    ("kind" = 'EARN' AND "delta" > 0 AND "policyId" IS NOT NULL AND "paymentIntentId" IS NOT NULL AND
      "enrollmentId" IS NOT NULL AND "rewardId" IS NULL AND "reversesKey" IS NULL) OR
    ("kind" = 'REDEMPTION_RESERVED' AND "delta" < 0 AND "policyId" IS NULL AND "paymentIntentId" IS NULL AND
      "enrollmentId" IS NULL AND "rewardId" IS NOT NULL AND "reversesKey" IS NULL) OR
    ("kind" IN ('REFUND_REVERSAL', 'REDEMPTION_RELEASED') AND
      (("kind" = 'REFUND_REVERSAL' AND "delta" < 0) OR ("kind" = 'REDEMPTION_RELEASED' AND "delta" > 0)) AND
      "policyId" IS NULL AND "paymentIntentId" IS NULL AND "enrollmentId" IS NULL AND
      "rewardId" IS NULL AND "reversesKey" IS NOT NULL)
  )
);
CREATE INDEX "LuminolPointsEntry_userId_createdAt_idx" ON "LuminolPointsEntry" ("userId", "createdAt");
CREATE INDEX "LuminolPointsEntry_actorUserId_idx" ON "LuminolPointsEntry" ("actorUserId");
CREATE UNIQUE INDEX "LuminolPointsEntry_one_earn_per_payment" ON "LuminolPointsEntry" ("paymentIntentId") WHERE "kind" = 'EARN';

-- The existing platform-wide admin finance permission is the trusted operator
-- boundary. No learner-facing write endpoint is installed by this migration.
CREATE FUNCTION luminol_points_is_admin(p_actor TEXT) RETURNS BOOLEAN
LANGUAGE SQL STABLE SET search_path = pg_catalog, public AS $$
  SELECT EXISTS (
    SELECT 1 FROM "User" u
    JOIN "UserRole" ur ON ur."userId" = u.id
    JOIN "Role" r ON r.id = ur."roleId" AND r.key = 'admin'
    JOIN "RolePermission" rp ON rp."roleId" = r.id
    JOIN "Permission" p ON p.id = rp."permissionId" AND p.key = 'finance:manage'
    WHERE u.id = p_actor AND u."deletedAt" IS NULL
  )
$$;

CREATE FUNCTION luminol_points_is_student(p_user TEXT) RETURNS BOOLEAN
LANGUAGE SQL STABLE SET search_path = pg_catalog, public AS $$
  SELECT EXISTS (
    SELECT 1 FROM "User" u JOIN "UserRole" ur ON ur."userId" = u.id
    JOIN "Role" r ON r.id = ur."roleId" AND r.key = 'student'
    WHERE u.id = p_user AND u."deletedAt" IS NULL
  )
$$;

CREATE FUNCTION luminol_points_require_admin(p_actor TEXT) RETURNS VOID
LANGUAGE plpgsql SET search_path = pg_catalog, public AS $$
BEGIN
  IF NOT luminol_points_is_admin(p_actor) THEN
    RAISE EXCEPTION 'Points operation is not authorized';
  END IF;
END $$;

CREATE FUNCTION luminol_points_configuration_guard() RETURNS TRIGGER
LANGUAGE plpgsql SET search_path = pg_catalog, public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    PERFORM luminol_points_require_admin(NEW."createdByUserId");
    RETURN NEW;
  END IF;
  IF TG_OP = 'DELETE' OR (to_jsonb(OLD) - 'enabled') IS DISTINCT FROM (to_jsonb(NEW) - 'enabled') THEN
    RAISE EXCEPTION 'Points configuration versions are immutable; disable and create a new version';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER "LuminolPointsPolicy_guard" BEFORE INSERT OR UPDATE OR DELETE ON "LuminolPointsPolicy"
FOR EACH ROW EXECUTE FUNCTION luminol_points_configuration_guard();
CREATE TRIGGER "LuminolPointsReward_guard" BEFORE INSERT OR UPDATE OR DELETE ON "LuminolPointsReward"
FOR EACH ROW EXECUTE FUNCTION luminol_points_configuration_guard();

CREATE FUNCTION luminol_points_immutable() RETURNS TRIGGER
LANGUAGE plpgsql SET search_path = pg_catalog, public AS $$
BEGIN
  RAISE EXCEPTION 'Points ledger history is append-only';
END $$;
CREATE TRIGGER "LuminolPointsEntry_immutable" BEFORE UPDATE OR DELETE ON "LuminolPointsEntry"
FOR EACH ROW EXECUTE FUNCTION luminol_points_immutable();
CREATE TRIGGER "LuminolPointsEntry_no_truncate" BEFORE TRUNCATE ON "LuminolPointsEntry"
FOR EACH STATEMENT EXECUTE FUNCTION luminol_points_immutable();

-- Wallet projection is changed only by the nested ledger insert trigger.
CREATE FUNCTION luminol_points_account_guard() RETURNS TRIGGER
LANGUAGE plpgsql SET search_path = pg_catalog, public AS $$
BEGIN
  IF pg_trigger_depth() <= 1 OR TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'Points balances are derived from ledger entries';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER "LuminolPointsAccount_guard" BEFORE INSERT OR UPDATE OR DELETE ON "LuminolPointsAccount"
FOR EACH ROW EXECUTE FUNCTION luminol_points_account_guard();
CREATE TRIGGER "LuminolPointsAccount_no_truncate" BEFORE TRUNCATE ON "LuminolPointsAccount"
FOR EACH STATEMENT EXECUTE FUNCTION luminol_points_immutable();

-- A payment must be explicitly associated with an enrollment by a finance
-- administrator. There is no trustworthy enrollment link on an invoice line,
-- and no identity match to an office/CRM payment is attempted.
CREATE FUNCTION luminol_points_earn_amount(p_policy TEXT, p_enrollment TEXT, p_payment TEXT, p_user TEXT)
RETURNS INTEGER LANGUAGE plpgsql SET search_path = pg_catalog, public AS $$
DECLARE policy "LuminolPointsPolicy"%ROWTYPE; paid "PaymentIntent"%ROWTYPE; inv "Invoice"%ROWTYPE;
points BIGINT;
BEGIN
  SELECT * INTO policy FROM "LuminolPointsPolicy" WHERE id = p_policy AND enabled FOR SHARE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Points earning rules are disabled'; END IF;
  IF NOT luminol_points_is_student(p_user) OR NOT EXISTS (
    SELECT 1 FROM "Enrollment" WHERE id = p_enrollment AND "userId" = p_user AND status IN ('ACTIVE', 'COMPLETED')
  ) THEN RAISE EXCEPTION 'Confirmed student enrollment required'; END IF;
  SELECT * INTO paid FROM "PaymentIntent" WHERE id = p_payment FOR UPDATE;
  IF NOT FOUND OR paid.status <> 'SUCCEEDED' OR paid."customerId" <> p_user OR
    paid.currency <> policy.currency OR paid."amountMinor" <= 0 OR paid."createdAt" < policy."eligibleFrom" THEN
    RAISE EXCEPTION 'Eligible successful student payment required';
  END IF;
  SELECT * INTO inv FROM "Invoice" WHERE id = paid."invoiceId";
  IF NOT FOUND OR inv.status <> 'PAID' OR inv."customerId" <> p_user OR inv.currency <> paid.currency OR
    inv."organizationId" IS NOT NULL OR inv."organizationRecordId" IS NOT NULL THEN
    RAISE EXCEPTION 'Paid individual student invoice required';
  END IF;
  IF (SELECT count(*) FROM "PaymentTransaction" t WHERE t."paymentIntentId" = paid.id AND t.type = 'CHARGE'
    AND t.status = 'SUCCEEDED' AND t.currency = paid.currency AND t."amountMinor" = paid."amountMinor"
    AND t."occurredAt" >= policy."eligibleFrom") <> 1 OR EXISTS (
      SELECT 1 FROM "PaymentTransaction" t WHERE t."paymentIntentId" = paid.id AND t.type = 'CHARGE' AND t.status = 'SUCCEEDED'
      AND (t.currency <> paid.currency OR t."amountMinor" <> paid."amountMinor" OR t."occurredAt" < policy."eligibleFrom")
    ) OR NOT EXISTS (
      SELECT 1 FROM "Receipt" r WHERE r."paymentIntentId" = paid.id AND r."invoiceId" = inv.id
        AND r."customerId" = p_user AND r.currency = paid.currency AND r."totalMinor" = paid."amountMinor"
    ) OR EXISTS (
      SELECT 1 FROM "Refund" r WHERE r."paymentIntentId" = paid.id AND r.status = 'SUCCEEDED'
    ) THEN RAISE EXCEPTION 'Recorded successful receipt and unreversed charge required'; END IF;
  points := least(policy."maxPointsPerPayment"::bigint,
    (paid."amountMinor"::bigint / policy."earningBlockMinor") * policy."pointsPerBlock");
  IF points <= 0 THEN RAISE EXCEPTION 'Payment earns no points under the configured policy'; END IF;
  RETURN points::integer;
END $$;

-- Pending financial reversals suspend reservations rather than overstate what
-- the learner can spend. A later refund may create a points-only deficit;
-- it is never a debt or monetary claim against the learner.
CREATE FUNCTION luminol_points_needs_review(p_user TEXT) RETURNS BOOLEAN
LANGUAGE SQL STABLE SET search_path = pg_catalog, public AS $$
  SELECT EXISTS (
    SELECT 1 FROM "LuminolPointsEntry" e JOIN "PaymentIntent" p ON p.id = e."paymentIntentId"
    WHERE e."userId" = p_user AND e.kind = 'EARN'
      AND (p.status <> 'SUCCEEDED' OR EXISTS (
        SELECT 1 FROM "Refund" r WHERE r."paymentIntentId" = p.id AND r.status = 'SUCCEEDED'
      ))
      AND NOT EXISTS (SELECT 1 FROM "LuminolPointsEntry" x WHERE x."reversesKey" = e."operationKey")
  )
$$;

CREATE FUNCTION luminol_points_validate_entry() RETURNS TRIGGER
LANGUAGE plpgsql SET search_path = pg_catalog, public AS $$
DECLARE prior "LuminolPointsEntry"%ROWTYPE; reward "LuminolPointsReward"%ROWTYPE;
BEGIN
  PERFORM luminol_points_require_admin(NEW."actorUserId");
  IF NEW.kind = 'EARN' THEN
    IF NEW."operationKey" <> 'earn:' || NEW."paymentIntentId" OR NEW.delta <> luminol_points_earn_amount(
      NEW."policyId", NEW."enrollmentId", NEW."paymentIntentId", NEW."userId") THEN
      RAISE EXCEPTION 'Points credit does not match the approved payment and earning policy';
    END IF;
  ELSIF NEW.kind = 'REDEMPTION_RESERVED' THEN
    IF NOT EXISTS (SELECT 1 FROM "LuminolPointsPolicy" WHERE enabled FOR SHARE) OR
       NOT luminol_points_is_student(NEW."userId") THEN RAISE EXCEPTION 'Points reservations are disabled'; END IF;
    SELECT * INTO reward FROM "LuminolPointsReward" WHERE id = NEW."rewardId" AND enabled FOR SHARE;
    IF NOT FOUND OR NEW.delta <> -reward."pointsCost" OR
      left(NEW."operationKey", length('reserve:' || NEW."userId" || ':')) <> 'reserve:' || NEW."userId" || ':' OR
      substring(NEW."operationKey" from length('reserve:' || NEW."userId" || ':') + 1) !~ '^[A-Za-z0-9_-]{8,128}$' THEN
      RAISE EXCEPTION 'Reward reservation does not match an enabled reward';
    END IF;
    -- Serialize with payment updates during spending; a subsequent refund is
    -- handled as a separate compensating entry, not by altering past rows.
    PERFORM p.id FROM "PaymentIntent" p JOIN "LuminolPointsEntry" e ON e."paymentIntentId" = p.id
      WHERE e."userId" = NEW."userId" AND e.kind = 'EARN' ORDER BY p.id FOR UPDATE OF p;
    IF luminol_points_needs_review(NEW."userId") THEN RAISE EXCEPTION 'Points balance requires refund review'; END IF;
  ELSE
    SELECT * INTO prior FROM "LuminolPointsEntry" WHERE "operationKey" = NEW."reversesKey";
    IF NOT FOUND OR prior."userId" <> NEW."userId" OR NEW.delta <> -prior.delta THEN
      RAISE EXCEPTION 'Points compensation must exactly reverse an original entry';
    END IF;
    IF NEW.kind = 'REFUND_REVERSAL' THEN
      IF prior.kind <> 'EARN' OR NEW."operationKey" <> 'refund:' || prior."operationKey" OR NOT EXISTS (
        SELECT 1 FROM "PaymentIntent" p JOIN "Refund" r ON r."paymentIntentId" = p.id
        WHERE p.id = prior."paymentIntentId" AND p.status IN ('REFUNDED', 'PARTIALLY_REFUNDED')
          AND r.status = 'SUCCEEDED' AND r.currency = p.currency AND r."amountMinor" > 0
      ) THEN RAISE EXCEPTION 'Successful refund required for points reversal'; END IF;
    ELSIF prior.kind <> 'REDEMPTION_RESERVED' OR NEW."operationKey" <> 'release:' || prior."operationKey" THEN
      RAISE EXCEPTION 'A reservation release requires the original reservation';
    END IF;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER "LuminolPointsEntry_validate" BEFORE INSERT ON "LuminolPointsEntry"
FOR EACH ROW EXECUTE FUNCTION luminol_points_validate_entry();

-- AFTER INSERT is essential: a conflicting idempotency insert must not mutate
-- balance. A single conditional UPDATE serializes concurrent reservations.
CREATE FUNCTION luminol_points_apply_entry() RETURNS TRIGGER
LANGUAGE plpgsql SET search_path = pg_catalog, public AS $$
BEGIN
  INSERT INTO "LuminolPointsAccount" ("userId", balance) VALUES (NEW."userId", 0) ON CONFLICT DO NOTHING;
  UPDATE "LuminolPointsAccount" SET balance = (balance::bigint + NEW.delta)::integer, "updatedAt" = CURRENT_TIMESTAMP
    WHERE "userId" = NEW."userId" AND (NEW.kind <> 'REDEMPTION_RESERVED' OR balance::bigint + NEW.delta >= 0);
  IF NOT FOUND THEN RAISE EXCEPTION 'Insufficient Luminol Points'; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER "LuminolPointsEntry_apply" AFTER INSERT ON "LuminolPointsEntry"
FOR EACH ROW EXECUTE FUNCTION luminol_points_apply_entry();

CREATE FUNCTION luminol_points_award(p_actor TEXT, p_enrollment TEXT, p_payment TEXT) RETURNS TEXT
LANGUAGE plpgsql SET search_path = pg_catalog, public AS $$
DECLARE policy_id TEXT; learner_id TEXT; key TEXT := 'earn:' || p_payment;
previous "LuminolPointsEntry"%ROWTYPE;
BEGIN
  PERFORM luminol_points_require_admin(p_actor);
  SELECT id INTO policy_id FROM "LuminolPointsPolicy" WHERE enabled FOR SHARE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Points earning rules are disabled'; END IF;
  SELECT "userId" INTO learner_id FROM "Enrollment" WHERE id = p_enrollment;
  IF NOT FOUND THEN RAISE EXCEPTION 'Confirmed student enrollment required'; END IF;
  SELECT * INTO previous FROM "LuminolPointsEntry" WHERE "operationKey" = key;
  IF NOT FOUND THEN
    INSERT INTO "LuminolPointsEntry" ("operationKey", "userId", "actorUserId", kind, delta, "policyId", "paymentIntentId", "enrollmentId")
    VALUES (key, learner_id, p_actor, 'EARN', luminol_points_earn_amount(policy_id, p_enrollment, p_payment, learner_id),
      policy_id, p_payment, p_enrollment) ON CONFLICT ("operationKey") DO NOTHING;
    SELECT * INTO previous FROM "LuminolPointsEntry" WHERE "operationKey" = key;
  END IF;
  IF previous."userId" IS DISTINCT FROM learner_id OR previous."enrollmentId" IS DISTINCT FROM p_enrollment THEN
    RAISE EXCEPTION 'Payment already awarded under a different enrollment';
  END IF;
  RETURN key;
END $$;

-- A reservation records a future fulfillment request only; it does not create
-- a discount, collect money, send a code, or unlock a learning resource.
CREATE FUNCTION luminol_points_reserve(p_actor TEXT, p_user TEXT, p_reward TEXT, p_request TEXT) RETURNS TEXT
LANGUAGE plpgsql SET search_path = pg_catalog, public AS $$
DECLARE reward "LuminolPointsReward"%ROWTYPE; previous "LuminolPointsEntry"%ROWTYPE;
key TEXT := 'reserve:' || p_user || ':' || p_request;
BEGIN
  PERFORM luminol_points_require_admin(p_actor);
  IF p_request IS NULL OR p_request !~ '^[A-Za-z0-9_-]{8,128}$' THEN RAISE EXCEPTION 'Invalid redemption request key'; END IF;
  IF NOT EXISTS (SELECT 1 FROM "LuminolPointsPolicy" WHERE enabled) THEN RAISE EXCEPTION 'Points reservations are disabled'; END IF;
  SELECT * INTO previous FROM "LuminolPointsEntry" WHERE "operationKey" = key;
  IF NOT FOUND THEN
    SELECT * INTO reward FROM "LuminolPointsReward" WHERE id = p_reward AND enabled FOR SHARE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Reward is not enabled'; END IF;
    INSERT INTO "LuminolPointsEntry" ("operationKey", "userId", "actorUserId", kind, delta, "rewardId")
      VALUES (key, p_user, p_actor, 'REDEMPTION_RESERVED', -reward."pointsCost", p_reward)
      ON CONFLICT ("operationKey") DO NOTHING;
    SELECT * INTO previous FROM "LuminolPointsEntry" WHERE "operationKey" = key;
  END IF;
  IF previous."rewardId" IS DISTINCT FROM p_reward THEN RAISE EXCEPTION 'Redemption request already used for a different reward'; END IF;
  RETURN key;
END $$;

CREATE FUNCTION luminol_points_compensate(p_actor TEXT, p_original TEXT) RETURNS TEXT
LANGUAGE plpgsql SET search_path = pg_catalog, public AS $$
DECLARE prior "LuminolPointsEntry"%ROWTYPE; key TEXT; compensation "LuminolPointsEntryKind";
BEGIN
  PERFORM luminol_points_require_admin(p_actor);
  SELECT * INTO prior FROM "LuminolPointsEntry" WHERE "operationKey" = p_original;
  IF NOT FOUND OR prior.kind NOT IN ('EARN', 'REDEMPTION_RESERVED') THEN RAISE EXCEPTION 'Original points entry required'; END IF;
  IF prior.kind = 'EARN' THEN
    key := 'refund:' || p_original; compensation := 'REFUND_REVERSAL';
  ELSE
    key := 'release:' || p_original; compensation := 'REDEMPTION_RELEASED';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM "LuminolPointsEntry" WHERE "operationKey" = key) THEN
    INSERT INTO "LuminolPointsEntry" ("operationKey", "userId", "actorUserId", kind, delta, "reversesKey")
    VALUES (key, prior."userId", p_actor, compensation, -prior.delta, p_original)
    ON CONFLICT ("operationKey") DO NOTHING;
  END IF;
  RETURN key;
END $$;

CREATE FUNCTION luminol_points_balance(p_user TEXT)
RETURNS TABLE ("availablePoints" INTEGER, "reviewRequired" BOOLEAN)
LANGUAGE SQL STABLE SET search_path = pg_catalog, public AS $$
  SELECT CASE WHEN review.required THEN 0 ELSE greatest(0, coalesce(a.balance, 0)) END, review.required
  FROM (SELECT luminol_points_needs_review(p_user) AS required) review
  LEFT JOIN "LuminolPointsAccount" a ON a."userId" = p_user
  WHERE EXISTS (SELECT 1 FROM "LuminolPointsPolicy" WHERE enabled) AND luminol_points_is_student(p_user)
$$;
