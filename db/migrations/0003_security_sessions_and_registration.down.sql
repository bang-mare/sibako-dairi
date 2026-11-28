-- ============================================================================
-- Pembatalan Migrasi 0003: Hapus tabel revoked_sessions & kolom allowed_register_domains
-- Tanggal   : 2026-11-27
-- ============================================================================

DROP INDEX IF EXISTS idx_revoked_sessions_uid;
DROP INDEX IF EXISTS idx_revoked_sessions_expires_at;
DROP TABLE IF EXISTS revoked_sessions;

ALTER TABLE conf
  DROP COLUMN IF EXISTS allowed_register_domains;
