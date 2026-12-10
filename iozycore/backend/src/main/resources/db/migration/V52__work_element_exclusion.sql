-- V52__work_element_exclusion.sql
-- "Pas ce tome" (Mes manques): one element of a work the collector does not
-- want - a volume, an expansion, a game of the licence. It stays listed on the
-- page of the work, but it is no longer counted as missing, so it leaves the
-- list of what to buy. Private to each account (owner_id is the @TenantId
-- column), and it goes with its work (CASCADE).
-- The label is kept as it was read: a derived element (an expansion read on
-- BGG) has no row of its own to read it from later.
CREATE TABLE work_element_exclusion (
    id           UUID PRIMARY KEY,
    entity_id    UUID NOT NULL REFERENCES entity(id) ON DELETE CASCADE,
    owner_id     UUID NOT NULL,
    element_key  VARCHAR(120) NOT NULL,
    label        VARCHAR(300) NOT NULL,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT work_element_exclusion_one_per_element UNIQUE (entity_id, owner_id, element_key)
);
