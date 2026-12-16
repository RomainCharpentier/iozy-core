-- V57__shared_activity.sql
-- The wall of the home page (owner, 2026-12-16): what my friends added, rated
-- or finished. Off by default, for everyone: a row here says the owner lets
-- accepted friends see it; no row means nobody does. owner_id is written by
-- hand (native SQL, see JdbcSharedActivity). No foreign key, like every
-- owner_id (see V25); deleting an account clears it (JdbcDonneesParProprietaire).
CREATE TABLE shared_activity (
    owner_id UUID PRIMARY KEY
);
