-- ============================================================================
-- Tujuan   : Menambahkan kolom must_change_password pada akun, kolom
--            notif_email_penerima pada conf, serta tabel riwayat_cadangan
--            untuk mencatat pencadangan dan pemulihan data oleh Admin BKPSDM.
-- Tanggal  : 2026-11-28
-- Rollback : Jalankan db/migrations/0005_account_passwords_and_backups.down.sql
-- ============================================================================

ALTER TABLE akun
  ADD COLUMN IF NOT EXISTS must_change_password BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE conf
  ADD COLUMN IF NOT EXISTS notif_email_penerima TEXT NOT NULL DEFAULT '';

CREATE TABLE IF NOT EXISTS riwayat_cadangan (
  id          TEXT PRIMARY KEY,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  actor_id    TEXT NOT NULL,
  actor_name  TEXT NOT NULL,
  format      TEXT NOT NULL CHECK (format IN ('json', 'xlsx', 'restore')),
  file_name   TEXT NOT NULL DEFAULT '',
  total_rows  INTEGER NOT NULL DEFAULT 0 CHECK (total_rows >= 0),
  notes       TEXT NOT NULL DEFAULT ''
);

CREATE INDEX IF NOT EXISTS idx_riwayat_cadangan_created_at ON riwayat_cadangan (created_at DESC);
