UPDATE app_state
   SET data = $2::jsonb, version = version + 1, updated_at = now()
 WHERE id = $1 AND version = $3;
