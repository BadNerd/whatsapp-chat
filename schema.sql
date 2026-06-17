-- Schema do funil. O app cria isso sozinho no primeiro start,
-- mas se quiser criar manualmente, cole no SQL Editor do Supabase.

CREATE TABLE IF NOT EXISTS contacts (
  wa_id            TEXT PRIMARY KEY,
  name             TEXT,
  stage            TEXT NOT NULL DEFAULT 'novo',
  interest         TEXT,
  first_contact_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_message_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  notes            TEXT
);

CREATE TABLE IF NOT EXISTS messages (
  wamid      TEXT PRIMARY KEY,
  wa_id      TEXT NOT NULL,
  direction  TEXT NOT NULL,            -- 'in' (cliente) | 'out' (bot)
  body       TEXT,
  type       TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS events (
  id         BIGSERIAL PRIMARY KEY,
  wa_id      TEXT NOT NULL,
  from_stage TEXT,
  to_stage   TEXT,
  detail     TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_messages_wa ON messages(wa_id);
CREATE INDEX IF NOT EXISTS idx_events_wa   ON events(wa_id);
