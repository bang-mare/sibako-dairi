-- Memeriksa daftar kolom, tipe data, nullability, dan default pada skema verifikasi
SELECT table_name, column_name, data_type, is_nullable, column_default
FROM information_schema.columns
WHERE table_schema = $1
ORDER BY table_name, ordinal_position;
