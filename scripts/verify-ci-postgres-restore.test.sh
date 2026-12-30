#!/bin/sh
# Test fail-closed orchestration with fake CLI executables only. The real
# PostgreSQL round-trip is exercised separately by the isolated CI service.
set -eu
script=${1:-$(dirname "$0")/verify-ci-postgres-restore.sh}
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
mkdir "$work/bin"
cat > "$work/bin/pg-mock" <<'MOCK'
#!/bin/sh
set -eu
name=${0##*/}
wire=${WIRE_LOG:?}
[ "${PGHOST:-}" = /var/run/postgresql ] && [ "${PGUSER:-}" = luminol ]
[ -z "${PGHOSTADDR+x}${PGDATABASE+x}${PGPASSWORD+x}${PGSERVICE+x}" ]
printf '%s %s\n' "$name" "$*" >> "$wire"
case "$name" in
  createdb) [ "${MOCK_CREATE_FAIL:-0}" != 1 ];;
  pg_dump)
    for arg in "$@"; do case "$arg" in --file=*) printf 'synthetic fixture' > "${arg#--file=}";; esac; done;;
  pg_restore) for arg in "$@"; do case "$arg" in *.dump) test -s "$arg";; esac; done;;
  psql)
    sql=$(cat)
    if printf '%s' "$sql" | grep -q restore-canonicalizer-regression; then
      [ "${MOCK_CANONICALIZER_FAIL:-0}" != 1 ]
      exit
    fi
    if printf '%s' "$sql" | grep -q restore-diagnostic-schema-constraints; then
      case "$*" in *luminol_restore_drill*) printf 'Fixture/check_positive\tCHECK (value > 1)\n';; *) printf 'Fixture/check_positive\tCHECK (value > 0)\n';; esac
      exit 0
    fi
    case "${MOCK_CONSTRAINT_MISMATCH:-0}:$*" in 1:*luminol_restore_drill*) printf '%s\n' 'constraints|13';; *) printf '%s\n' 'constraints|12';; esac
    printf '%s\n' 'tables|8' 'indexes|13' 'migrations|62' 'users|3|synthetic' 'courses|1|synthetic' 'cohorts|1' 'enrollments|1' 'enquiries|1' 'notifications|1'
    if [ "${MOCK_MISMATCH:-0}" = 1 ]; then
      case "$*" in *luminol_restore_drill*) printf '%s\n' 'columns|24|different-synthetic-fingerprint';; *) printf '%s\n' 'columns|24|source-synthetic-fingerprint';; esac
    else
      printf '%s\n' 'columns|24|source-synthetic-fingerprint'
    fi;;
  dropdb) :;;
  *) exit 44;;
esac
MOCK
chmod +x "$work/bin/pg-mock"
for cmd in createdb pg_dump pg_restore psql dropdb; do ln -s pg-mock "$work/bin/$cmd"; done
export PATH="$work/bin:$PATH" WIRE_LOG="$work/wire.log" POSTGRES_DB=luminol POSTGRES_USER=luminol
: > "$WIRE_LOG"
if LUMINOL_CI_RESTORE=0 sh "$script" > "$work/guard.out" 2>&1; then echo 'guard accepted non-CI' >&2; exit 1; fi
[ ! -s "$WIRE_LOG" ]
if LUMINOL_CI_RESTORE=1 POSTGRES_DB=other sh "$script" > "$work/wrong-db.out" 2>&1; then echo 'guard accepted non-fixture database' >&2; exit 1; fi
[ ! -s "$WIRE_LOG" ]
LUMINOL_CI_RESTORE=1 PGHOSTADDR=192.0.2.1 PGDATABASE=not_fixture PGPASSWORD=fixture PGSERVICE=not_fixture sh "$script" > "$work/success.out"
grep -q 'restore passed' "$work/success.out"
grep -q '^pg_dump .* luminol$' "$WIRE_LOG"
grep -q '^pg_restore .*--dbname=luminol_restore_drill ' "$WIRE_LOG"
grep -q '^dropdb --if-exists luminol_restore_drill$' "$WIRE_LOG"
: > "$WIRE_LOG"
if LUMINOL_CI_RESTORE=1 MOCK_MISMATCH=1 sh "$script" > "$work/mismatch.out" 2>&1; then echo 'restore mismatch accepted' >&2; exit 1; fi
grep -q 'aggregate/schema comparison' "$work/mismatch.out"
grep -q '^Mismatch category: columns$' "$work/mismatch.out"
if grep -q 'synthetic-fingerprint' "$work/mismatch.out"; then echo 'mismatch leaked a fingerprint' >&2; exit 1; fi
grep -q '^dropdb --if-exists luminol_restore_drill$' "$WIRE_LOG"
: > "$WIRE_LOG"
if LUMINOL_CI_RESTORE=1 MOCK_CONSTRAINT_MISMATCH=1 sh "$script" > "$work/constraint.out" 2>&1; then echo 'constraint mismatch accepted' >&2; exit 1; fi
grep -q '^Mismatch category: constraints$' "$work/constraint.out"
grep -q '^Constraint schema mismatch: Fixture/check_positive$' "$work/constraint.out"
grep -q '^Source DDL: CHECK (value > 0)$' "$work/constraint.out"
grep -q '^Restored DDL: CHECK (value > 1)$' "$work/constraint.out"
: > "$WIRE_LOG"
if LUMINOL_CI_RESTORE=1 MOCK_CANONICALIZER_FAIL=1 sh "$script" > "$work/canonicalizer.out" 2>&1; then echo 'canonicalizer failure accepted' >&2; exit 1; fi
grep -q '^dropdb --if-exists luminol_restore_drill$' "$WIRE_LOG"
: > "$WIRE_LOG"
if LUMINOL_CI_RESTORE=1 MOCK_CREATE_FAIL=1 sh "$script" > "$work/existing.out" 2>&1; then echo 'create failure accepted' >&2; exit 1; fi
if grep -q '^dropdb' "$WIRE_LOG"; then echo 'attempted to delete pre-existing database' >&2; exit 1; fi
printf 'PASS: non-CI, wrong database, round-trip orchestration, mismatch, schema diagnostic, canonicalizer failure and pre-existing DB guards (mock only).\n'
