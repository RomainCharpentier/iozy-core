-- V72__account_sorting.sql
-- The arrival of a new account: true while the covers are being sorted, so
-- the home page opens them again after a break. NULL: never started.
ALTER TABLE account_preferences
    ADD COLUMN sorting BOOLEAN;
