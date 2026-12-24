#!/bin/sh
# Restores a backup made by backup.sh into the running `postgres` service.
#
#   docker compose -f docker-compose.nas.yml stop iozycore-api
#   docker compose -f docker-compose.nas.yml run --rm --no-deps \
#       --entrypoint sh -e BACKUP_FILE=/backups/iozycore_YYYYMMDD_HHMMSS.sql.gz \
#       backup /scripts/restore.sh
#   docker compose -f docker-compose.nas.yml start iozycore-api
#
# `--entrypoint sh` is needed: the service's own entrypoint is the nightly loop.
#
# The dump goes into a NEW database, which then takes the name of the current
# one. Replaying it over the current one failed after a migration: the tables
# that the dump does not know hold on to the old ones. The replaced database is
# kept under another name, so a restore can be undone.
# ON_ERROR_STOP makes psql stop at the first error: the names are only swapped
# after a complete restore.

set -eu

: "${BACKUP_FILE:?set BACKUP_FILE to the backup to restore}"
[ -f "$BACKUP_FILE" ] || { echo "No such file: $BACKUP_FILE" >&2; exit 1; }
gzip -t "$BACKUP_FILE"

STAMP="$(date +%Y%m%d_%H%M%S)"
NEW="${PGDATABASE}_restore_$STAMP"
OLD="${PGDATABASE}_replaced_$STAMP"

createdb --template=template0 "$NEW"
gzip -dc "$BACKUP_FILE" | psql -v ON_ERROR_STOP=1 --single-transaction -q -o /dev/null -d "$NEW"

# Both or none. It is refused while the API is connected: stop it first.
psql -v ON_ERROR_STOP=1 --single-transaction -q -d postgres \
    -c "alter database \"$PGDATABASE\" rename to \"$OLD\"" \
    -c "alter database \"$NEW\" rename to \"$PGDATABASE\""

echo "Restored from $BACKUP_FILE. The replaced database is kept as $OLD"
