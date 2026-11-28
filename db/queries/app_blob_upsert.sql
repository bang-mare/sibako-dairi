INSERT INTO app_blobs (id, mime_type, data) VALUES ($1, $2, $3)
ON CONFLICT (id) DO UPDATE SET mime_type = EXCLUDED.mime_type, data = EXCLUDED.data;
