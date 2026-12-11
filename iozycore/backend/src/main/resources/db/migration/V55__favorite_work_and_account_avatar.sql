-- V55__favorite_work_and_account_avatar.sql
-- The profile is the public page (owner, 2026-12-11): a photo and favorite
-- works. Both private to an account, written by hand in native SQL with the
-- owner named in each query (like private_profile, V53). No foreign key on
-- owner_id (see V25); deleting an account clears both
-- (JdbcDonneesParProprietaire). A favorite goes with its work (CASCADE).
CREATE TABLE favorite_work (
    owner_id    UUID NOT NULL,
    entity_id   UUID NOT NULL REFERENCES entity(id) ON DELETE CASCADE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (owner_id, entity_id)
);

-- The photo, already cropped square and encoded again as JPEG by the server:
-- never the bytes the browser sent.
CREATE TABLE account_avatar (
    owner_id    UUID PRIMARY KEY,
    image       BYTEA NOT NULL,
    updated_at  TIMESTAMPTZ NOT NULL
);
