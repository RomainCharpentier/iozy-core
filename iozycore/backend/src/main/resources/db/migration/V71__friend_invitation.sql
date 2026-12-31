-- V71__friend_invitation.sql
-- A link that makes its author and whoever uses it friends (owner, 2026-12-31).
-- Any account can make one. It creates an account under the rules of the
-- others: open sign-up, or a link of an administrator.
ALTER TABLE invitation ADD COLUMN friend BOOLEAN NOT NULL DEFAULT FALSE;

-- The friend link a sign-up came with, used when the address is confirmed. No
-- foreign key: used or expired meanwhile, the account is created all the same.
ALTER TABLE pending_signup ADD COLUMN friend_invitation CHAR(64);
