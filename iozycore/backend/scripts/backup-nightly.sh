#!/bin/sh
# Keeps the `backup` service alive: one backup at start-up when the last good
# one is older than a day, then one every night at BACKUP_HOUR (server time).
#
# It polls once a minute instead of computing a sleep: a clock change or a
# paused container cannot make it miss the night.

set -u

BACKUP_DIR="${BACKUP_DIR:-/backups}"
BACKUP_HOUR="${BACKUP_HOUR:-04}"
SCRIPT_DIR="$(dirname "$0")"
LAST_DAY=""

mkdir -p "$BACKUP_DIR"

# Start-up catch-up: a NAS that was off at 4 am still gets its backup.
if [ -z "$(find "$BACKUP_DIR" -name LAST_SUCCESS -mmin -1440 2>/dev/null)" ]; then
    sh "$SCRIPT_DIR/backup.sh" || echo "Start-up backup failed, will retry tonight" >&2
    LAST_DAY="$(date +%Y%m%d)"
fi

while true; do
    sleep 60
    TODAY="$(date +%Y%m%d)"
    if [ "$(date +%H)" = "$BACKUP_HOUR" ] && [ "$TODAY" != "$LAST_DAY" ]; then
        LAST_DAY="$TODAY"
        sh "$SCRIPT_DIR/backup.sh" || echo "Nightly backup failed" >&2
    fi
done
