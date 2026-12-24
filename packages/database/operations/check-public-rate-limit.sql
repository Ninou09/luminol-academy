-- Run with the WEB RUNTIME ROLE on the intended database, not as the owner.
-- No customer/bucket rows are read or written. A pass cannot prove write I/O,
-- write-time triggers, connection-pool behaviour or a hosted deployment's reachability.
BEGIN TRANSACTION READ ONLY;
SET LOCAL statement_timeout = '2s';
DO $$
DECLARE
  target oid := to_regclass('"RateLimitBucket"');
  key_column smallint;
BEGIN
  IF target IS NULL THEN RAISE EXCEPTION 'limiter: table_missing_or_wrong_search_path'; END IF;
  IF pg_is_in_recovery() OR current_setting('default_transaction_read_only') = 'on' THEN
    RAISE EXCEPTION 'limiter: database_read_only';
  END IF;
  IF (SELECT count(*) FROM pg_attribute WHERE attrelid = target AND NOT attisdropped AND attnotnull
    AND (attname, atttypid) IN (('key','text'::regtype), ('count','integer'::regtype),
      ('windowEnd','timestamp'::regtype), ('updatedAt','timestamp'::regtype))) <> 4 THEN
    RAISE EXCEPTION 'limiter: schema_incompatible';
  END IF;
  SELECT attnum INTO key_column FROM pg_attribute WHERE attrelid = target AND attname = 'key';
  IF NOT EXISTS (SELECT 1 FROM pg_index WHERE indrelid = target AND indisunique AND indisvalid
    AND indisready AND indimmediate AND indnkeyatts = 1 AND indkey[0] = key_column
    AND indpred IS NULL AND indexprs IS NULL) THEN
    RAISE EXCEPTION 'limiter: conflict_key_missing';
  END IF;
  IF EXISTS (SELECT 1 FROM (VALUES
    ('key','INSERT'),('count','INSERT'),('windowEnd','INSERT'),('updatedAt','INSERT'),
    ('key','SELECT'),('count','SELECT'),('windowEnd','SELECT'),
    ('count','UPDATE'),('windowEnd','UPDATE'),('updatedAt','UPDATE')
  ) AS required(col, perm) WHERE NOT has_column_privilege(target, col, perm)) THEN
    RAISE EXCEPTION 'limiter: database_permission';
  END IF;
  IF row_security_active(target) THEN RAISE EXCEPTION 'limiter: review_applicable_row_policies'; END IF;
END $$;
ROLLBACK;
