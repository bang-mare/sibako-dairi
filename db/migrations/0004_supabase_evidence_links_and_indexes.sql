-- ============================================================================
-- Tujuan   : Menambahkan kolom tautan bukti Google Drive & keterangan pada tabel
--            idp, dok, dan attachments; membatasi ukuran berkas lampiran maks. 1 MB;
--            menambahkan tabel sesi & indeks kinerja pencarian untuk ribuan data.
-- Tanggal  : 2026-11-28
-- Rollback : Jalankan db/migrations/0004_supabase_evidence_links_and_indexes.down.sql
-- ============================================================================

-- 1. Tautan bukti & keterangan pada IDP dan Dokumen
ALTER TABLE idp
  ADD COLUMN IF NOT EXISTS tautan_bukti TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS keterangan_bukti TEXT NOT NULL DEFAULT '';

ALTER TABLE dok
  ADD COLUMN IF NOT EXISTS tautan_bukti TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS keterangan_bukti TEXT NOT NULL DEFAULT '';

-- 2. Tautan bukti, keterangan, dan batas ukuran berkas maksimal 1 MB (1048576 byte) pada attachments
ALTER TABLE attachments
  ADD COLUMN IF NOT EXISTS tautan_bukti TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS keterangan TEXT NOT NULL DEFAULT '';

ALTER TABLE attachments
  ALTER COLUMN mime_type SET DEFAULT '',
  ALTER COLUMN storage_key SET DEFAULT '';

ALTER TABLE attachments DROP CONSTRAINT IF EXISTS attachments_size_bytes_check;
ALTER TABLE attachments DROP CONSTRAINT IF EXISTS attachments_size_bytes_1mb_check;
ALTER TABLE attachments
  ADD CONSTRAINT attachments_size_bytes_1mb_check CHECK (size_bytes >= 0 AND size_bytes <= 1048576);

-- 3. Tabel sesi aktif & pencabutan sesi terstruktur (melengkapi revoked_sessions)
CREATE TABLE IF NOT EXISTS sesi (
  jti         TEXT PRIMARY KEY,
  uid         TEXT NOT NULL REFERENCES akun(id) ON DELETE CASCADE,
  issued_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at  TIMESTAMPTZ NOT NULL,
  revoked_at  TIMESTAMPTZ,
  ip_address  TEXT NOT NULL DEFAULT ''
);

-- 4. Indeks kinerja pencarian, paginasi server, dan filter tanggal
CREATE INDEX IF NOT EXISTS idx_pegawai_nama ON pegawai (nama);
CREATE INDEX IF NOT EXISTS idx_pegawai_status ON pegawai (status);
CREATE INDEX IF NOT EXISTS idx_profil_nama ON profil (nama);
CREATE INDEX IF NOT EXISTS idx_idp_level ON idp (level);
CREATE INDEX IF NOT EXISTS idx_dok_tanggal ON dok (tanggal);
CREATE INDEX IF NOT EXISTS idx_forum_tanggal ON forum (tanggal);
CREATE INDEX IF NOT EXISTS idx_klar_tanggal ON klar (tanggal);
CREATE INDEX IF NOT EXISTS idx_sesi_uid ON sesi (uid);
CREATE INDEX IF NOT EXISTS idx_sesi_expires_at ON sesi (expires_at);
