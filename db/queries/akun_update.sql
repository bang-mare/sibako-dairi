-- Memperbarui peran, nama tampilan, dan kaitan OPD/NIP pada akun pengguna.
UPDATE akun
SET
  display_name = COALESCE(NULLIF($2, ''), display_name),
  role = COALESCE(NULLIF($3, ''), role),
  opd = COALESCE($4, ''),
  nip = COALESCE($5, '')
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
