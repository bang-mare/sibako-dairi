-- Mencatat sesi login baru pada tabel sesi.
INSERT INTO sesi (jti, uid, expires_at, ip_address)
VALUES ($1, $2, $3::TIMESTAMPTZ, COALESCE($4, ''))
ON CONFLICT (jti) DO NOTHING;
