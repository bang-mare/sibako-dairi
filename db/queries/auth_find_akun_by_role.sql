-- Mengambil satu akun uji berdasarkan peran untuk sesi demo lokal.
SELECT
  id,
  email,
  display_name AS "displayName",
  role,
  opd,
  nip,
  created_at AS "createdAt"
FROM akun
WHERE role = $1
ORDER BY created_at ASC
LIMIT 1;
