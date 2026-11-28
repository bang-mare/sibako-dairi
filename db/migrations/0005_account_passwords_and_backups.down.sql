-- ============================================================================
-- Tujuan   : Membatalkan migrasi 0005_account_passwords_and_backups.sql.
-- Tanggal  : 2026-11-28
-- ============================================================================

DROP INDEX IF EXISTS idx_riwayat_cadangan_created_at;
DROP TABLE IF EXISTS riwayat_cadangan;

ALTER TABLE conf
  DROP COLUMN IF EXISTS notif_email_penerima;

ALTER TABLE akun
  DROP COLUMN IF EXISTS must_change_password;
