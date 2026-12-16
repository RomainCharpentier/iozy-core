-- V60__gift_reservation.sql
-- A friend says "I give this one" on a wish (A-12, 2026-12-16): one row per
-- wish, so two friends never give the same thing. The row goes with the wish
-- (bought, dropped or received) and with the account of the giver. Native SQL:
-- the giver and the owner of the wish are two accounts. The owner is never
-- told: no query reads this table in the name of the owner of the wish.
CREATE TABLE gift_reservation (
    wish_id     UUID PRIMARY KEY REFERENCES wishlist_entry(id) ON DELETE CASCADE,
    giver_id    UUID NOT NULL REFERENCES app_user(id) ON DELETE CASCADE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX gift_reservation_giver ON gift_reservation (giver_id);
