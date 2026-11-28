-- Mencari kredensial dan profil akun berdasarkan email (case-insensitive).
SELECT
  c.uid,
  c.email,
  c.password_hash AS "passwordHash",
  c.salt,
  a.id,
  a.display_name AS "displayName",
  a.role,
  a.opd,
  a.nip,
  a.must_change_password AS "mustChangePassword",
  a.created_at AS "createdAt"
FROM auth_credentials c
JOIN akun a ON a.id = c.uid
WHERE LOWER(c.email) = LOWER($1)
LIMIT 1;
