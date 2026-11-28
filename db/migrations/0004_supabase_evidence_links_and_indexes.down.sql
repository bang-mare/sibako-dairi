-- ============================================================================
-- Tujuan   : Membatalkan migrasi 0004 (menghapus indeks baru, tabel sesi,
--            kolom tautan bukti/keterangan, dan mengembalikan constraint ukuran awal).
-- Tanggal  : 2026-11-28
-- ============================================================================

DROP INDEX IF EXISTS idx_sesi_expires_at;
DROP INDEX IF EXISTS idx_sesi_uid;
DROP INDEX IF EXISTS idx_klar_tanggal;
DROP INDEX IF EXISTS idx_forum_tanggal;
DROP INDEX IF EXISTS idx_dok_tanggal;
DROP INDEX IF EXISTS idx_idp_level;
DROP INDEX IF EXISTS idx_profil_nama;
DROP INDEX IF EXISTS idx_pegawai_status;
DROP INDEX IF EXISTS idx_pegawai_nama;

DROP TABLE IF EXISTS sesi;

ALTER TABLE attachments DROP CONSTRAINT IF EXISTS attachments_size_bytes_1mb_check;
ALTER TABLE attachments
  ADD CONSTRAINT attachments_size_bytes_check CHECK (size_bytes >= 0);

ALTER TABLE attachments
  DROP COLUMN IF EXISTS keterangan,
  DROP COLUMN IF EXISTS tautan_bukti;

ALTER TABLE dok
  DROP COLUMN IF EXISTS keterangan_bukti,
  DROP COLUMN IF EXISTS tautan_bukti;

ALTER TABLE idp
  DROP COLUMN IF EXISTS keterangan_bukti,
  DROP COLUMN IF EXISTS tautan_bukti;
