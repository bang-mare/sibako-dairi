-- Tujuan          : Menambahkan indeks kinerja untuk pencarian OPD/NIP/kebutuhan/audit serta
--                   fungsi pembantu konteks sesi PostgreSQL standar (tanpa fungsi vendor).
-- Tanggal         : 2026-11-27
-- Cara membatalkan: Jalankan pasangan 0002_indexes_and_rls_helpers.down.sql.

CREATE OR REPLACE FUNCTION app_current_user_id()
RETURNS TEXT
LANGUAGE sql
STABLE
AS $$
  SELECT COALESCE(NULLIF(current_setting('app.current_user_id', true), ''), '');
$$;

CREATE OR REPLACE FUNCTION app_current_role()
RETURNS TEXT
LANGUAGE sql
STABLE
AS $$
  SELECT COALESCE(NULLIF(current_setting('app.current_role', true), ''), 'belum');
$$;

CREATE OR REPLACE FUNCTION app_current_opd()
RETURNS TEXT
LANGUAGE sql
STABLE
AS $$
  SELECT COALESCE(NULLIF(current_setting('app.current_opd', true), ''), '');
$$;

CREATE OR REPLACE FUNCTION app_current_nip()
RETURNS TEXT
LANGUAGE sql
STABLE
AS $$
  SELECT COALESCE(NULLIF(current_setting('app.current_nip', true), ''), '');
$$;

CREATE INDEX IF NOT EXISTS idx_pegawai_opd ON pegawai (opd);
CREATE INDEX IF NOT EXISTS idx_pegawai_nip ON pegawai (nip);
CREATE INDEX IF NOT EXISTS idx_profil_opd ON profil (opd);
CREATE INDEX IF NOT EXISTS idx_profil_pegawai ON profil (pegawai_id);
CREATE INDEX IF NOT EXISTS idx_profil_kebutuhan ON profil (kebutuhan);
CREATE INDEX IF NOT EXISTS idx_program_kebutuhan ON program (kebutuhan);
CREATE INDEX IF NOT EXISTS idx_idp_opd ON idp (opd);
CREATE INDEX IF NOT EXISTS idx_idp_nip ON idp (nip);
CREATE INDEX IF NOT EXISTS idx_idp_pegawai ON idp (pegawai_id);
CREATE INDEX IF NOT EXISTS idx_f8_program ON f8 (program);
CREATE INDEX IF NOT EXISTS idx_f9_pegawai ON f9 (pegawai_id);
CREATE INDEX IF NOT EXISTS idx_klar_opd ON klar (opd);
CREATE INDEX IF NOT EXISTS idx_attachments_target ON attachments (target_type, target_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_timestamp ON audit_logs (timestamp DESC);
