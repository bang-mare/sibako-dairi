INSERT INTO app_state (id, data, version) VALUES ($1, $2::jsonb, 1)
ON CONFLICT (id) DO NOTHING;
