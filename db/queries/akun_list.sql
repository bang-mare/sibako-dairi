-- Mengambil seluruh daftar akun pengguna untuk Admin BKPSDM.
SELECT
  id,
  email,
  display_name AS "displayName",
  role,
  opd,
  nip,
  created_at AS "createdAt"
FROM akun
ORDER BY created_at ASC;
