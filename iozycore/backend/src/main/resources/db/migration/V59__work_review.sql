-- V59__work_review.sql
-- A work typed by hand, until a language model or an administrator says it is right.
-- A line here means "to check": it goes away once the work is confirmed.
CREATE TABLE work_review (
    entity_id  UUID PRIMARY KEY REFERENCES entity (id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL,
    -- When the model was last asked; null = not yet.
    asked_at   TIMESTAMPTZ,
    -- Why the model doubts; null = it has not answered.
    doubt      VARCHAR(300)
);
