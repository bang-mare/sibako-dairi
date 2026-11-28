-- Tujuan          : Membatalkan migrasi 0002_indexes_and_rls_helpers.sql dengan menghapus indeks
--                   tambahan dan fungsi pembantu konteks sesi.
-- Tanggal         : 2026-11-27
-- Cara membatalkan: Pastikan kebijakan RLS di db/policies/ sudah dinonaktifkan terlebih dahulu.

DROP INDEX IF EXISTS idx_audit_logs_timestamp;
DROP INDEX IF EXISTS idx_attachments_target;
DROP INDEX IF EXISTS idx_klar_opd;
DROP INDEX IF EXISTS idx_f9_pegawai;
DROP INDEX IF EXISTS idx_f8_program;
DROP INDEX IF EXISTS idx_idp_pegawai;
DROP INDEX IF EXISTS idx_idp_nip;
DROP INDEX IF EXISTS idx_idp_opd;
DROP INDEX IF EXISTS idx_program_kebutuhan;
DROP INDEX IF EXISTS idx_profil_kebutuhan;
DROP INDEX IF EXISTS idx_profil_pegawai;
DROP INDEX IF EXISTS idx_profil_opd;
DROP INDEX IF EXISTS idx_pegawai_nip;
DROP INDEX IF EXISTS idx_pegawai_opd;

DROP FUNCTION IF EXISTS app_current_nip() CASCADE;
DROP FUNCTION IF EXISTS app_current_opd() CASCADE;
DROP FUNCTION IF EXISTS app_current_role() CASCADE;
DROP FUNCTION IF EXISTS app_current_user_id() CASCADE;
