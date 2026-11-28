-- Memperbarui hash dan salt kata sandi pengguna pada tabel auth_credentials.
UPDATE auth_credentials
SET
  password_hash = $2,
  salt = $3
WHERE uid = $1;
