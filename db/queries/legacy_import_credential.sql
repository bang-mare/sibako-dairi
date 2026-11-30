-- Templat impor satu kali kredensial legacy dari JSON tanpa menimpa email yang sudah ada.
INSERT INTO auth_credentials (uid, email, password_hash, salt)
VALUES ($1, $2, $3, $4)
ON CONFLICT (email) DO NOTHING;
