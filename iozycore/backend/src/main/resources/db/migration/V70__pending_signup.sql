-- V70__pending_signup.sql
-- An account asked for, whose address is not confirmed yet: it becomes an
-- account when the link sent by e-mail is opened. Only the hash of the secret
-- is kept: reading this table does not let anyone in.
CREATE TABLE pending_signup (
    token_hash     CHAR(64) PRIMARY KEY,
    email          VARCHAR(320) NOT NULL,
    password_hash  VARCHAR(255) NOT NULL,
    pseudo         VARCHAR(24) NOT NULL,
    expires_at     TIMESTAMPTZ NOT NULL
);

CREATE INDEX pending_signup_email ON pending_signup (email);
