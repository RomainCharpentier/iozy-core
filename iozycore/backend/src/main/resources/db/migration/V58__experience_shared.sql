-- V58__experience_shared.sql
-- A comment its author opens to friends, one by one (owner, 2026-12-16).
-- Closed by default, the comments already written too: they were written for
-- oneself. The rating next to the comment goes with it.
ALTER TABLE experience ADD COLUMN shared BOOLEAN NOT NULL DEFAULT FALSE;
