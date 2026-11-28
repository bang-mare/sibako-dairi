-- Mengosongkan tabel operasional sebelum memulihkan data dari berkas cadangan
-- tanpa menghapus akun, kredensial autentikasi, pengaturan, sesi, maupun audit.
TRUNCATE TABLE
  f9,
  idp,
  profil,
  program,
  kebprio,
  f8,
  pegawai,
  opd,
  tim,
  tugas,
  forum,
  dok,
  klar,
  attachments;
