-- 002: refresh tokens for "stay logged in".
-- We store only a SHA-256 hash of each token: a leaked database can't be used to log in.
CREATE TABLE refresh_tokens (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash  text NOT NULL UNIQUE,
  family_id   uuid NOT NULL,          -- all tokens from one login share a family
  expires_at  timestamptz NOT NULL,
  revoked_at  timestamptz,            -- set when used (rotated) or on logout
  created_at  timestamptz NOT NULL DEFAULT now(),
  user_agent  text,
  ip          text
);
CREATE INDEX refresh_tokens_user_idx ON refresh_tokens (user_id);
CREATE INDEX refresh_tokens_family_idx ON refresh_tokens (family_id);
