-- ============================================================================
-- SIBAKO DAIRI — Kebijakan Keamanan Row Level Security (PostgreSQL 14+ Murni)
-- Deskripsi : Mengaktifkan RLS pada SELURUH tabel serta menegakkan matriks hak
--             akses 4 peran (admin, opd, asn, pimpinan, belum) berbasis variabel
--             sesi PostgreSQL standar (app.current_*), tanpa fungsi khusus Supabase.
--             Setiap akses langsung dari peramban (tanpa konteks sesi dari server
--             Express) akan menghasilkan app_current_user_id() = '' dan DITOLAK.
-- Tanggal   : 2026-11-28
-- ============================================================================

ALTER TABLE schema_migrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE opd ENABLE ROW LEVEL SECURITY;
ALTER TABLE pegawai ENABLE ROW LEVEL SECURITY;
ALTER TABLE profil ENABLE ROW LEVEL SECURITY;
ALTER TABLE kebprio ENABLE ROW LEVEL SECURITY;
ALTER TABLE program ENABLE ROW LEVEL SECURITY;
ALTER TABLE idp ENABLE ROW LEVEL SECURITY;
ALTER TABLE f8 ENABLE ROW LEVEL SECURITY;
ALTER TABLE f9 ENABLE ROW LEVEL SECURITY;
ALTER TABLE tim ENABLE ROW LEVEL SECURITY;
ALTER TABLE tugas ENABLE ROW LEVEL SECURITY;
ALTER TABLE forum ENABLE ROW LEVEL SECURITY;
ALTER TABLE dok ENABLE ROW LEVEL SECURITY;
ALTER TABLE klar ENABLE ROW LEVEL SECURITY;
ALTER TABLE akun ENABLE ROW LEVEL SECURITY;
ALTER TABLE auth_credentials ENABLE ROW LEVEL SECURITY;
ALTER TABLE conf ENABLE ROW LEVEL SECURITY;
ALTER TABLE revoked_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE sesi ENABLE ROW LEVEL SECURITY;
ALTER TABLE attachments ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE riwayat_cadangan ENABLE ROW LEVEL SECURITY;

-- SCHEMA MIGRATIONS: hanya Admin/DBA server
DROP POLICY IF EXISTS schema_migrations_deny_direct ON schema_migrations;
CREATE POLICY schema_migrations_deny_direct ON schema_migrations FOR ALL USING (
  app_current_role() = 'admin'
) WITH CHECK (
  app_current_role() = 'admin'
);

-- AUTH CREDENTIALS: tertutup total bagi peramban & semua peran aplikasi; hanya konteks system_auth server
DROP POLICY IF EXISTS auth_credentials_system_only ON auth_credentials;
CREATE POLICY auth_credentials_system_only ON auth_credentials FOR ALL USING (
  app_current_role() = 'system_auth'
) WITH CHECK (
  app_current_role() = 'system_auth'
);

-- OPD: admin penuh; pimpinan baca semua; opd baca & ubah OPD miliknya sendiri
DROP POLICY IF EXISTS opd_select_policy ON opd;
CREATE POLICY opd_select_policy ON opd FOR SELECT USING (
  app_current_role() IN ('admin', 'pimpinan')
  OR (app_current_role() = 'opd' AND nama = app_current_opd())
);

DROP POLICY IF EXISTS opd_write_policy ON opd;
CREATE POLICY opd_write_policy ON opd FOR ALL USING (
  app_current_role() = 'admin'
  OR (app_current_role() = 'opd' AND nama = app_current_opd())
) WITH CHECK (
  app_current_role() = 'admin'
  OR (app_current_role() = 'opd' AND nama = app_current_opd())
);

-- PEGAWAI: admin penuh; pimpinan baca semua; opd kelola OPD sendiri; asn baca NIP sendiri
DROP POLICY IF EXISTS pegawai_select_policy ON pegawai;
CREATE POLICY pegawai_select_policy ON pegawai FOR SELECT USING (
  app_current_role() IN ('admin', 'pimpinan')
  OR (app_current_role() = 'opd' AND opd = app_current_opd())
  OR (app_current_role() = 'asn' AND nip = app_current_nip())
);

DROP POLICY IF EXISTS pegawai_write_policy ON pegawai;
CREATE POLICY pegawai_write_policy ON pegawai FOR ALL USING (
  app_current_role() = 'admin'
  OR (app_current_role() = 'opd' AND opd = app_current_opd())
) WITH CHECK (
  app_current_role() = 'admin'
  OR (app_current_role() = 'opd' AND opd = app_current_opd())
);

-- PROFIL KOMPETENSI: admin penuh; pimpinan baca semua; opd kelola OPD sendiri
DROP POLICY IF EXISTS profil_select_policy ON profil;
CREATE POLICY profil_select_policy ON profil FOR SELECT USING (
  app_current_role() IN ('admin', 'pimpinan')
  OR (app_current_role() = 'opd' AND opd = app_current_opd())
);

DROP POLICY IF EXISTS profil_write_policy ON profil;
CREATE POLICY profil_write_policy ON profil FOR ALL USING (
  app_current_role() = 'admin'
  OR (app_current_role() = 'opd' AND opd = app_current_opd())
) WITH CHECK (
  app_current_role() = 'admin'
  OR (app_current_role() = 'opd' AND opd = app_current_opd())
);

-- PRIORITAS FINAL (KEBPRIO): admin & pimpinan kelola; opd baca
DROP POLICY IF EXISTS kebprio_select_policy ON kebprio;
CREATE POLICY kebprio_select_policy ON kebprio FOR SELECT USING (
  app_current_role() IN ('admin', 'pimpinan', 'opd')
);

DROP POLICY IF EXISTS kebprio_write_policy ON kebprio;
CREATE POLICY kebprio_write_policy ON kebprio FOR ALL USING (
  app_current_role() IN ('admin', 'pimpinan')
) WITH CHECK (
  app_current_role() IN ('admin', 'pimpinan')
);

-- PROGRAM HCDP: admin penuh; pimpinan baca + verifikasi CLO/penetapan; opd baca
DROP POLICY IF EXISTS program_select_policy ON program;
CREATE POLICY program_select_policy ON program FOR SELECT USING (
  app_current_role() IN ('admin', 'pimpinan', 'opd')
);

DROP POLICY IF EXISTS program_write_policy ON program;
CREATE POLICY program_write_policy ON program FOR ALL USING (
  app_current_role() IN ('admin', 'pimpinan')
) WITH CHECK (
  app_current_role() IN ('admin', 'pimpinan')
);

-- IDP PEGAWAI: admin penuh; pimpinan baca; opd baca OPD sendiri; asn kelola NIP sendiri
DROP POLICY IF EXISTS idp_select_policy ON idp;
CREATE POLICY idp_select_policy ON idp FOR SELECT USING (
  app_current_role() IN ('admin', 'pimpinan')
  OR (app_current_role() = 'opd' AND opd = app_current_opd())
  OR (app_current_role() = 'asn' AND nip = app_current_nip())
);

DROP POLICY IF EXISTS idp_write_policy ON idp;
CREATE POLICY idp_write_policy ON idp FOR ALL USING (
  app_current_role() = 'admin'
  OR (app_current_role() = 'asn' AND nip = app_current_nip())
) WITH CHECK (
  app_current_role() = 'admin'
  OR (app_current_role() = 'asn' AND nip = app_current_nip())
);

-- EVALUASI F8, F9, TIM, FORUM, DOK: admin penuh; pimpinan & opd baca
DROP POLICY IF EXISTS f8_select_policy ON f8;
CREATE POLICY f8_select_policy ON f8 FOR SELECT USING (
  app_current_role() IN ('admin', 'pimpinan', 'opd')
);
DROP POLICY IF EXISTS f8_write_policy ON f8;
CREATE POLICY f8_write_policy ON f8 FOR ALL USING (app_current_role() = 'admin') WITH CHECK (app_current_role() = 'admin');

DROP POLICY IF EXISTS f9_select_policy ON f9;
CREATE POLICY f9_select_policy ON f9 FOR SELECT USING (
  app_current_role() IN ('admin', 'pimpinan', 'opd')
);
DROP POLICY IF EXISTS f9_write_policy ON f9;
CREATE POLICY f9_write_policy ON f9 FOR ALL USING (app_current_role() = 'admin') WITH CHECK (app_current_role() = 'admin');

DROP POLICY IF EXISTS tim_select_policy ON tim;
CREATE POLICY tim_select_policy ON tim FOR SELECT USING (
  app_current_role() IN ('admin', 'pimpinan', 'opd')
);
DROP POLICY IF EXISTS tim_write_policy ON tim;
CREATE POLICY tim_write_policy ON tim FOR ALL USING (app_current_role() = 'admin') WITH CHECK (app_current_role() = 'admin');

DROP POLICY IF EXISTS forum_select_policy ON forum;
CREATE POLICY forum_select_policy ON forum FOR SELECT USING (
  app_current_role() IN ('admin', 'pimpinan', 'opd')
);
DROP POLICY IF EXISTS forum_write_policy ON forum;
CREATE POLICY forum_write_policy ON forum FOR ALL USING (app_current_role() = 'admin') WITH CHECK (app_current_role() = 'admin');

DROP POLICY IF EXISTS dok_select_policy ON dok;
CREATE POLICY dok_select_policy ON dok FOR SELECT USING (
  app_current_role() IN ('admin', 'pimpinan', 'opd')
);
DROP POLICY IF EXISTS dok_write_policy ON dok;
CREATE POLICY dok_write_policy ON dok FOR ALL USING (app_current_role() = 'admin') WITH CHECK (app_current_role() = 'admin');

-- TUGAS / JADWAL MUNDUR: admin penuh; pimpinan, opd, asn baca
DROP POLICY IF EXISTS tugas_select_policy ON tugas;
CREATE POLICY tugas_select_policy ON tugas FOR SELECT USING (
  app_current_role() IN ('admin', 'pimpinan', 'opd', 'asn')
);
DROP POLICY IF EXISTS tugas_write_policy ON tugas;
CREATE POLICY tugas_write_policy ON tugas FOR ALL USING (app_current_role() = 'admin') WITH CHECK (app_current_role() = 'admin');

-- KLARIFIKASI OPD: admin penuh; pimpinan baca semua; opd kelola OPD sendiri
DROP POLICY IF EXISTS klar_select_policy ON klar;
CREATE POLICY klar_select_policy ON klar FOR SELECT USING (
  app_current_role() IN ('admin', 'pimpinan')
  OR (app_current_role() = 'opd' AND opd = app_current_opd())
);
DROP POLICY IF EXISTS klar_write_policy ON klar;
CREATE POLICY klar_write_policy ON klar FOR ALL USING (
  app_current_role() = 'admin'
  OR (app_current_role() = 'opd' AND opd = app_current_opd())
) WITH CHECK (
  app_current_role() = 'admin'
  OR (app_current_role() = 'opd' AND opd = app_current_opd())
);

-- AKUN: admin & system_auth kelola/baca; pengguna baca profil miliknya sendiri
DROP POLICY IF EXISTS akun_select_policy ON akun;
CREATE POLICY akun_select_policy ON akun FOR SELECT USING (
  app_current_role() IN ('admin', 'system_auth')
  OR (app_current_user_id() <> '' AND id = app_current_user_id())
);
DROP POLICY IF EXISTS akun_write_policy ON akun;
CREATE POLICY akun_write_policy ON akun FOR ALL USING (
  app_current_role() IN ('admin', 'system_auth')
) WITH CHECK (
  app_current_role() IN ('admin', 'system_auth')
);

-- KONFIGURASI: semua peran terautentikasi / system_auth baca; hanya admin ubah
DROP POLICY IF EXISTS conf_select_policy ON conf;
CREATE POLICY conf_select_policy ON conf FOR SELECT USING (
  app_current_user_id() <> '' OR app_current_role() = 'system_auth'
);
DROP POLICY IF EXISTS conf_write_policy ON conf;
CREATE POLICY conf_write_policy ON conf FOR ALL USING (app_current_role() = 'admin') WITH CHECK (app_current_role() = 'admin');

-- LAMPIRAN & TAUTAN BUKTI: admin penuh; pimpinan baca; opd baca dok & IDP OPD-nya; asn kelola lampiran IDP miliknya
DROP POLICY IF EXISTS attachments_select_policy ON attachments;
CREATE POLICY attachments_select_policy ON attachments FOR SELECT USING (
  app_current_role() IN ('admin', 'pimpinan')
  OR (
    app_current_role() = 'opd'
    AND (
      target_type = 'dok'
      OR (target_type = 'idp' AND EXISTS (SELECT 1 FROM idp i WHERE i.id = attachments.target_id AND i.opd = app_current_opd()))
    )
  )
  OR (
    app_current_role() = 'asn'
    AND target_type = 'idp'
    AND EXISTS (SELECT 1 FROM idp i WHERE i.id = attachments.target_id AND i.nip = app_current_nip())
  )
);

DROP POLICY IF EXISTS attachments_write_policy ON attachments;
CREATE POLICY attachments_write_policy ON attachments FOR ALL USING (
  app_current_role() = 'admin'
  OR (
    app_current_role() = 'asn'
    AND target_type = 'idp'
    AND EXISTS (SELECT 1 FROM idp i WHERE i.id = attachments.target_id AND i.nip = app_current_nip())
  )
) WITH CHECK (
  app_current_role() = 'admin'
  OR (
    app_current_role() = 'asn'
    AND target_type = 'idp'
    AND EXISTS (SELECT 1 FROM idp i WHERE i.id = attachments.target_id AND i.nip = app_current_nip())
  )
);

-- JEJAK AUDIT: hanya admin yang membaca; penyisipan dilakukan oleh sesi terautentikasi / system_auth
DROP POLICY IF EXISTS audit_logs_select_policy ON audit_logs;
CREATE POLICY audit_logs_select_policy ON audit_logs FOR SELECT USING (
  app_current_role() = 'admin'
);

DROP POLICY IF EXISTS audit_logs_insert_policy ON audit_logs;
CREATE POLICY audit_logs_insert_policy ON audit_logs FOR INSERT WITH CHECK (
  app_current_user_id() <> '' OR app_current_role() = 'system_auth'
);

-- SESI & TOKEN DICABUT (LOGOUT): hanya server/system_auth, admin, atau pemilik sesi
DROP POLICY IF EXISTS revoked_sessions_select_policy ON revoked_sessions;
CREATE POLICY revoked_sessions_select_policy ON revoked_sessions FOR SELECT USING (
  app_current_role() IN ('admin', 'system_auth')
  OR (app_current_user_id() <> '' AND uid = app_current_user_id())
);

DROP POLICY IF EXISTS revoked_sessions_write_policy ON revoked_sessions;
CREATE POLICY revoked_sessions_write_policy ON revoked_sessions FOR ALL USING (
  app_current_role() IN ('admin', 'system_auth')
  OR (app_current_user_id() <> '' AND uid = app_current_user_id())
) WITH CHECK (
  app_current_role() IN ('admin', 'system_auth')
  OR (app_current_user_id() <> '' AND uid = app_current_user_id())
);

DROP POLICY IF EXISTS sesi_select_policy ON sesi;
CREATE POLICY sesi_select_policy ON sesi FOR SELECT USING (
  app_current_role() IN ('admin', 'system_auth')
  OR (app_current_user_id() <> '' AND uid = app_current_user_id())
);

DROP POLICY IF EXISTS sesi_write_policy ON sesi;
CREATE POLICY sesi_write_policy ON sesi FOR ALL USING (
  app_current_role() IN ('admin', 'system_auth')
  OR (app_current_user_id() <> '' AND uid = app_current_user_id())
) WITH CHECK (
  app_current_role() IN ('admin', 'system_auth')
  OR (app_current_user_id() <> '' AND uid = app_current_user_id())
);

-- RIWAYAT CADANGAN: hanya Admin BKPSDM yang dapat membaca dan mencatat riwayat cadangan/pemulihan
DROP POLICY IF EXISTS riwayat_cadangan_admin_policy ON riwayat_cadangan;
CREATE POLICY riwayat_cadangan_admin_policy ON riwayat_cadangan FOR ALL USING (
  app_current_role() = 'admin'
) WITH CHECK (
  app_current_role() = 'admin'
);
