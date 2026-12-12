-- V56__friendship.sql
-- Friends (owner, 2026-12-12): one account asks, the other accepts. One row per
-- pair: owner_id asked friend_id; accepted_at stays null while the request
-- waits. Native SQL with both accounts named in each query (like favorite_work,
-- V55). Deleting an account clears the rows it asked (JdbcDonneesParProprietaire)
-- and, by the foreign key, the rows it was asked.
CREATE TABLE friendship (
    owner_id    UUID NOT NULL,
    friend_id   UUID NOT NULL REFERENCES app_user(id) ON DELETE CASCADE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    accepted_at TIMESTAMPTZ,
    PRIMARY KEY (owner_id, friend_id),
    CHECK (owner_id <> friend_id)
);

CREATE INDEX friendship_friend ON friendship (friend_id);

-- One link per pair, whoever asked: two crossed requests make one, not two.
CREATE UNIQUE INDEX friendship_pair ON friendship (LEAST(owner_id, friend_id), GREATEST(owner_id, friend_id));
