-- Templat impor satu kali akun legacy dari JSON tanpa menimpa email yang sudah ada.
INSERT INTO akun (id, email, display_name, role, opd, nip)
VALUES ($1, $2, $3, $4, $5, $6)
ON CONFLICT (email) DO NOTHING;
