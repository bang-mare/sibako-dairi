-- Mengambil daftar versi migrasi yang sudah diterapkan secara berurutan.
SELECT version, filename, checksum, applied_at
FROM schema_migrations
ORDER BY version ASC;
