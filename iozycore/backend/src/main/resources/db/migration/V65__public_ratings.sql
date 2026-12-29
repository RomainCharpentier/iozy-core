-- V65__public_ratings.sql
-- The ratings on the public page (owner, 2026-12-29). Off by default, for
-- everyone: a row here says the owner lets any visitor see how they rate what
-- they own; no row means nobody does. No foreign key, like every owner_id (see
-- V25); deleting an account clears it (JdbcDonneesParProprietaire).
CREATE TABLE public_ratings (
    owner_id UUID PRIMARY KEY
);
