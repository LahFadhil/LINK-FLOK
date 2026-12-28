-- Batas percobaan disimpan di database karena fungsi serverless tidak berbagi memori.
CREATE TABLE IF NOT EXISTS rate_limits (
    key TEXT NOT NULL,
    at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS rate_limits_idx ON rate_limits (key, at);
