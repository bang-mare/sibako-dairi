-- Menyimpan atau memperbarui hash kredensial pengguna (scrypt).
INSERT INTO auth_credentials (uid, email, password_hash, salt)
VALUES ($1, LOWER($2), $3, $4)
ON CONFLICT (uid) DO UPDATE SET
  email = EXCLUDED.email,
  password_hash = EXCLUDED.password_hash,
  salt = EXCLUDED.salt;
