-- V54__read_licences_and_expansions_again.sql
-- The licence of a video game no longer takes the crossovers of its IGDB
-- franchise, and a board game no longer lists fan-made expansions (2026-12-11).
-- The rows stored before hold them: marking them stale lets the backfills read
-- each one again at their next runs. Until then, the old list stays shown.
UPDATE video_game_franchise_cache SET fetched_at = TIMESTAMP WITH TIME ZONE '1970-01-01 00:00:00+00';
UPDATE board_game_expansion_cache SET fetched_at = TIMESTAMP WITH TIME ZONE '1970-01-01 00:00:00+00';
