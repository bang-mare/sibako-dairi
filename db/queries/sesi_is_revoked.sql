-- Memeriksa apakah token sesi telah dicabut.
SELECT jti
FROM sesi
WHERE jti = $1 AND revoked_at IS NOT NULL
LIMIT 1;
