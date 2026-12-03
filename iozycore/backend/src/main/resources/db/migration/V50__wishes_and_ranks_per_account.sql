-- V50__wishes_and_ranks_per_account.sql
-- Two uniqueness rules were written when the installation had one account
-- (V12, V21). They did not name the owner, so they counted for everyone at
-- once. The catalogue is shared: two accounts do want the same volume and do
-- rank the same work.
--
-- What went wrong before this migration (seen in IsolationParProprietaireTest):
--   - the second account to wish a work or a volume got a duplicate key error;
--   - the second account to rank a work wrote over the rank of the first one,
--     because the row was found by entity_id alone.
--
-- No row is deleted or merged here. The old rules were stricter than the new
-- ones, so the existing rows already respect them.

-- 1. Wishes: one per account and per work, one per account and per volume.
DROP INDEX wishlist_entry_unique_tome;
DROP INDEX wishlist_entry_unique_oeuvre;

CREATE UNIQUE INDEX wishlist_entry_unique_tome
    ON wishlist_entry (owner_id, entity_id, variant_id)
    WHERE variant_id IS NOT NULL;

CREATE UNIQUE INDEX wishlist_entry_unique_oeuvre
    ON wishlist_entry (owner_id, entity_id)
    WHERE variant_id IS NULL;

-- 2. General rank: one per account and per work.
--    The primary key was entity_id alone. The row gets its own id, like the
--    other private tables (followed_work, work_collector_status), and the rule
--    "one rank per work" becomes "one rank per work and per account".
ALTER TABLE entity_rank ADD COLUMN id UUID;
UPDATE entity_rank SET id = gen_random_uuid();
ALTER TABLE entity_rank ALTER COLUMN id SET NOT NULL;

ALTER TABLE entity_rank DROP CONSTRAINT entity_rank_pkey;
ALTER TABLE entity_rank ADD CONSTRAINT entity_rank_pkey PRIMARY KEY (id);

CREATE UNIQUE INDEX entity_rank_one_per_work ON entity_rank (entity_id, owner_id);
