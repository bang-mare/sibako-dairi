-- ============================================================================
-- SIBAKO DAIRI — Data Awal Konfigurasi Sistem Dasar
-- Deskripsi : Mengisi baris pengaturan bawaan (conf.id = 'main').
--             Tidak menyertakan akun bawaan maupun kata sandi bawaan apa pun.
--             Akun Admin pertama dibuat melalui ADMIN_EMAIL & ADMIN_INITIAL_PASSWORD
--             saat basis data masih kosong.
-- Tanggal   : 2026-11-27
-- ============================================================================

INSERT INTO conf (
  id, tahun_awal, batas, kontak, target_sk, libur,
  jp_minimum_pns, jp_batas_pppk,
  ambang_tinggi, ambang_sedang, porsi_tinggi, porsi_sedang,
  ambang_f7_sesuai, ambang_f7_tidak, batas_anggaran_f7,
  ambang_f8_baik, ambang_f9_tinggi, ambang_f9_sedang,
  alur_surat, allowed_register_domains
)
VALUES (
  'main', 2027, '', 'Tim Pengembangan Kompetensi BKPSDM Dairi', '2027-05-14', '',
  20, NULL,
  2.5, 1.5, 0.333333, 0.166667,
  0.8, 0.5, 1.05,
  3.0, 3.5, 2.5,
  'Kepala BKPSDM', ''
)
ON CONFLICT (id) DO NOTHING;
