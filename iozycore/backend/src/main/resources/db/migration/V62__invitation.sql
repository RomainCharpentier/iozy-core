-- V62__invitation.sql
-- An invitation link for one person (A-02, 2026-12-24): one row per waiting
-- link, removed when it is used. Only the hash of its secret is kept: reading
-- this table does not let anyone in. It goes with the administrator who made it.
CREATE TABLE invitation (
    token_hash  CHAR(64) PRIMARY KEY,
    created_by  UUID NOT NULL REFERENCES app_user(id) ON DELETE CASCADE,
    expires_at  TIMESTAMPTZ NOT NULL
);

CREATE INDEX invitation_created_by ON invitation (created_by);
