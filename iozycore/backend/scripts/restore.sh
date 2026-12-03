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
# The dump carries `--clean --if-exists`: it drops each table before creating
# it again, so it can be replayed on a database that already has data.
# ON_ERROR_STOP makes psql stop at the first error instead of finishing a
# half restore.

set -eu

: "${BACKUP_FILE:?set BACKUP_FILE to the backup to restore}"
[ -f "$BACKUP_FILE" ] || { echo "No such file: $BACKUP_FILE" >&2; exit 1; }
gzip -t "$BACKUP_FILE"

gzip -dc "$BACKUP_FILE" | psql -v ON_ERROR_STOP=1 --single-transaction -q -o /dev/null

echo "Restored from $BACKUP_FILE"
