-- V66__dismissed_idea.sql
-- "Pas pour moi" on an idea of the home page (owner, 2026-12-29). By title:
-- an idea has no page in the catalog. No foreign key, like every owner_id (see
-- V25); deleting an account clears it (JdbcDonneesParProprietaire).
CREATE TABLE dismissed_idea (
    owner_id   UUID         NOT NULL,
    title      VARCHAR(500) NOT NULL,
    created_at TIMESTAMPTZ  NOT NULL DEFAULT now(),
    PRIMARY KEY (owner_id, title)
);
