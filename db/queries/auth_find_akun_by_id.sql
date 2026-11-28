-- Mengambil profil akun berdasarkan ID pengguna.
SELECT
  id,
  email,
  display_name AS "displayName",
  role,
  opd,
  nip,
  must_change_password AS "mustChangePassword",
  created_at AS "createdAt"
FROM akun
WHERE id = $1
LIMIT 1;
