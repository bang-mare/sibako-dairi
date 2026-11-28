-- ============================================================================
-- SIBAKO DAIRI — Pembersihan Data Contoh Fiktif (demo = TRUE)
-- Deskripsi : Menghapus seluruh baris berlabel demo = TRUE dalam urutan relasi
--             aman tanpa menghapus data nyata, akun pengguna, maupun pengaturan.
-- Tanggal   : 2026-11-27
-- ============================================================================

DELETE FROM f9 WHERE demo = TRUE;
DELETE FROM idp WHERE demo = TRUE;
DELETE FROM profil WHERE demo = TRUE;
DELETE FROM program WHERE demo = TRUE;
DELETE FROM kebprio WHERE demo = TRUE;
DELETE FROM f8 WHERE demo = TRUE;
DELETE FROM pegawai WHERE demo = TRUE;
DELETE FROM opd WHERE demo = TRUE;
DELETE FROM tim WHERE demo = TRUE;
DELETE FROM tugas WHERE demo = TRUE;
DELETE FROM forum WHERE demo = TRUE;
DELETE FROM dok WHERE demo = TRUE;
DELETE FROM klar WHERE demo = TRUE;
