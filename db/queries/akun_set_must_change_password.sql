-- Memperbarui penanda kewajiban ganti kata sandi saat masuk pertama kali.
UPDATE akun
SET must_change_password = $2
WHERE id = $1
RETURNING
  id,
  email,
  display_name AS "displayName",
  role,
  opd,
  nip,
  must_change_password AS "mustChangePassword",
  created_at AS "createdAt";
