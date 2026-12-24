-- V61__learned_barcode.sql
-- What an account said a barcode is (N-08): no open source knows the codes of
-- games, so the installation learns them. Shared catalogue data: every account
-- reads it, no owner_id. A UPC-A is stored as its EAN-13 (leading zero).
CREATE TABLE learned_barcode (
    code        VARCHAR(13) PRIMARY KEY,
    entity_id   UUID NOT NULL REFERENCES entity(id) ON DELETE CASCADE,
    -- The precise volume, when it is known.
    variant_id  UUID REFERENCES variant(id) ON DELETE CASCADE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    -- Null once the account is gone: the code stays known.
    learned_by  UUID REFERENCES app_user(id) ON DELETE SET NULL
);

CREATE INDEX learned_barcode_entity ON learned_barcode (entity_id);
