-- Mencatat jti token yang dicabut saat pengguna keluar (logout).
INSERT INTO revoked_sessions (jti, uid, expires_at)
VALUES ($1, $2, $3)
ON CONFLICT (jti) DO NOTHING
RETURNING jti;
