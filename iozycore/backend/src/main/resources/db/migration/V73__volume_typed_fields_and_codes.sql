-- V73__volume_typed_fields_and_codes.sql
-- The attributes of a volume typed by hand: a source never writes over them
-- (same rule as entity.manual_attribute_keys, V32).
ALTER TABLE variant
    ADD COLUMN manual_attribute_keys JSONB NOT NULL DEFAULT '[]'::jsonb;

-- A volume and a work keep their barcode: a scan looks here before asking a source.
CREATE INDEX variant_barcode ON variant ((attributes ->> 'barcode')) WHERE (attributes ->> 'barcode') IS NOT NULL;
CREATE INDEX entity_barcode ON entity ((attributes ->> 'barcode')) WHERE (attributes ->> 'barcode') IS NOT NULL;
