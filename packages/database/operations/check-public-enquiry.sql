-- Run as the WEB RUNTIME ROLE using the production endpoint/search path.
-- Catalog/privilege checks only: no customer records, IDs, secrets or writes.
-- This does not prove a successful live insertion, notification delivery,
-- provider entitlement, or a functioning Clerk session.
BEGIN TRANSACTION READ ONLY;
SET LOCAL statement_timeout = '2s';
DO $$
DECLARE
  target oid := to_regclass('"Enquiry"');
  id_column smallint;
BEGIN
  IF target IS NULL THEN RAISE EXCEPTION 'enquiry: table_missing_or_wrong_search_path'; END IF;
  IF pg_is_in_recovery() OR current_setting('default_transaction_read_only') = 'on' THEN
    RAISE EXCEPTION 'enquiry: database_read_only';
  END IF;
  -- The public API explicitly writes these fields; Prisma additionally supplies
  -- the generated ID and updatedAt. Defaults populate source/status/createdAt.
  IF EXISTS (
    SELECT 1 FROM (VALUES
      ('id','text'),('name','text'),('email','text'),('phone','text'),('city','text'),
      ('preferredContact','"EnquiryContactPreference"'),
      ('deliveryPreference','"EnquiryDeliveryPreference"'),
      ('timingPreference','"EnquiryTimingPreference"'),('school','"EnquirySchool"'),
      ('programmeSlug','text'),('programmeTitleSnapshot','text'),
      ('landingPath','text'),('utmSource','text'),('utmMedium','text'),
      ('utmCampaign','text'),('utmContent','text'),('message','text'),
      ('locale','text'),('consent','boolean'),('updatedAt','timestamp'),
      ('createdAt','timestamp'),('source','text'),('status','"EnquiryStatus"')
    ) AS expected(col, typ)
    WHERE NOT EXISTS (
      SELECT 1 FROM pg_attribute
      WHERE attrelid = target AND attname = expected.col AND NOT attisdropped
        AND atttypid = to_regtype(expected.typ)
    )
  ) THEN RAISE EXCEPTION 'enquiry: schema_incompatible'; END IF;
  SELECT attnum INTO id_column FROM pg_attribute WHERE attrelid = target AND attname = 'id';
  IF NOT EXISTS (
    SELECT 1 FROM pg_index WHERE indrelid = target AND indisunique AND indisvalid
      AND indisready AND indimmediate AND indnkeyatts = 1 AND indkey[0] = id_column
      AND indpred IS NULL AND indexprs IS NULL
  ) THEN RAISE EXCEPTION 'enquiry: conflict_key_missing'; END IF;
  IF EXISTS (
    SELECT 1 FROM (VALUES
      ('id'),('name'),('email'),('phone'),('city'),('preferredContact'),
      ('deliveryPreference'),('timingPreference'),('school'),('programmeSlug'),
      ('programmeTitleSnapshot'),('landingPath'),('utmSource'),('utmMedium'),
      ('utmCampaign'),('utmContent'),('message'),('locale'),('consent'),
      ('updatedAt'),('createdAt'),('status'),('source')
    ) AS required(col) WHERE NOT has_column_privilege(target, col, 'INSERT')
  ) OR NOT has_table_privilege(target, 'SELECT') THEN
    -- Unkeyed create returns the row; keyed replay selects its ID.
    RAISE EXCEPTION 'enquiry: database_permission';
  END IF;
  IF row_security_active(target) THEN RAISE EXCEPTION 'enquiry: review_applicable_row_policies'; END IF;
END $$;
ROLLBACK;
