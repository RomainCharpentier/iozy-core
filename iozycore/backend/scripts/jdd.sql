-- Test data around the first administrator ("Romain"), for a LOCAL database only.
-- Run it with scripts/jdd.sh.
--
-- It only ADDS: the administrator's own works, wishes and settings are never touched.
-- Everything it writes can be found again, so a second run first removes the
-- previous one:
--   - test accounts have ids 'dddddddd-0000-4000-8000-...' and emails @jdd.test;
--   - test works have ids 'dddddddd-0000-4000-a000-...' (editions b000, volumes 9xxx);
--   - the administrator's test rows hang on a test work, a test account or a
--     test tier list (c000), so they go with them.
-- All test accounts share the password: jdd-mot-de-passe
--
-- Written straight into the tables (no API): it needs no password of the
-- administrator. A migration that renames a column makes it fail at once, in
-- one transaction, so nothing is half written.

\set ON_ERROR_STOP on
BEGIN;

-- A stable pseudo-random number in 0..99, so two runs give the same data.
CREATE FUNCTION pg_temp.h(text) RETURNS int LANGUAGE sql IMMUTABLE
    AS $$ SELECT ((hashtext($1)::bigint % 100) + 100)::int % 100 $$;

CREATE TEMP TABLE jdd_admin ON COMMIT DROP AS
    SELECT id FROM app_user WHERE is_admin ORDER BY created_at LIMIT 1;

-- Guard: a real installation has other accounts. Refuse to run there.
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM jdd_admin) THEN
        RAISE EXCEPTION 'Aucun compte administrateur : crée d''abord ton compte dans l''app.';
    END IF;
    IF EXISTS (SELECT 1 FROM app_user
               WHERE id NOT IN (SELECT id FROM jdd_admin) AND id::text NOT LIKE 'dddddddd-%') THEN
        RAISE EXCEPTION 'Cette base a d''autres comptes que l''administrateur : le jeu de données ne tourne que sur une base locale.';
    END IF;
END $$;

-- ---------------------------------------------------------------- cleanup
DO $$
DECLARE t text;
BEGIN
    FOREACH t IN ARRAY ARRAY['tier_list_item', 'tier_list', 'ownership', 'experience', 'wishlist_entry',
            'entity_rank', 'followed_edition', 'followed_work', 'collector_preferences', 'share_settings',
            'share_pin', 'gift_link', 'purchase_analysis', 'market_price_observation', 'work_collector_status',
            'work_element_exclusion', 'calendar_subscription', 'purchase_budget', 'account_preferences',
            'ai_response_cache', 'private_profile', 'shared_activity', 'favorite_work', 'account_avatar',
            'friendship'] LOOP
        EXECUTE format('DELETE FROM %I WHERE owner_id::text LIKE ''dddddddd-%%''', t);
    END LOOP;
END $$;

CREATE TEMP TABLE jdd_old_work ON COMMIT DROP AS
    SELECT id FROM entity WHERE id::text LIKE 'dddddddd-%';
DELETE FROM tier_list WHERE id::text LIKE 'dddddddd-%';
DELETE FROM market_price_observation WHERE manga_edition_id IN
    (SELECT id FROM manga_edition WHERE entity_id IN (SELECT id FROM jdd_old_work));
DELETE FROM ownership WHERE entity_id IN (SELECT id FROM jdd_old_work);
DELETE FROM experience WHERE entity_id IN (SELECT id FROM jdd_old_work);
DELETE FROM wishlist_entry WHERE entity_id IN (SELECT id FROM jdd_old_work);
DELETE FROM followed_work WHERE entity_id IN (SELECT id FROM jdd_old_work);
DELETE FROM followed_edition WHERE entity_id IN (SELECT id FROM jdd_old_work);
DELETE FROM relationship WHERE source_entity_id IN (SELECT id FROM jdd_old_work)
                            OR target_entity_id IN (SELECT id FROM jdd_old_work);
DELETE FROM variant WHERE entity_id IN (SELECT id FROM jdd_old_work);
DELETE FROM manga_edition WHERE entity_id IN (SELECT id FROM jdd_old_work);
DELETE FROM entity WHERE id IN (SELECT id FROM jdd_old_work);
DELETE FROM app_user WHERE id::text LIKE 'dddddddd-%';

-- ---------------------------------------------------------------- people
-- n = 0 is the administrator. density = % of the test works a person owns.
CREATE TEMP TABLE jdd_people ON COMMIT DROP AS
SELECT p.n,
       CASE WHEN p.n = 0 THEN (SELECT id FROM jdd_admin)
            ELSE ('dddddddd-0000-4000-8000-' || lpad(p.n::text, 12, '0'))::uuid END AS id,
       p.pseudo, p.density, p.shares, p.joined_days
FROM (VALUES
    (0, 'Romain',  50, false, 0),
    (1, 'Camille', 45, true,  170),
    (2, 'Lucas',   35, true,  150),
    (3, 'Ines',    30, true,  120),
    (4, 'Theo',    40, true,  100),
    (5, 'Sarah',   25, false, 40),
    (6, 'Hugo',    20, false, 30),
    (7, 'Manon',   30, false, 90),
    (8, 'Nathan',  20, true,  60)
) AS p(n, pseudo, density, shares, joined_days);

INSERT INTO app_user (id, email, password_hash, pseudo, created_at, is_admin)
SELECT id, lower(pseudo) || '@jdd.test',
       '$2a$10$FLUxqdmKqmGPedd820WSouyhnBkrxdLjSP6z.ATswGRj9FdB8PUZG',
       pseudo, now() - joined_days * interval '1 day', false
FROM jdd_people WHERE n > 0;

-- ---------------------------------------------------------------- works
CREATE TEMP TABLE jdd_work ON COMMIT DROP AS
SELECT w.*,
       ('dddddddd-0000-4000-a000-' || lpad(w.n::text, 12, '0'))::uuid AS id,
       CASE WHEN w.kind = 'MANGA' AND w.edition IS NOT NULL
            THEN ('dddddddd-0000-4000-b000-' || lpad(w.n::text, 12, '0'))::uuid END AS edition_id,
       CASE w.kind WHEN 'MANGA' THEN '00000000-0000-0000-0000-000000000001'::uuid
                   WHEN 'VIDEO_GAME' THEN '00000000-0000-0000-0000-000000000002'::uuid
                   ELSE '00000000-0000-0000-0000-000000000003'::uuid END AS type_id
FROM (VALUES
    -- n, kind, title, author, year, status, total, edition, price, extra, manual
    (1,  'MANGA', 'Naruto', 'Masashi Kishimoto', '1999', 'FINISHED', 72, 'Kana', 6.95, NULL::jsonb, false),
    (2,  'MANGA', 'Death Note', 'Tsugumi Ohba, Takeshi Obata', '2003', 'FINISHED', 12, 'Kana', 6.95, NULL, false),
    (3,  'MANGA', 'Fullmetal Alchemist', 'Hiromu Arakawa', '2001', 'FINISHED', 27, 'Kurokawa', 6.95, NULL, false),
    (4,  'MANGA', 'Hunter x Hunter', 'Yoshihiro Togashi', '1998', 'RELEASING', 38, 'Kana', 6.95, NULL, false),
    (5,  'MANGA', 'Dragon Ball', 'Akira Toriyama', '1984', 'FINISHED', 42, 'Glénat', 6.90, NULL, false),
    (6,  'MANGA', 'Akira', 'Katsuhiro Otomo', '1982', 'FINISHED', 6, 'Glénat', 15.95, NULL, false),
    (7,  'MANGA', 'Blame!', 'Tsutomu Nihei', '1997', 'FINISHED', 10, 'Glénat', 7.60, NULL, false),
    (8,  'MANGA', 'Dorohedoro', 'Q Hayashida', '2000', 'FINISHED', 23, 'Soleil', 7.99, NULL, false),
    (9,  'MANGA', 'Chainsaw Man', 'Tatsuki Fujimoto', '2018', 'RELEASING', 20, 'Kazé', 7.20, NULL, false),
    (10, 'MANGA', 'Jujutsu Kaisen', 'Gege Akutami', '2018', 'FINISHED', 30, 'Ki-oon', 7.10, NULL, false),
    (11, 'MANGA', 'Spy x Family', 'Tatsuya Endo', '2019', 'RELEASING', 14, 'Kurokawa', 7.20, NULL, false),
    (12, 'MANGA', 'Frieren', 'Kanehito Yamada, Tsukasa Abe', '2020', 'RELEASING', 14, 'Ki-oon', 7.10, NULL, false),
    (13, 'MANGA', 'Dandadan', 'Yukinobu Tatsu', '2021', 'RELEASING', 18, 'Crunchyroll', 7.20, NULL, false),
    (14, 'MANGA', 'Kaiju n°8', 'Naoya Matsumoto', '2020', 'FINISHED', 16, 'Kazé', 7.20, NULL, false),
    (15, 'MANGA', 'Blue Lock', 'Muneyuki Kaneshiro, Yusuke Nomura', '2018', 'RELEASING', 30, 'Pika', 7.20, NULL, false),
    (16, 'MANGA', 'Mob Psycho 100', 'ONE', '2012', 'FINISHED', 16, 'Kurokawa', 7.65, NULL, false),
    (17, 'MANGA', 'One Punch Man', 'ONE, Yusuke Murata', '2012', 'RELEASING', 32, 'Kurokawa', 6.95, NULL, false),
    (18, 'MANGA', 'L''Attaque des Titans', 'Hajime Isayama', '2009', 'FINISHED', 34, 'Pika', 6.95, NULL, false),
    (19, 'MANGA', 'My Hero Academia', 'Kohei Horikoshi', '2014', 'FINISHED', 42, 'Ki-oon', 6.90, NULL, false),
    (20, 'MANGA', 'Slam Dunk', 'Takehiko Inoue', '1990', 'FINISHED', 20, 'Kana', 9.25, NULL, false),
    (21, 'MANGA', 'Gunnm', 'Yukito Kishiro', '1990', 'FINISHED', 9, 'Glénat', 7.60, NULL, false),
    (22, 'MANGA', 'Ghost in the Shell', 'Masamune Shirow', '1989', 'FINISHED', 1, 'Glénat', 15.00, NULL, false),
    (23, 'MANGA', 'Bonne nuit Punpun', 'Inio Asano', '2007', 'FINISHED', 13, 'Kana', 8.50, NULL, false),
    (24, 'MANGA', 'Beastars', 'Paru Itagaki', '2016', 'FINISHED', 22, 'Ki-oon', 7.10, NULL, false),
    (25, 'MANGA', 'Vagabond', 'Takehiko Inoue', '1998', 'RELEASING', 37, 'Tonkam', 7.50, NULL, false),
    (26, 'VIDEO_GAME', 'Celeste', 'Maddy Makes Games', '2018', NULL, NULL, NULL, NULL,
         '{"platform": "Nintendo Switch", "averageDurationHours": 10}', false),
    (27, 'VIDEO_GAME', 'Hades', 'Supergiant Games', '2020', NULL, NULL, NULL, NULL,
         '{"platform": "Nintendo Switch", "averageDurationHours": 22}', false),
    (28, 'VIDEO_GAME', 'Elden Ring', 'FromSoftware', '2022', NULL, NULL, NULL, NULL,
         '{"platform": "PlayStation 5", "averageDurationHours": 60}', false),
    (29, 'VIDEO_GAME', 'The Legend of Zelda: Breath of the Wild', 'Nintendo', '2017', NULL, NULL, NULL, NULL,
         '{"platform": "Nintendo Switch", "averageDurationHours": 50}', false),
    (30, 'VIDEO_GAME', 'Stardew Valley', 'ConcernedApe', '2016', NULL, NULL, NULL, NULL,
         '{"platform": "PC", "averageDurationHours": 55}', false),
    (31, 'VIDEO_GAME', 'Outer Wilds', 'Mobius Digital', '2019', NULL, NULL, NULL, NULL,
         '{"platform": "PC", "averageDurationHours": 20}', false),
    (32, 'VIDEO_GAME', 'Disco Elysium', 'ZA/UM', '2019', NULL, NULL, NULL, NULL,
         '{"platform": "PC", "averageDurationHours": 25}', false),
    (33, 'VIDEO_GAME', 'Super Mario Odyssey', 'Nintendo', '2017', NULL, NULL, NULL, NULL,
         '{"platform": "Nintendo Switch", "averageDurationHours": 14}', false),
    (34, 'BOARD_GAME', 'Azul', 'Michael Kiesling', '2017', NULL, NULL, 'Plan B Games', NULL,
         '{"minPlayers": 2, "maxPlayers": 4, "averageDurationMinutes": 45}', false),
    (35, 'BOARD_GAME', 'Les Aventuriers du Rail', 'Alan R. Moon', '2004', NULL, NULL, 'Days of Wonder', NULL,
         '{"minPlayers": 2, "maxPlayers": 5, "averageDurationMinutes": 60}', false),
    (36, 'BOARD_GAME', '7 Wonders', 'Antoine Bauza', '2010', NULL, NULL, 'Repos Production', NULL,
         '{"minPlayers": 3, "maxPlayers": 7, "averageDurationMinutes": 30}', false),
    (37, 'BOARD_GAME', 'Dixit', 'Jean-Louis Roubira', '2008', NULL, NULL, 'Libellud', NULL,
         '{"minPlayers": 3, "maxPlayers": 6, "averageDurationMinutes": 30}', false),
    (38, 'BOARD_GAME', 'Codenames', 'Vlaada Chvátil', '2015', NULL, NULL, 'Czech Games Edition', NULL,
         '{"minPlayers": 2, "maxPlayers": 8, "averageDurationMinutes": 15}', false),
    (39, 'BOARD_GAME', 'Terraforming Mars', 'Jacob Fryxelius', '2016', NULL, NULL, 'FryxGames', NULL,
         '{"minPlayers": 1, "maxPlayers": 5, "averageDurationMinutes": 120}', false),
    (40, 'BOARD_GAME', 'Splendor', 'Marc André', '2014', NULL, NULL, 'Space Cowboys', NULL,
         '{"minPlayers": 2, "maxPlayers": 4, "averageDurationMinutes": 30}', false),
    (41, 'BOARD_GAME', 'Wingspan', 'Elizabeth Hargrave', '2019', NULL, NULL, 'Stonemaier Games', NULL,
         '{"minPlayers": 1, "maxPlayers": 5, "averageDurationMinutes": 60}', false),
    -- Typed by hand by a friend: they wait for the administrator's check.
    (42, 'MANGA', 'Le Voyage de Shuna', 'Hayao Miyazaki', '1983', NULL, NULL, NULL, NULL, NULL, true),
    (43, 'BOARD_GAME', 'Skull', NULL, NULL, NULL, NULL, NULL, NULL, NULL, true),
    (44, 'VIDEO_GAME', 'Hollow Knight Silksong', NULL, NULL, NULL, NULL, NULL, NULL, NULL, true)
) AS w(n, kind, title, author, year, status, total, edition, price, extra, manual);

INSERT INTO entity (id, entity_type_id, title, attributes, created_at, updated_at)
SELECT id, type_id, title,
       jsonb_strip_nulls(CASE kind
           WHEN 'MANGA' THEN jsonb_build_object('mangaka', author, 'startYear', year, 'seriesStatus', status,
                                                'totalVolumes', total, 'mediaType', 'Manga')
           WHEN 'VIDEO_GAME' THEN jsonb_build_object('studio', author, 'platforms', extra ->> 'platform')
                                  || coalesce(extra, '{}')
           ELSE jsonb_build_object('designers', author, 'publisher', edition, 'yearPublished', year)
                || coalesce(extra, '{}') END),
       now() - (180 - n) * interval '1 day', now() - (180 - n) * interval '1 day'
FROM jdd_work;

-- Covers found once through the app's own search (GET /api/metadata/search, then
-- /api/metadata/details for a board game), on 2026-12-17. Kept here so a run needs no network.
-- The three works typed by hand (42-44) stay without a cover, like a real hand-typed work.
UPDATE entity e SET attributes = e.attributes || jsonb_build_object('coverImageUrl', c.url)
FROM (VALUES
    (1, 'https://s4.anilist.co/file/anilistcdn/media/manga/cover/medium/nx30011-9yUF1dXWgDOx.jpg'),  -- ANILIST:30011
    (2, 'https://s4.anilist.co/file/anilistcdn/media/manga/cover/medium/bx30021-FE6kmrfpuKyb.jpg'),  -- ANILIST:30021
    (3, 'https://cdn.myanimelist.net/images/manga/3/243675l.jpg'),  -- MYANIMELIST:25
    (4, 'https://cdn.myanimelist.net/images/manga/2/253119l.jpg'),  -- MYANIMELIST:26
    (5, 'https://s4.anilist.co/file/anilistcdn/media/manga/cover/medium/bx30042-4SetGiEbGc9x.jpg'),  -- ANILIST:30042
    (6, 'https://s4.anilist.co/file/anilistcdn/media/manga/cover/medium/bx30664-JJq9tosQvlpW.jpg'),  -- ANILIST:30664
    (7, 'https://s4.anilist.co/file/anilistcdn/media/manga/cover/medium/bx30149-YetcNrfacNVj.jpg'),  -- ANILIST:30149
    (8, 'https://s4.anilist.co/file/anilistcdn/media/manga/cover/medium/bx31133-Jx6map3Oidz1.png'),  -- ANILIST:31133
    (9, 'https://s4.anilist.co/file/anilistcdn/media/manga/cover/medium/bx105778-euxXZEIfDY2u.png'),  -- ANILIST:105778
    (10, 'https://s4.anilist.co/file/anilistcdn/media/manga/cover/medium/bx101517-H3TdM3g5ZUe9.jpg'),  -- ANILIST:101517
    (11, 'https://cdn.myanimelist.net/images/manga/3/219741l.jpg'),  -- MYANIMELIST:119161
    (12, 'https://books.google.com/books/content?id=UOZeEAAAQBAJ&printsec=frontcover&img=1&zoom=1&source=gbs_api'),  -- GOOGLE_BOOKS:UOZeEAAAQBAJ
    (13, 'https://s4.anilist.co/file/anilistcdn/media/manga/cover/medium/bx132029-prGF4gePdSKv.jpg'),  -- ANILIST:132029
    (14, 'https://cdn.myanimelist.net/images/manga/3/252929l.webp'),  -- MYANIMELIST:127907
    (15, 'https://s4.anilist.co/file/anilistcdn/media/manga/cover/medium/bx106130-yPNeuSu75ey1.jpg'),  -- ANILIST:106130
    (16, 'https://s4.anilist.co/file/anilistcdn/media/manga/cover/medium/nx85189-06aXUBq5jwce.jpg'),  -- ANILIST:85189
    (17, 'https://s4.anilist.co/file/anilistcdn/media/manga/cover/medium/bx74347-sZpmNJ5xLwRK.jpg'),  -- ANILIST:74347
    (18, 'https://books.google.com/books/content?id=PWHkAwAAQBAJ&printsec=frontcover&img=1&zoom=1&source=gbs_api'),  -- GOOGLE_BOOKS:PWHkAwAAQBAJ
    (19, 'https://cdn.myanimelist.net/images/manga/1/209370l.jpg'),  -- MYANIMELIST:75989
    (20, 'https://s4.anilist.co/file/anilistcdn/media/manga/cover/medium/bx30051-5KJyPlO7z5F4.png'),  -- ANILIST:30051
    (21, 'https://s4.anilist.co/file/anilistcdn/media/manga/cover/medium/bx30768-CQ5ITQ2YAX7R.jpg'),  -- ANILIST:30768
    (22, 'https://s4.anilist.co/file/anilistcdn/media/manga/cover/medium/bx31023-iozeApEMjmPP.jpg'),  -- ANILIST:31023
    (23, 'https://books.google.com/books/content?id=OgoxBQAAQBAJ&printsec=frontcover&img=1&zoom=1&source=gbs_api'),  -- GOOGLE_BOOKS:OgoxBQAAQBAJ
    (24, 'https://s4.anilist.co/file/anilistcdn/media/manga/cover/medium/bx98587-useiMvZ0nfya.png'),  -- ANILIST:98587
    (25, 'https://s4.anilist.co/file/anilistcdn/media/manga/cover/medium/bx30656-9mW113O7rDnA.png'),  -- ANILIST:30656
    (26, 'https://images.igdb.com/igdb/image/upload/t_cover_big/cob9dh.jpg'),  -- IGDB:26226
    (27, 'https://images.igdb.com/igdb/image/upload/t_cover_big/co4rs3.jpg'),  -- IGDB:80529
    (28, 'https://images.igdb.com/igdb/image/upload/t_cover_big/co4jni.jpg'),  -- IGDB:119133
    (29, 'https://images.igdb.com/igdb/image/upload/t_cover_big/co3p2d.jpg'),  -- IGDB:7346
    (30, 'https://images.igdb.com/igdb/image/upload/t_cover_big/coa93h.jpg'),  -- IGDB:17000
    (31, 'https://images.igdb.com/igdb/image/upload/t_cover_big/co65ac.jpg'),  -- IGDB:11737
    (32, 'https://images.igdb.com/igdb/image/upload/t_cover_big/co9j3v.jpg'),  -- IGDB:335434
    (33, 'https://images.igdb.com/igdb/image/upload/t_cover_big/co1mxf.jpg'),  -- IGDB:26758
    (34, 'https://cf.geekdo-images.com/aPSHJO0d0XOpQR5X-wJonw__original/img/AkbtYVc6xXJF3c9EUrakklcclKw=/0x0/filters:format(png)/pic6973671.png'),  -- BGG:230802
    (35, 'https://cf.geekdo-images.com/kdWYkW-7AqG63HhqPL6ekA__original/img/rWF8r4JXXCQQ7QhiWHhmT-rQ3Pc=/0x0/filters:format(jpeg)/pic8937637.jpg'),  -- BGG:9209
    (36, 'https://cf.geekdo-images.com/35h9Za_JvMMMtx_92kT0Jg__original/img/jt70jJDZ1y1FWJs4ZQf5FI8APVY=/0x0/filters:format(jpeg)/pic7149798.jpg'),  -- BGG:68448
    (37, 'https://cf.geekdo-images.com/J0PlHArkZDJ57H-brXW2Fw__original/img/jt3kFCHJ3HJ2079dMLwipFZqdQg=/0x0/filters:format(jpeg)/pic6738336.jpg'),  -- BGG:39856
    (38, 'https://cf.geekdo-images.com/nC6ifPCDnAItwoKSKXVrnw__original/img/Id-jjIer_61ZbvI2_RVRCeBZFY4=/0x0/filters:format(jpeg)/pic8907965.jpg'),  -- BGG:178900
    (39, 'https://cf.geekdo-images.com/wg9oOLcsKvDesSUdZQ4rxw__original/img/thIqWDnH9utKuoKVEUqveDixprI=/0x0/filters:format(jpeg)/pic3536616.jpg'),  -- BGG:167791
    (40, 'https://cf.geekdo-images.com/vNFe4JkhKAERzi4T0Ntwpw__original/img/rqcUdtu_N4v-SpI96XVmpYHnJww=/0x0/filters:format(png)/pic8234167.png'),  -- BGG:148228
    (41, 'https://cf.geekdo-images.com/yLZJCVLlIx4c7eJEWUNJ7w__original/img/cI782Zis9cT66j2MjSHKJGnFPNw=/0x0/filters:format(jpeg)/pic4458123.jpg')  -- BGG:266192
) AS c(n, url)
WHERE e.id = ('dddddddd-0000-4000-a000-' || lpad(c.n::text, 12, '0'))::uuid;

INSERT INTO manga_edition (id, series_title, edition_name, edition_tier, publisher, total_volumes,
                           retail_price_new_per_volume, out_of_print, better_edition_announced,
                           language_code, entity_id, total_source, french_run_finished)
SELECT edition_id, title, edition, 'STANDARD', edition, total, price, false, false,
       'fr', id, 'MANUAL', status = 'FINISHED'
FROM jdd_work WHERE edition_id IS NOT NULL;

-- ---------------------------------------------------------------- what each one owns
CREATE TEMP TABLE jdd_owned (n int, owner uuid, w int, tome int, at timestamptz) ON COMMIT DROP;

-- Games: a work is owned or not.
INSERT INTO jdd_owned
SELECT p.n, p.id, w.n, NULL,
       now() - least(p.joined_days + 20, 175) * pg_temp.h(p.n || ':' || w.n || ':at') / 100.0 * interval '1 day'
             - interval '3 hours'
FROM jdd_people p CROSS JOIN jdd_work w
WHERE w.kind <> 'MANGA' AND NOT w.manual AND pg_temp.h(p.n || ':' || w.n) < p.density;

-- Manga: the first volumes of a series, with a few gaps, bought over time.
INSERT INTO jdd_owned
SELECT s.n, s.owner, s.w, t,
       least(s.start + t * interval '2 days', now() - interval '1 day')
FROM (SELECT p.n, p.id AS owner, w.n AS w, w.total,
             greatest(1, round(w.total * (25 + 0.75 * pg_temp.h(p.n || ':' || w.n || ':k')) / 100.0))::int AS k,
             now() - (30 + 1.4 * pg_temp.h(p.n || ':' || w.n || ':at')) * interval '1 day' AS start
      FROM jdd_people p CROSS JOIN jdd_work w
      WHERE w.kind = 'MANGA' AND NOT w.manual AND pg_temp.h(p.n || ':' || w.n) < p.density) AS s
CROSS JOIN generate_series(1, s.k) AS t
WHERE t = 1 OR pg_temp.h(s.n || ':' || s.w || ':' || t) >= 8;

-- The works typed by hand, each with the friend who typed it.
INSERT INTO jdd_owned VALUES
    (1, 'dddddddd-0000-4000-8000-000000000001', 42, NULL, now() - interval '3 days'),
    (2, 'dddddddd-0000-4000-8000-000000000002', 43, NULL, now() - interval '2 days'),
    (4, 'dddddddd-0000-4000-8000-000000000004', 44, NULL, now() - interval '5 hours');

-- One line per person and work: how far a series goes.
CREATE TEMP TABLE jdd_holding ON COMMIT DROP AS
SELECT o.n, o.owner, o.w, w.kind, w.total, w.status, count(o.tome) AS tomes,
       max(o.at) AS last_at, min(o.at) AS first_at
FROM jdd_owned o JOIN jdd_work w ON w.n = o.w
GROUP BY o.n, o.owner, o.w, w.kind, w.total, w.status;

-- ---------------------------------------------------------------- wishes
CREATE TEMP TABLE jdd_wish (n int, owner uuid, w int, tome int, added date) ON COMMIT DROP;

-- A whole work one does not own yet.
INSERT INTO jdd_wish
SELECT p.n, p.id, w.n, NULL, current_date - pg_temp.h(p.n || ':' || w.n || ':wd') * 9 / 10
FROM jdd_people p CROSS JOIN jdd_work w
WHERE NOT w.manual
  AND NOT EXISTS (SELECT 1 FROM jdd_holding hd WHERE hd.n = p.n AND hd.w = w.n)
  AND pg_temp.h(p.n || ':' || w.n || ':wish') < CASE WHEN p.n = 0 THEN 30 ELSE 15 END;

-- The next missing volume of a series one collects.
INSERT INTO jdd_wish
SELECT hd.n, hd.owner, hd.w,
       (SELECT min(t) FROM generate_series(1, hd.total) t
        WHERE NOT EXISTS (SELECT 1 FROM jdd_owned o WHERE o.n = hd.n AND o.w = hd.w AND o.tome = t)),
       current_date - pg_temp.h(hd.n || ':' || hd.w || ':nd') / 3
FROM jdd_holding hd
WHERE hd.kind = 'MANGA' AND hd.tomes < hd.total
  AND pg_temp.h(hd.n || ':' || hd.w || ':next') < CASE WHEN hd.n = 0 THEN 70 ELSE 45 END;

-- ---------------------------------------------------------------- volumes, then rows
INSERT INTO variant (id, entity_id, label, attributes, manga_edition_id)
SELECT ('dddddddd-0000-4000-9' || lpad(w.n::text, 3, '0') || '-' || lpad(v.tome::text, 12, '0'))::uuid,
       w.id, 'Tome ' || v.tome || ' — ' || w.edition,
       jsonb_build_object('edition', w.edition, 'volumeNumber', v.tome), w.edition_id
FROM (SELECT w, tome FROM jdd_owned WHERE tome IS NOT NULL
      UNION SELECT w, tome FROM jdd_wish WHERE tome IS NOT NULL) AS v
JOIN jdd_work w ON w.n = v.w;

CREATE FUNCTION pg_temp.volume(w int, tome int) RETURNS uuid LANGUAGE sql IMMUTABLE AS $$
    SELECT CASE WHEN tome IS NULL THEN NULL
                ELSE ('dddddddd-0000-4000-9' || lpad(w::text, 3, '0') || '-' || lpad(tome::text, 12, '0'))::uuid END
$$;

INSERT INTO ownership (id, entity_id, variant_id, condition, status, acquired_at, owner_id, purchase_price, created_at)
SELECT gen_random_uuid(), w.id, pg_temp.volume(o.w, o.tome),
       CASE WHEN pg_temp.h(o.n || ':' || o.w || ':' || coalesce(o.tome, 0) || ':c') < 70 THEN 'NEW' ELSE 'USED' END,
       CASE WHEN o.tome IS NULL AND pg_temp.h(o.n || ':' || o.w || ':sold') < 6 THEN 'SOLD' ELSE 'OWNED' END,
       o.at::date, o.owner,
       CASE WHEN w.kind = 'VIDEO_GAME' AND pg_temp.h(o.n || ':' || o.w || ':p') < 60
                THEN 15 + pg_temp.h(o.n || ':' || o.w || ':pv') / 2
            WHEN w.kind = 'BOARD_GAME' AND pg_temp.h(o.n || ':' || o.w || ':p') < 60
                THEN 12 + pg_temp.h(o.n || ':' || o.w || ':pv') * 2 / 5
            WHEN w.kind = 'MANGA' AND pg_temp.h(o.n || ':' || o.w || ':' || o.tome || ':p') < 30
                THEN w.price END,
       o.at
FROM jdd_owned o JOIN jdd_work w ON w.n = o.w;

INSERT INTO wishlist_entry (id, entity_id, added_at, owner_id, variant_id)
SELECT gen_random_uuid(), w.id, x.added, x.owner, pg_temp.volume(x.w, x.tome)
FROM jdd_wish x JOIN jdd_work w ON w.n = x.w;

-- ---------------------------------------------------------------- reviews (experiences)
CREATE TEMP TABLE jdd_lived ON COMMIT DROP AS
SELECT hd.*, p.shares,
       CASE hd.kind
           -- A series one reads before owning it all (borrowed, library) is common.
           WHEN 'MANGA' THEN CASE WHEN hd.tomes >= coalesce(hd.total, 1) THEN 'READ'
                                  WHEN pg_temp.h(hd.n || ':' || hd.w || ':ab') < 35 THEN 'READ'
                                  WHEN pg_temp.h(hd.n || ':' || hd.w || ':ab') < 47 THEN 'ABANDONED'
                                  ELSE 'IN_PROGRESS' END
           WHEN 'VIDEO_GAME' THEN CASE WHEN pg_temp.h(hd.n || ':' || hd.w || ':ty') < 60 THEN 'FINISHED'
                                       WHEN pg_temp.h(hd.n || ':' || hd.w || ':ty') < 88 THEN 'IN_PROGRESS'
                                       ELSE 'ABANDONED' END
           ELSE 'PLAYED' END AS type,
       4 + pg_temp.h(hd.n || ':' || hd.w || ':r') % 7 AS rating,
       pg_temp.h(hd.n || ':' || hd.w || ':com') % 16 AS comment_no
FROM jdd_holding hd JOIN jdd_people p ON p.n = hd.n
WHERE pg_temp.h(hd.n || ':' || hd.w || ':xp') < CASE WHEN hd.n = 0 THEN 90 ELSE 60 END;

INSERT INTO experience (id, entity_id, experience_type, occurred_at, rating, comment, owner_id, variant_id, shared)
SELECT gen_random_uuid(), w.id, l.type,
       least(l.last_at::date + pg_temp.h(l.n || ':' || l.w || ':od') / 5, current_date),
       CASE WHEN l.type = 'IN_PROGRESS' THEN NULL ELSE l.rating END,
       -- The comment matches the rating; past the end of an array, no comment.
       CASE WHEN l.type = 'IN_PROGRESS' THEN NULL
            WHEN l.rating >= 8 THEN
                (ARRAY['Un classique, je ne m''en lasse pas.', 'Mon coup de cœur de l''année.',
                       'À refaire sans hésiter.', 'Superbe direction artistique.',
                       'Je comprends enfin pourquoi tout le monde en parle.',
                       'Prêté à un ami : il a adoré aussi.', 'Fini en une semaine.'])[l.comment_no + 1]
            WHEN l.rating >= 6 THEN
                (ARRAY['Le début est lent, la suite vaut vraiment le coup.',
                       'Très beau, mais la fin m''a laissé sur ma faim.',
                       'Sympa, sans plus.'])[l.comment_no / 2 + 1]
            ELSE (ARRAY['Pas mon genre, finalement.', 'Un peu surcoté à mon goût.',
                        'Je n''ai pas accroché.'])[l.comment_no / 2 + 1] END,
       l.owner, NULL,
       CASE WHEN l.n = 0 THEN pg_temp.h('0:' || l.w || ':sh') < 50
            ELSE l.shares AND pg_temp.h(l.n || ':' || l.w || ':sh') < 80 END
FROM jdd_lived l JOIN jdd_work w ON w.n = l.w;

-- ---------------------------------------------------------------- friends
INSERT INTO friendship (owner_id, friend_id, created_at, accepted_at)
SELECT a.id, b.id, now() - f.asked * interval '1 day',
       CASE WHEN f.accepted THEN now() - (f.asked - 1) * interval '1 day' END
FROM (VALUES
    (0, 1, 160, true),   -- Romain asked Camille
    (2, 0, 140, true),   -- Lucas asked Romain
    (0, 3, 110, true),
    (4, 0, 90,  true),
    (5, 0, 2,   false),  -- Sarah waits for Romain's answer
    (0, 6, 5,   false),  -- Romain waits for Hugo's answer
    (1, 2, 130, true),
    (3, 4, 80,  true),
    (8, 1, 50,  true),
    (7, 2, 10,  false)
) AS f(a, b, asked, accepted)
JOIN jdd_people a ON a.n = f.a JOIN jdd_people b ON b.n = f.b;

-- Friends book gifts in Romain's wishes, and Romain books some in theirs.
INSERT INTO gift_reservation (wish_id, giver_id, created_at)
SELECT x.id, g.id, now() - x.k * interval '2 days'
FROM (SELECT id, row_number() OVER (ORDER BY added_at DESC, id) AS k
      FROM wishlist_entry WHERE owner_id = (SELECT id FROM jdd_admin)
        AND entity_id IN (SELECT id FROM jdd_work)) AS x
JOIN jdd_people g ON g.n = x.k
WHERE x.k <= 3;

INSERT INTO gift_reservation (wish_id, giver_id, created_at)
SELECT x.id, (SELECT id FROM jdd_admin), now() - interval '4 days'
FROM (SELECT DISTINCT ON (owner_id) id, owner_id FROM wishlist_entry
      WHERE owner_id IN ('dddddddd-0000-4000-8000-000000000001', 'dddddddd-0000-4000-8000-000000000004')
      ORDER BY owner_id, added_at DESC, id) AS x;

-- ---------------------------------------------------------------- the rest of a life
INSERT INTO work_collector_status (id, entity_id, owner_id, status, updated_at)
SELECT gen_random_uuid(), w.id, hd.owner,
       CASE WHEN pg_temp.h(hd.n || ':' || hd.w || ':st') < 75 THEN 'ONGOING'
            WHEN pg_temp.h(hd.n || ':' || hd.w || ':st') < 90 THEN 'PAUSED' ELSE 'DROPPED' END,
       hd.last_at
FROM jdd_holding hd JOIN jdd_work w ON w.n = hd.w
WHERE hd.kind = 'MANGA' AND hd.tomes < hd.total;

INSERT INTO followed_work (id, entity_id, owner_id, followed_at)
SELECT gen_random_uuid(), w.id, hd.owner, hd.first_at::date
FROM jdd_holding hd JOIN jdd_work w ON w.n = hd.w
WHERE hd.status = 'RELEASING' AND pg_temp.h(hd.n || ':' || hd.w || ':fw') < 60;

-- The best rated works go on the front of each profile.
INSERT INTO favorite_work (owner_id, entity_id, created_at)
SELECT owner, id, now() - k * interval '6 days'
FROM (SELECT l.owner, w.id, row_number() OVER (PARTITION BY l.n ORDER BY l.rating DESC, l.w) AS k, l.n
      FROM jdd_lived l JOIN jdd_work w ON w.n = l.w WHERE l.type <> 'IN_PROGRESS') AS best
WHERE k <= CASE WHEN n IN (0, 1, 2) THEN 2 ELSE 1 END;

-- Tier lists: two for Romain, one for Camille.
INSERT INTO tier_list (id, owner_id, name, entity_type_id, active_ranks, description, created_at)
SELECT t.id::uuid, p.id, t.name, t.type_id::uuid, t.ranks, t.description, now() - t.days * interval '1 day'
FROM (VALUES
    ('dddddddd-0000-4000-c000-000000000001', 0, 'Mes mangas', '00000000-0000-0000-0000-000000000001',
     'S,A,B,C,D', NULL, 60),
    ('dddddddd-0000-4000-c000-000000000002', 0, 'Soirées jeux', '00000000-0000-0000-0000-000000000003',
     'S,A,B,C', 'Pour choisir vite quand on est six.', 25),
    ('dddddddd-0000-4000-c000-000000000003', 1, 'Jeux vidéo', '00000000-0000-0000-0000-000000000002',
     'S,A,B,C', NULL, 40)
) AS t(id, n, name, type_id, ranks, description, days)
JOIN jdd_people p ON p.n = t.n;

INSERT INTO tier_list_item (id, tier_list_id, entity_id, rank, added_at, owner_id)
SELECT gen_random_uuid(), tl.id, w.id,
       -- Ranked by the rating when there is one; a few works wait to be ranked.
       CASE WHEN pg_temp.h(tl.id || ':' || w.n || ':u') < 12 THEN NULL
            ELSE (SELECT CASE WHEN r >= 9 THEN 'S' WHEN r >= 8 THEN 'A' WHEN r >= 6 THEN 'B'
                              WHEN r >= 5 OR tl.active_ranks NOT LIKE '%D%' THEN 'C' ELSE 'D' END
                  FROM (SELECT coalesce(l.rating, 4 + pg_temp.h(tl.id || ':' || w.n || ':r') % 7) AS r) AS x)
       END,
       tl.created_at + interval '1 hour', tl.owner_id
FROM tier_list tl
JOIN jdd_holding hd ON hd.owner = tl.owner_id
JOIN jdd_work w ON w.n = hd.w AND w.type_id = tl.entity_type_id AND NOT w.manual
LEFT JOIN jdd_lived l ON l.n = hd.n AND l.w = hd.w
WHERE tl.id::text LIKE 'dddddddd-%';

-- Profiles: Lucas shares a page, Manon keeps hers private, most friends show their activity.
INSERT INTO share_settings (owner_id, token, share_collection, share_wishlist, include_tier_lists, show_value)
VALUES ('dddddddd-0000-4000-8000-000000000002', gen_random_uuid()::text, true, true, true, false);
INSERT INTO private_profile (owner_id) VALUES ('dddddddd-0000-4000-8000-000000000007');
INSERT INTO shared_activity (owner_id) SELECT id FROM jdd_people WHERE n > 0 AND shares;

-- The works typed by hand wait for the administrator.
INSERT INTO work_review (entity_id, created_at, asked_at, doubt)
SELECT w.id, now() - r.days * interval '1 day', now() - r.asked * interval '1 day', r.doubt
FROM (VALUES
    (42, 3, 3, 'Récit illustré en un seul volume : est-ce bien un manga ?'),
    (43, 2, 1, NULL),
    (44, 0, NULL, NULL)
) AS r(n, days, asked, doubt)
JOIN jdd_work w ON w.n = r.n;

COMMIT;

-- ---------------------------------------------------------------- summary
SELECT u.pseudo AS compte,
       (SELECT count(*) FROM ownership o WHERE o.owner_id = u.id) AS possessions,
       (SELECT count(*) FROM wishlist_entry x WHERE x.owner_id = u.id) AS souhaits,
       (SELECT count(*) FROM experience e WHERE e.owner_id = u.id) AS avis,
       (SELECT count(*) FROM friendship f WHERE u.id IN (f.owner_id, f.friend_id) AND f.accepted_at IS NOT NULL) AS amis
FROM app_user u
WHERE u.is_admin OR u.id::text LIKE 'dddddddd-%'
ORDER BY u.is_admin DESC, u.created_at;
