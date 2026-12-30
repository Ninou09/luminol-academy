#!/bin/sh
# Run only inside the fresh postgres:16 service container in GitHub CI.
# Never accept a database URL/host from the caller or production secrets.
set -eu
[ "${LUMINOL_CI_RESTORE:-}" = 1 ] && [ "${POSTGRES_DB:-}" = luminol ] && [ "${POSTGRES_USER:-}" = luminol ] || {
  echo 'Restore drill requires the isolated CI PostgreSQL service.' >&2
  exit 1
}
export PGHOST=/var/run/postgresql PGUSER=luminol
unset PGHOSTADDR PGDATABASE PGPASSWORD PGPORT PGSERVICE PGSERVICEFILE PGOPTIONS PGPASSFILE PGSSLMODE
source_db=luminol
restore_db=luminol_restore_drill
work=$(mktemp -d)
created=0
cleanup() {
  if [ "$created" = 1 ]; then dropdb --if-exists "$restore_db" >/dev/null; fi
  rm -rf "$work"
}
trap cleanup EXIT
trap 'exit 1' HUP INT TERM
# Do not overwrite any pre-existing database. This job owns a new ephemeral DB.
createdb "$restore_db"
created=1
pg_dump --format=custom --no-owner --no-acl --file="$work/fixture.dump" "$source_db"
pg_restore --exit-on-error --no-owner --no-acl --dbname="$restore_db" "$work/fixture.dump"

# Compare the restored schema and data using row-content fingerprints and schema aggregates. No seed records,
# tokens, connection strings or backup archives leave the CI service container.
verify_snapshot() {
  psql -X -A -t -v ON_ERROR_STOP=1 --dbname="$1" <<'SQL'
SELECT 'tables|' || count(*) FROM pg_catalog.pg_tables WHERE schemaname = 'public';
-- A logical dump omits dropped attributes. PostgreSQL retains physical
-- ordinal gaps in the source (e.g. the migrated User.role), so compare the
-- ordered, visible schema instead of those storage-level attribute numbers.
WITH visible_columns AS (
  SELECT *, row_number() OVER (PARTITION BY table_name ORDER BY ordinal_position) AS logical_position
  FROM information_schema.columns WHERE table_schema='public'
)
SELECT 'columns|' || count(*) || '|' || md5(coalesce(string_agg(md5(concat_ws('|',table_name,logical_position,column_name,data_type,udt_name,is_nullable,column_default)), '' ORDER BY table_name, logical_position),'')) FROM visible_columns;
SELECT 'indexes|' || count(*) || '|' || md5(coalesce(string_agg(md5(indexdef), '' ORDER BY tablename,indexname),'')) FROM pg_catalog.pg_indexes WHERE schemaname = 'public';
-- Compare PostgreSQL's own precedence-aware pretty deparser within the same
-- major version. pg_dump/reparse can flatten nested AND groups without changing
-- CHECK semantics (including NULL's three-valued logic). Never strip arbitrary
-- parentheses or rewrite operators ourselves. Include constraint identity and
-- validation/deferral flags, so a dropped, renamed or weakened constraint fails.
SELECT 'constraints|' || count(*) || '|' || md5(coalesce(string_agg(md5(jsonb_build_array(c.conrelid::regclass::text,c.conname,c.contype,pg_get_constraintdef(c.oid,true),c.convalidated,c.condeferrable,c.condeferred)::text), '' ORDER BY c.conrelid::regclass::text,c.conname),'')) FROM pg_catalog.pg_constraint c JOIN pg_catalog.pg_namespace n ON n.oid=c.connamespace WHERE n.nspname='public';
SELECT 'enum-values|' || count(*) || '|' || md5(coalesce(string_agg(md5(t.typname || '|' || e.enumlabel), '' ORDER BY t.typname,e.enumsortorder),'')) FROM pg_catalog.pg_enum e JOIN pg_catalog.pg_type t ON t.oid=e.enumtypid JOIN pg_catalog.pg_namespace n ON n.oid=t.typnamespace WHERE n.nspname='public';
SELECT 'migrations|' || count(*) FROM public."_prisma_migrations";
SELECT 'users|' || count(*) || '|' || md5(coalesce(string_agg(md5(to_jsonb(row_data)::text), '' ORDER BY md5(to_jsonb(row_data)::text)),'')) FROM public."User" row_data;
SELECT 'courses|' || count(*) || '|' || md5(coalesce(string_agg(md5(to_jsonb(row_data)::text), '' ORDER BY md5(to_jsonb(row_data)::text)),'')) FROM public."Course" row_data;
SELECT 'cohorts|' || count(*) || '|' || md5(coalesce(string_agg(md5(to_jsonb(row_data)::text), '' ORDER BY md5(to_jsonb(row_data)::text)),'')) FROM public."Cohort" row_data;
SELECT 'enrollments|' || count(*) || '|' || md5(coalesce(string_agg(md5(to_jsonb(row_data)::text), '' ORDER BY md5(to_jsonb(row_data)::text)),'')) FROM public."CohortEnrollment" row_data;
SELECT 'enquiries|' || count(*) || '|' || md5(coalesce(string_agg(md5(to_jsonb(row_data)::text), '' ORDER BY md5(to_jsonb(row_data)::text)),'')) FROM public."Enquiry" row_data;
SELECT 'notifications|' || count(*) || '|' || md5(coalesce(string_agg(md5(to_jsonb(row_data)::text), '' ORDER BY md5(to_jsonb(row_data)::text)),'')) FROM public."Notification" row_data;
SELECT 'course-enrollments|' || count(*) || '|' || md5(coalesce(string_agg(md5(to_jsonb(row_data)::text), '' ORDER BY md5(to_jsonb(row_data)::text)),'')) FROM public."Enrollment" row_data;
SELECT 'organizations|' || count(*) || '|' || md5(coalesce(string_agg(md5(to_jsonb(row_data)::text), '' ORDER BY md5(to_jsonb(row_data)::text)),'')) FROM public."Organization" row_data;
SELECT 'invoices|' || count(*) || '|' || md5(coalesce(string_agg(md5(to_jsonb(row_data)::text), '' ORDER BY md5(to_jsonb(row_data)::text)),'')) FROM public."Invoice" row_data;
SELECT 'payment-intents|' || count(*) || '|' || md5(coalesce(string_agg(md5(to_jsonb(row_data)::text), '' ORDER BY md5(to_jsonb(row_data)::text)),'')) FROM public."PaymentIntent" row_data;
SELECT 'payment-transactions|' || count(*) || '|' || md5(coalesce(string_agg(md5(to_jsonb(row_data)::text), '' ORDER BY md5(to_jsonb(row_data)::text)),'')) FROM public."PaymentTransaction" row_data;
SELECT 'crm-outbox|' || count(*) || '|' || md5(coalesce(string_agg(md5(to_jsonb(row_data)::text), '' ORDER BY md5(to_jsonb(row_data)::text)),'')) FROM public."CrmIntakeOutbox" row_data;
SELECT 'session-attendance|' || count(*) || '|' || md5(coalesce(string_agg(md5(to_jsonb(row_data)::text), '' ORDER BY md5(to_jsonb(row_data)::text)),'')) FROM public."CohortSessionAttendance" row_data;
SQL
}
# Schema metadata only: show the exact differing constraint definitions, not
# row values, fingerprints or connection data. This only runs after a failed
# comparison in the ephemeral CI database, and keeps the CI failure intact.
describe_constraints() {
  psql -X -A -t -F "$(printf '\t')" -v ON_ERROR_STOP=1 --dbname="$1" <<'SQL'
-- restore-diagnostic-schema-constraints
SELECT c.conrelid::regclass::text || '/' || c.conname,
       replace(replace(pg_get_constraintdef(c.oid,true), chr(10), ' '), chr(13), ' ')
FROM pg_catalog.pg_constraint c JOIN pg_catalog.pg_namespace n ON n.oid=c.connamespace
WHERE n.nspname='public'
ORDER BY c.conrelid::regclass::text,c.conname;
SQL
}

# Test the canonicalizer itself on this same PostgreSQL version. Only temporary
# schema, no application writes. Equivalent AND association must match, while
# changing AND to OR must remain distinguishable.
psql -X -A -t -v ON_ERROR_STOP=1 --dbname="$restore_db" >/dev/null <<'SQL'
-- restore-canonicalizer-regression
CREATE TEMP TABLE restore_check_semantics (a integer, b integer,
  CONSTRAINT nested CHECK (((a >= 0 AND a <= 1439) AND (b >= 0 AND b <= 1439))),
  CONSTRAINT flat CHECK (a >= 0 AND a <= 1439 AND b >= 0 AND b <= 1439),
  CONSTRAINT changed CHECK (a >= 0 AND a <= 1439 OR (b >= 0 AND b <= 1439)));
DO $$
DECLARE nested_def text; flat_def text; changed_def text;
BEGIN
  SELECT pg_get_constraintdef(oid,true) INTO STRICT nested_def FROM pg_constraint WHERE conrelid='pg_temp.restore_check_semantics'::regclass AND conname='nested';
  SELECT pg_get_constraintdef(oid,true) INTO STRICT flat_def FROM pg_constraint WHERE conrelid='pg_temp.restore_check_semantics'::regclass AND conname='flat';
  SELECT pg_get_constraintdef(oid,true) INTO STRICT changed_def FROM pg_constraint WHERE conrelid='pg_temp.restore_check_semantics'::regclass AND conname='changed';
  IF nested_def <> flat_def OR flat_def = changed_def THEN
    RAISE EXCEPTION 'Constraint deparser did not preserve the expected semantics';
  END IF;
END $$;
SQL
verify_snapshot "$source_db" > "$work/source.counts"
verify_snapshot "$restore_db" > "$work/restore.counts"
grep -Eq '^migrations\|[1-9][0-9]*$' "$work/source.counts"
# The preceding integration suite deliberately leaves synthetic users/courses.
# Prove this is a data restore, not only an empty schema exercise.
grep -Eq '^users\|[1-9][0-9]*\|' "$work/source.counts"
grep -Eq '^courses\|[1-9][0-9]*\|' "$work/source.counts"
cmp -s "$work/source.counts" "$work/restore.counts" || {
  echo 'Ephemeral backup restore failed aggregate/schema comparison.' >&2
  # Report fixed category names only, never raw values, counts or fingerprints.
  # This is diagnostic information, not a way to suppress a real mismatch.
  awk -F'|' 'NR == FNR { expected[$1] = $0; next }
    { if ($0 != expected[$1] && $1 ~ /^[a-z-]+$/) print "Mismatch category: " $1; delete expected[$1] }
    END { for (category in expected) if (category ~ /^[a-z-]+$/) print "Mismatch category: " category }
  ' "$work/source.counts" "$work/restore.counts" > "$work/mismatches"
  cat "$work/mismatches" >&2
  if grep -qx 'Mismatch category: constraints' "$work/mismatches"; then
    describe_constraints "$source_db" > "$work/source.constraints"
    describe_constraints "$restore_db" > "$work/restore.constraints"
    # This is checked-in database schema only; print at most ten differences.
    awk -F '\t' 'NR == FNR { expected[$1] = $2; next }
      { if ($2 != expected[$1] && ++shown <= 10) { print "Constraint schema mismatch: " $1; print "Source DDL: " expected[$1]; print "Restored DDL: " $2 }; delete expected[$1] }
      END { for (name in expected) if (++shown <= 10) print "Constraint missing from restore: " name }
    ' "$work/source.constraints" "$work/restore.constraints" >&2
  fi
  exit 1
}
echo 'Ephemeral PostgreSQL restore passed: migration, schema and critical row fingerprints match.'
