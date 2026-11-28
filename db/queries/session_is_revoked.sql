-- Memeriksa apakah token (jti) sudah dicabut dan belum kedaluwarsa.
SELECT jti
FROM revoked_sessions
WHERE jti = $1 AND expires_at > NOW()
LIMIT 1;
