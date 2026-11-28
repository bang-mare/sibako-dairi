-- Menghapus catatan migrasi setelah pembatalan (rollback) selesai.
DELETE FROM schema_migrations
WHERE version = $1;
