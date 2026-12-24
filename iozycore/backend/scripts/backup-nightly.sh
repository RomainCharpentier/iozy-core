#!/bin/sh
# Keeps the `backup` service alive: one backup at start-up when the last good
# one is older than a day, then one every night at BACKUP_HOUR (server time),
# and one each time the API asks before it migrates the database.
#
# It polls every 5 seconds instead of computing a sleep: a clock change or a
# paused container cannot make it miss the night.

set -u

BACKUP_DIR="${BACKUP_DIR:-/backups}"
BACKUP_HOUR="${BACKUP_HOUR:-04}"
SCRIPT_DIR="$(dirname "$0")"
LAST_DAY=""

mkdir -p "$BACKUP_DIR"

# An API with pending migrations holds this advisory lock until BEFORE_MIGRATION
# changes (see BackupBeforeMigration.java, which has the same two numbers).
migration_waits() {
    [ "$(psql -XAtc "select 1 from pg_locks where locktype = 'advisory' and classid = 246 and objid = 1 and granted limit 1" 2>/dev/null)" = 1 ]
}

# One file per schema version: a migration that fails in a loop writes the same
# file again instead of filling the disk.
backup_before_migration() {
    VERSION="$(psql -XAtc "select version from flyway_schema_history where success and version is not null order by installed_rank desc limit 1")" || return 1
    STAMP="before_migration_from_v$VERSION" sh "$SCRIPT_DIR/backup.sh" || return 1
    echo "iozycore_before_migration_from_v$VERSION.sql.gz $(date -u +%Y-%m-%dT%H:%M:%SZ)" > "$BACKUP_DIR/BEFORE_MIGRATION"
}

# Start-up catch-up: a NAS that was off at 4 am still gets its backup.
if [ -z "$(find "$BACKUP_DIR" -name LAST_SUCCESS -mmin -1440 2>/dev/null)" ]; then
    sh "$SCRIPT_DIR/backup.sh" || echo "Start-up backup failed, will retry tonight" >&2
    LAST_DAY="$(date +%Y%m%d)"
fi

while true; do
    sleep 5
    if migration_waits; then
        backup_before_migration || echo "Backup before migration failed, the API does not migrate" >&2
    fi
    TODAY="$(date +%Y%m%d)"
    if [ "$(date +%H)" = "$BACKUP_HOUR" ] && [ "$TODAY" != "$LAST_DAY" ]; then
        LAST_DAY="$TODAY"
        sh "$SCRIPT_DIR/backup.sh" || echo "Nightly backup failed" >&2
    fi
done
