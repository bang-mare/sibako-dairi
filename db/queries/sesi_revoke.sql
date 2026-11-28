-- Menandai sesi pada tabel sesi sebagai dicabut (logout).
UPDATE sesi
SET revoked_at = NOW()
WHERE jti = $1;
