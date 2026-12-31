-- V68__release_reminder.sql
-- "Rappel de sortie": a browser that asked to be told the day a volume comes
-- out. One row per browser: the permission belongs to it, not to the account.
-- No foreign key, like every owner_id (see V25); deleting an account clears it
-- (JdbcDonneesParProprietaire).
CREATE TABLE release_reminder (
    endpoint  TEXT PRIMARY KEY,
    owner_id  UUID NOT NULL,
    last_sent DATE
);

CREATE INDEX release_reminder_owner ON release_reminder (owner_id);

-- The key pair that signs the messages of this installation (VAPID), drawn at
-- the first use. A new pair would cut every browser already registered.
CREATE TABLE push_key (
    id          SMALLINT PRIMARY KEY CHECK (id = 1),
    public_key  TEXT NOT NULL,
    private_key TEXT NOT NULL
);
