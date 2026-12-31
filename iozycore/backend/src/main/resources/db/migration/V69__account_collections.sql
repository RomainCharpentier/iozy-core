-- V69__account_collections.sql
-- What a person said they collect when they arrived: the codes of the
-- categories, separated by commas. NULL: never asked. Empty: asked, and
-- nothing chosen.
ALTER TABLE account_preferences
    ADD COLUMN collections TEXT;
