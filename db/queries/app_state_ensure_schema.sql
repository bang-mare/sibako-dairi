CREATE TABLE IF NOT EXISTS app_state (
  id         TEXT PRIMARY KEY,
  data       JSONB NOT NULL,
  version    BIGINT NOT NULL DEFAULT 1,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS app_blobs (
  id         TEXT PRIMARY KEY,
  mime_type  TEXT NOT NULL DEFAULT 'application/octet-stream',
  data       BYTEA NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE app_state ENABLE ROW LEVEL SECURITY;
ALTER TABLE app_blobs ENABLE ROW LEVEL SECURITY;
