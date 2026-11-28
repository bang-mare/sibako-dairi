-- Membersihkan daftar token dicabut yang masa berlakunya telah habis.
DELETE FROM revoked_sessions
WHERE expires_at <= NOW();
