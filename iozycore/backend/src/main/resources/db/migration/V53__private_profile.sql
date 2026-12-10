-- V53__private_profile.sql
-- The public page of an account, at /u/<pseudo> (owner, 2026-12-10): open by
-- default, for every account, the existing ones too. A row here says the
-- owner closed it; no row means public. owner_id is written by hand (native
-- SQL, see JdbcProfileVisibility). No foreign key, like every owner_id (see
-- V25); deleting an account clears it (JdbcDonneesParProprietaire).
CREATE TABLE private_profile (
    owner_id UUID PRIMARY KEY
);
