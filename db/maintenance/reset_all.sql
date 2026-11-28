-- ============================================================================
-- SIBAKO DAIRI — Reset Data Operasional & Simulasi (Hanya DBA / Lingkungan Uji)
-- Deskripsi : Mengosongkan seluruh tabel data penyusunan HCDP/IDP untuk
--             pengisian ulang dari awal. Akun & konfigurasi utama dipertahankan
--             kecuali dihapus terpisah.
-- Peringatan: JANGAN dijalankan pada basis data produksi yang berisi data nyata!
-- Tanggal   : 2026-11-27
-- ============================================================================

TRUNCATE TABLE
  attachments,
  f9,
  idp,
  profil,
  f8,
  program,
  kebprio,
  klar,
  dok,
  forum,
  tugas,
  tim,
  pegawai,
  opd,
  audit_logs
CASCADE;
