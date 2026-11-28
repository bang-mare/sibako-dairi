-- Mencatat berkas migrasi yang baru selesai dijalankan.
INSERT INTO schema_migrations (version, filename, checksum)
VALUES ($1, $2, $3)
ON CONFLICT (version) DO NOTHING;
