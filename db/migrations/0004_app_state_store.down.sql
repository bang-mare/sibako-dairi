-- ============================================================================
-- Pembatalan Migrasi 0004: Hapus app_state & app_blobs
-- PERINGATAN: seluruh data aplikasi dan lampiran yang tersimpan di sini hilang.
-- ============================================================================

DROP TABLE IF EXISTS app_blobs;
DROP TABLE IF EXISTS app_state;
