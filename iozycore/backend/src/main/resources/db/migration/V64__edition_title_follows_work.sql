-- V64__edition_title_follows_work.sql
-- A renamed work left its old title on its reference editions, so a new work
-- with that old title received them. The title now follows (EntityService.rename);
-- this brings back in line the editions of the works renamed before. An edition
-- whose new title is already taken keeps the old one: (title, name) is unique.
UPDATE manga_edition m SET series_title = c.title
FROM (SELECT DISTINCT ON (lower(e.title), lower(x.edition_name)) x.id, e.title
      FROM manga_edition x JOIN entity e ON e.id = x.entity_id
      WHERE lower(x.series_title) <> lower(e.title)
      ORDER BY lower(e.title), lower(x.edition_name), x.created_at, x.id) c
WHERE m.id = c.id
  AND NOT EXISTS (SELECT 1 FROM manga_edition o
                  WHERE lower(o.series_title) = lower(c.title) AND lower(o.edition_name) = lower(m.edition_name));
