-- 003: remember WHY a refresh token stopped working.
-- 'rotated' = used once and replaced (using it again = stolen copy)
-- 'logout'  = user logged out (using it again = just an old cookie, not an attack)
-- 'reuse'   = killed because a stolen copy was detected in its family
ALTER TABLE refresh_tokens
  ADD COLUMN revoked_reason text CHECK (revoked_reason IN ('rotated', 'logout', 'reuse'));

UPDATE refresh_tokens SET revoked_reason = 'rotated' WHERE revoked_at IS NOT NULL;
