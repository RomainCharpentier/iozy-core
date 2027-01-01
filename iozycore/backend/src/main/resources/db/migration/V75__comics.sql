-- V75__comics.sql
-- Comics, the fifth universe. A category somebody already created under this code stays theirs, and becomes it.
INSERT INTO entity_type (id, code, label, schema) VALUES
    ('00000000-0000-0000-0000-000000000005', 'COMIC', 'BD',
        '{"customFieldKeys": ["author", "publisher"], "allowedExperienceTypes": ["READ", "IN_PROGRESS", "ABANDONED"]}')
ON CONFLICT DO NOTHING;
