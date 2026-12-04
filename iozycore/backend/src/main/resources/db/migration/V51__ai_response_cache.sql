-- V51__ai_response_cache.sql
-- Remembers the answers of the language model (Gemini) whose input is fixed:
-- the same question, to the same model, with the same prompt version, gets the
-- same answer. The free tier of Gemini has a small daily quota; asking twice
-- for the same edition sheet, the same work summary or the same photos spends
-- it for nothing. See GeminiClient.
--
-- Only ANSWERS are kept, never a failure (missing key, 429, 503, network,
-- unreadable text): a failure leaves no row, and the call is tried again.
--
-- owner_id is NULL for an answer shared by all accounts (it only depends on
-- the catalog), and names the account for an answer built from its own data
-- (its photos). NULLS NOT DISTINCT: one shared row per key, not one per insert.
-- The table is read and written in native SQL only, which names owner_id.
CREATE TABLE ai_response_cache (
    id             UUID         PRIMARY KEY,
    owner_id       UUID,
    -- SHA-256 of the kind, the prompt version, the model, the owner scope and
    -- the normalised input (prompt text and image bytes).
    cache_key      CHAR(64)     NOT NULL,
    kind           VARCHAR(32)  NOT NULL,
    model          VARCHAR(64)  NOT NULL,
    prompt_version INTEGER      NOT NULL,
    -- The model's text output (a JSON object), read again by the caller.
    answer         TEXT         NOT NULL,
    created_at     TIMESTAMPTZ  NOT NULL,
    expires_at     TIMESTAMPTZ  NOT NULL,
    CONSTRAINT ai_response_cache_one_per_key UNIQUE NULLS NOT DISTINCT (owner_id, cache_key)
);

CREATE INDEX ai_response_cache_expires_at ON ai_response_cache (expires_at);
