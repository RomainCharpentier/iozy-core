-- V74__catalogue_check.sql
-- What the nightly check answered for each work of the catalogue, one bit per question (see CatalogueCheck):
-- a question that was answered yes and no longer is, is a work that got worse.
CREATE TABLE catalogue_check (
    entity_id UUID PRIMARY KEY REFERENCES entity (id) ON DELETE CASCADE,
    solid     INTEGER NOT NULL,
    reported  INTEGER NOT NULL DEFAULT 0
);
