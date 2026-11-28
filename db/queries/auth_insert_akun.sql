-- Menyimpan akun pengguna baru.
INSERT INTO akun (id, email, display_name, role, opd, nip)
VALUES ($1, LOWER($2), $3, $4, COALESCE($5, ''), COALESCE($6, ''))
RETURNING
  id,
  email,
  display_name AS "displayName",
  role,
  opd,
  nip,
  created_at AS "createdAt";
