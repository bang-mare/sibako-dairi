-- Mencabut seluruh sesi aktif milik pengguna tertentu (opsional mengecualikan JTI saat ini).
UPDATE sesi
SET revoked_at = NOW()
WHERE uid = $1
  AND revoked_at IS NULL
  AND ($2 = '' OR jti <> $2);
