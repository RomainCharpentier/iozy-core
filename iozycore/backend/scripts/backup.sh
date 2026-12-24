#!/bin/sh
# One backup of the IozyCore database: a gzipped pg_dump, then the cleanup of
# old files, then the date of the last success.
#
# It runs inside the `backup` service of docker-compose.nas.yml (the postgres
# image, so pg_dump always matches the server). It reads the usual libpq
# variables: PGHOST, PGUSER, PGPASSWORD, PGDATABASE.
#
# The dump is written under a temporary name and renamed at the end, so a
# crash never leaves a half file that looks like a backup. LAST_SUCCESS is
# written only after the rename: its date is the proof that a good file exists.

set -eu

BACKUP_DIR="${BACKUP_DIR:-/backups}"
KEEP_DAYS="${KEEP_DAYS:-30}"
# backup-nightly.sh sets STAMP for a backup made before a migration.
STAMP="${STAMP:-$(date +%Y%m%d_%H%M%S)}"
FINAL="$BACKUP_DIR/iozycore_${STAMP}.sql.gz"
TMP="$FINAL.part"

mkdir -p "$BACKUP_DIR"

# `set -o pipefail` does not exist in every sh: check pg_dump's own status.
if ! pg_dump --no-owner --clean --if-exists | gzip > "$TMP"; then
    rm -f "$TMP"
    echo "Backup FAILED" >&2
    exit 1
fi
if ! gzip -t "$TMP"; then
    rm -f "$TMP"
    echo "Backup FAILED: the file is not a valid gzip" >&2
    exit 1
fi
# A dump that lost its end (pg_dump died inside the pipe) has no final marker.
# Recent pg_dump versions add a `\unrestrict` line after it: look at the last 10.
if ! gzip -dc "$TMP" | tail -n 10 | grep -q "PostgreSQL database dump complete"; then
    rm -f "$TMP"
    echo "Backup FAILED: the dump is cut short" >&2
    exit 1
fi

mv "$TMP" "$FINAL"
find "$BACKUP_DIR" -name "iozycore_*.sql.gz" -mtime +"$KEEP_DAYS" -delete
date -u +%Y-%m-%dT%H:%M:%SZ > "$BACKUP_DIR/LAST_SUCCESS"

echo "Backup done: $FINAL"
