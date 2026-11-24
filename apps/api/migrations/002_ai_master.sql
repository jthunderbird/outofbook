-- AI Master (2026-11-24): the user's own Anthropic API key, kept encrypted on
-- their profile so the web app and the Android apps share it (AES-256-GCM under
-- CLAUDE_KEY_SECRET; iv | tag | ciphertext). It is never sent back to a client.
ALTER TABLE users ADD COLUMN IF NOT EXISTS claude_key_enc bytea;
ALTER TABLE users ADD COLUMN IF NOT EXISTS claude_key_last4 text;

-- "Report" on an AI answer (Google Play's AI-generated content policy).
CREATE TABLE IF NOT EXISTS ai_reports (
  id bigserial PRIMARY KEY,
  user_id text REFERENCES users(id) ON DELETE SET NULL,
  kind text NOT NULL,              -- coach / explain / repertoire
  answer text NOT NULL,
  context jsonb,                   -- position, moves, question
  reason text,
  created_at timestamptz NOT NULL DEFAULT now()
);
