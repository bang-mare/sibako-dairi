-- ============================================================================
-- SIBAKO DAIRI — Skrip Verifikasi Basis Data & Integritas Data
-- Deskripsi : Menghitung jumlah baris tiap tabel (22 tabel) dan memeriksa
--             integritas relasi, duplikasi NIP/email, dan konfigurasi utama.
-- Tanggal   : 2026-11-28
-- ============================================================================

SELECT tabel, jumlah_baris
FROM (
  SELECT 1 AS urutan, 'schema_migrations' AS tabel, COUNT(*)::BIGINT AS jumlah_baris FROM schema_migrations
  UNION ALL SELECT 2, 'opd', COUNT(*) FROM opd
  UNION ALL SELECT 3, 'pegawai', COUNT(*) FROM pegawai
  UNION ALL SELECT 4, 'profil', COUNT(*) FROM profil
  UNION ALL SELECT 5, 'kebprio', COUNT(*) FROM kebprio
  UNION ALL SELECT 6, 'program', COUNT(*) FROM program
  UNION ALL SELECT 7, 'idp', COUNT(*) FROM idp
  UNION ALL SELECT 8, 'f8', COUNT(*) FROM f8
  UNION ALL SELECT 9, 'f9', COUNT(*) FROM f9
  UNION ALL SELECT 10, 'tim', COUNT(*) FROM tim
  UNION ALL SELECT 11, 'tugas', COUNT(*) FROM tugas
  UNION ALL SELECT 12, 'forum', COUNT(*) FROM forum
  UNION ALL SELECT 13, 'dok', COUNT(*) FROM dok
  UNION ALL SELECT 14, 'klar', COUNT(*) FROM klar
  UNION ALL SELECT 15, 'akun', COUNT(*) FROM akun
  UNION ALL SELECT 16, 'auth_credentials', COUNT(*) FROM auth_credentials
  UNION ALL SELECT 17, 'conf', COUNT(*) FROM conf
  UNION ALL SELECT 18, 'attachments', COUNT(*) FROM attachments
  UNION ALL SELECT 19, 'audit_logs', COUNT(*) FROM audit_logs
  UNION ALL SELECT 20, 'revoked_sessions', COUNT(*) FROM revoked_sessions
  UNION ALL SELECT 21, 'sesi', COUNT(*) FROM sesi
  UNION ALL SELECT 22, 'riwayat_cadangan', COUNT(*) FROM riwayat_cadangan
) AS ringkasan
ORDER BY urutan;

-- Pemeriksaan integritas & anomali data (seharusnya seluruh nilai temuan = 0 dan conf_main_ada = 1)
SELECT 'conf_main_ada' AS pemeriksaan, COUNT(*)::BIGINT AS nilai FROM conf WHERE id = 'main'
UNION ALL
SELECT 'pegawai_nip_duplikat', COUNT(*) FROM (SELECT nip FROM pegawai GROUP BY nip HAVING COUNT(*) > 1) AS d
UNION ALL
SELECT 'akun_email_duplikat', COUNT(*) FROM (SELECT LOWER(email) FROM akun GROUP BY LOWER(email) HAVING COUNT(*) > 1) AS e
UNION ALL
SELECT 'profil_tanpa_pegawai', COUNT(*) FROM profil pr LEFT JOIN pegawai pg ON pg.id = pr.pegawai_id WHERE pg.id IS NULL
UNION ALL
SELECT 'idp_tanpa_pegawai', COUNT(*) FROM idp i LEFT JOIN pegawai pg ON pg.id = i.pegawai_id WHERE pg.id IS NULL
UNION ALL
SELECT 'f9_tanpa_pegawai', COUNT(*) FROM f9 f LEFT JOIN pegawai pg ON pg.id = f.pegawai_id WHERE pg.id IS NULL
UNION ALL
SELECT 'lampiran_idp_yatim', COUNT(*) FROM attachments a LEFT JOIN idp i ON i.id = a.target_id WHERE a.target_type = 'idp' AND i.id IS NULL
UNION ALL
SELECT 'lampiran_dok_yatim', COUNT(*) FROM attachments a LEFT JOIN dok d ON d.id = a.target_id WHERE a.target_type = 'dok' AND d.id IS NULL
UNION ALL
SELECT 'baris_demo_aktif', (
  (SELECT COUNT(*) FROM opd WHERE demo = TRUE) +
  (SELECT COUNT(*) FROM pegawai WHERE demo = TRUE) +
  (SELECT COUNT(*) FROM profil WHERE demo = TRUE) +
  (SELECT COUNT(*) FROM program WHERE demo = TRUE) +
  (SELECT COUNT(*) FROM idp WHERE demo = TRUE)
);
