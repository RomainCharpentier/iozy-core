#!/bin/sh
# Load the test data (scripts/jdd.sql) into the LOCAL dev database.
# The dev stack must run: docker compose up --build (in backend/).
# Safe to run again: it first removes what the previous run added.

set -eu
cd "$(dirname "$0")/.."

docker compose exec -T postgres sh -c 'psql -q -X -U "$POSTGRES_USER" -d "$POSTGRES_DB"' < scripts/jdd.sql
echo "Test accounts: <pseudo>@jdd.test, password jdd-mot-de-passe"
