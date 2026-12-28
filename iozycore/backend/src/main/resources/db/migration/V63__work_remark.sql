-- V63__work_remark.sql
-- "Mes remarques" belong to the account that writes them. Until now they were
-- the attribute `note` of the shared work: every account read them and could
-- write over them. One row per account and per work; it goes with its work.
CREATE TABLE work_remark (
    entity_id   UUID NOT NULL REFERENCES entity(id) ON DELETE CASCADE,
    owner_id    UUID NOT NULL,
    body        TEXT NOT NULL,
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (entity_id, owner_id)
);

-- The remarks already written have no author: they go to the oldest administrator.
-- Without one, they stay where they are: nothing is lost.
INSERT INTO work_remark (entity_id, owner_id, body)
SELECT e.id, a.id, btrim(e.attributes ->> 'note')
FROM entity e
CROSS JOIN (SELECT id FROM app_user WHERE is_admin ORDER BY created_at, id LIMIT 1) a
WHERE btrim(coalesce(e.attributes ->> 'note', '')) <> '';

UPDATE entity SET attributes = attributes - 'note',
                  manual_attribute_keys = manual_attribute_keys - 'note'
WHERE jsonb_exists(attributes, 'note')
  AND EXISTS (SELECT 1 FROM app_user WHERE is_admin);
