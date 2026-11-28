-- Menyimpan akun pengguna baru.
INSERT INTO akun (id, email, display_name, role, opd, nip, must_change_password)
VALUES ($1, LOWER($2), $3, $4, COALESCE($5, ''), COALESCE($6, ''), COALESCE($7, FALSE))
RETURNING
  id,
  email,
  display_name AS "displayName",
  role,
  opd,
  nip,
  must_change_password AS "mustChangePassword",
  created_at AS "createdAt";
