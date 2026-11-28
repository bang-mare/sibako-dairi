-- ============================================================================
-- SIBAKO DAIRI — Data Contoh Fiktif (Seluruh Baris Berlabel demo = TRUE)
-- Deskripsi : Mengisi data simulasi contoh sesuai 03_Data_Contoh_Fiktif.json,
--             terpisah dari data nyata. Aman dijalankan berulang (idempoten).
-- Tanggal   : 2026-11-27
-- ============================================================================

INSERT INTO opd (id, nama, c1, c2, c3, c4, kontak, catatan, demo) VALUES
  ('o01', 'OPD-01 (contoh)', TRUE, TRUE, TRUE, TRUE, '', '', TRUE),
  ('o02', 'OPD-02 (contoh)', TRUE, TRUE, TRUE, TRUE, '', '', TRUE),
  ('o03', 'OPD-03 (contoh)', TRUE, TRUE, TRUE, TRUE, '', '', TRUE),
  ('o04', 'OPD-04 (contoh)', TRUE, TRUE, TRUE, TRUE, '', '', TRUE),
  ('o05', 'OPD-05 (contoh)', TRUE, TRUE, TRUE, TRUE, '', '', TRUE),
  ('o06', 'OPD-06 (contoh)', TRUE, TRUE, TRUE, FALSE, '', 'Menunggu kelengkapan', TRUE),
  ('o07', 'OPD-07 (contoh)', TRUE, FALSE, TRUE, FALSE, '', 'Menunggu kelengkapan', TRUE),
  ('o08', 'OPD-08 (contoh)', FALSE, FALSE, FALSE, FALSE, '', 'Menunggu kelengkapan', TRUE)
ON CONFLICT (id) DO NOTHING;

INSERT INTO pegawai (id, nama, nip, opd, status, jabatan, pendidikan, jp_lalu, demo) VALUES
  ('g01', 'Pegawai Contoh 01', 'CTH000000000000001', 'OPD-01 (contoh)', 'PPPK', 'Analis', 'D3', 16, TRUE),
  ('g02', 'Pegawai Contoh 02', 'CTH000000000000002', 'OPD-02 (contoh)', 'PNS', 'Pengelola', 'D3', 12, TRUE),
  ('g03', 'Pegawai Contoh 03', 'CTH000000000000003', 'OPD-03 (contoh)', 'PNS', 'Pranata Komputer', 'S2', 16, TRUE),
  ('g04', 'Pegawai Contoh 04', 'CTH000000000000004', 'OPD-04 (contoh)', 'PNS', 'Bendahara', 'S1', 4, TRUE),
  ('g05', 'Pegawai Contoh 05', 'CTH000000000000005', 'OPD-05 (contoh)', 'PNS', 'Kepala Seksi', 'S2', 12, TRUE),
  ('g06', 'Pegawai Contoh 06', 'CTH000000000000006', 'OPD-06 (contoh)', 'PPPK', 'Pelaksana', 'S2', 16, TRUE),
  ('g07', 'Pegawai Contoh 07', 'CTH000000000000007', 'OPD-07 (contoh)', 'PNS', 'Analis', 'S1', 0, TRUE),
  ('g08', 'Pegawai Contoh 08', 'CTH000000000000008', 'OPD-08 (contoh)', 'PNS', 'Pengelola', 'D3', 8, TRUE),
  ('g09', 'Pegawai Contoh 09', 'CTH000000000000009', 'OPD-01 (contoh)', 'PNS', 'Pranata Komputer', 'S1', 0, TRUE),
  ('g10', 'Pegawai Contoh 10', 'CTH000000000000010', 'OPD-02 (contoh)', 'PNS', 'Bendahara', 'S2', 20, TRUE),
  ('g11', 'Pegawai Contoh 11', 'CTH000000000000011', 'OPD-03 (contoh)', 'PPPK', 'Kepala Seksi', 'S2', 0, TRUE),
  ('g12', 'Pegawai Contoh 12', 'CTH000000000000012', 'OPD-04 (contoh)', 'PNS', 'Pelaksana', 'S2', 12, TRUE),
  ('g13', 'Pegawai Contoh 13', 'CTH000000000000013', 'OPD-05 (contoh)', 'PNS', 'Analis', 'D3', 20, TRUE),
  ('g14', 'Pegawai Contoh 14', 'CTH000000000000014', 'OPD-06 (contoh)', 'PNS', 'Pengelola', 'S2', 16, TRUE),
  ('g15', 'Pegawai Contoh 15', 'CTH000000000000015', 'OPD-07 (contoh)', 'PNS', 'Pranata Komputer', 'S2', 4, TRUE),
  ('g16', 'Pegawai Contoh 16', 'CTH000000000000016', 'OPD-08 (contoh)', 'PPPK', 'Bendahara', 'S2', 0, TRUE),
  ('g17', 'Pegawai Contoh 17', 'CTH000000000000017', 'OPD-01 (contoh)', 'PNS', 'Kepala Seksi', 'S2', 0, TRUE),
  ('g18', 'Pegawai Contoh 18', 'CTH000000000000018', 'OPD-02 (contoh)', 'PNS', 'Pelaksana', 'S1', 0, TRUE),
  ('g19', 'Pegawai Contoh 19', 'CTH000000000000019', 'OPD-03 (contoh)', 'PNS', 'Analis', 'S1', 4, TRUE),
  ('g20', 'Pegawai Contoh 20', 'CTH000000000000020', 'OPD-04 (contoh)', 'PNS', 'Pengelola', 'S2', 0, TRUE),
  ('g21', 'Pegawai Contoh 21', 'CTH000000000000021', 'OPD-05 (contoh)', 'PPPK', 'Pranata Komputer', 'D3', 8, TRUE),
  ('g22', 'Pegawai Contoh 22', 'CTH000000000000022', 'OPD-06 (contoh)', 'PNS', 'Bendahara', 'D3', 16, TRUE),
  ('g23', 'Pegawai Contoh 23', 'CTH000000000000023', 'OPD-07 (contoh)', 'PNS', 'Kepala Seksi', 'S1', 16, TRUE),
  ('g24', 'Pegawai Contoh 24', 'CTH000000000000024', 'OPD-08 (contoh)', 'PNS', 'Pelaksana', 'S1', 20, TRUE)
ON CONFLICT (id) DO NOTHING;

INSERT INTO profil (id, pegawai_id, nama, nip, opd, kebutuhan, jenis, aspek, skor_k, skor_kinerja, level, demo) VALUES
  ('k01', 'g01', 'Pegawai Contoh 01', 'CTH000000000000001', 'OPD-01 (contoh)', 'Analisis kebutuhan pelatihan', 'Teknis', 'Keterampilan', 2, 3, 'Teknis', TRUE),
  ('k02', 'g02', 'Pegawai Contoh 02', 'CTH000000000000002', 'OPD-02 (contoh)', 'Penyusunan laporan kinerja dan SKP', 'Teknis', 'Keterampilan', 1, 3, 'Strategis', TRUE),
  ('k03', 'g03', 'Pegawai Contoh 03', 'CTH000000000000003', 'OPD-03 (contoh)', 'Pengelolaan keuangan dan pengadaan', 'Teknis', 'Pengetahuan', 2, 3, 'Strategis', TRUE),
  ('k04', 'g04', 'Pegawai Contoh 04', 'CTH000000000000004', 'OPD-04 (contoh)', 'Kepemimpinan dan pengelolaan tim', 'Manajerial', 'Perilaku', 1, 2, 'Operasional', TRUE),
  ('k05', 'g05', 'Pegawai Contoh 05', 'CTH000000000000005', 'OPD-05 (contoh)', 'Pelayanan publik yang responsif', 'Sosial Kultural', 'Perilaku', 2, 2, 'Teknis', TRUE),
  ('k06', 'g06', 'Pegawai Contoh 06', 'CTH000000000000006', 'OPD-06 (contoh)', 'Analisis kebutuhan pelatihan', 'Teknis', 'Keterampilan', 1, 1, 'Operasional', TRUE),
  ('k07', 'g07', 'Pegawai Contoh 07', 'CTH000000000000007', 'OPD-07 (contoh)', 'Pengelolaan keuangan dan pengadaan', 'Teknis', 'Pengetahuan', 1, 2, 'Operasional', TRUE),
  ('k08', 'g08', 'Pegawai Contoh 08', 'CTH000000000000008', 'OPD-08 (contoh)', 'Perencanaan dan penganggaran berbasis kinerja', 'Manajerial', 'Pengetahuan', 1, 1, 'Strategis', TRUE),
  ('k09', 'g09', 'Pegawai Contoh 09', 'CTH000000000000009', 'OPD-01 (contoh)', 'Kepemimpinan dan pengelolaan tim', 'Manajerial', 'Perilaku', 1, 2, 'Teknis', TRUE),
  ('k10', 'g10', 'Pegawai Contoh 10', 'CTH000000000000010', 'OPD-02 (contoh)', 'Analisis kebutuhan pelatihan', 'Teknis', 'Keterampilan', 1, 3, 'Operasional', TRUE),
  ('k11', 'g11', 'Pegawai Contoh 11', 'CTH000000000000011', 'OPD-03 (contoh)', 'Penyusunan laporan kinerja dan SKP', 'Teknis', 'Keterampilan', 3, 3, 'Teknis', TRUE),
  ('k12', 'g12', 'Pegawai Contoh 12', 'CTH000000000000012', 'OPD-04 (contoh)', 'Pengelolaan keuangan dan pengadaan', 'Teknis', 'Pengetahuan', 3, 2, 'Strategis', TRUE),
  ('k13', 'g13', 'Pegawai Contoh 13', 'CTH000000000000013', 'OPD-05 (contoh)', 'Kepemimpinan dan pengelolaan tim', 'Manajerial', 'Perilaku', 2, 2, 'Teknis', TRUE),
  ('k14', 'g14', 'Pegawai Contoh 14', 'CTH000000000000014', 'OPD-06 (contoh)', 'Pelayanan publik yang responsif', 'Sosial Kultural', 'Perilaku', 2, 2, 'Teknis', TRUE),
  ('k15', 'g15', 'Pegawai Contoh 15', 'CTH000000000000015', 'OPD-07 (contoh)', 'Analisis kebutuhan pelatihan', 'Teknis', 'Keterampilan', 3, 1, 'Teknis', TRUE),
  ('k16', 'g16', 'Pegawai Contoh 16', 'CTH000000000000016', 'OPD-08 (contoh)', 'Pengelolaan keuangan dan pengadaan', 'Teknis', 'Pengetahuan', 2, 1, 'Teknis', TRUE),
  ('k17', 'g17', 'Pegawai Contoh 17', 'CTH000000000000017', 'OPD-01 (contoh)', 'Perencanaan dan penganggaran berbasis kinerja', 'Manajerial', 'Pengetahuan', 1, 3, 'Operasional', TRUE),
  ('k18', 'g18', 'Pegawai Contoh 18', 'CTH000000000000018', 'OPD-02 (contoh)', 'Kepemimpinan dan pengelolaan tim', 'Manajerial', 'Perilaku', 2, 2, 'Operasional', TRUE),
  ('k19', 'g19', 'Pegawai Contoh 19', 'CTH000000000000019', 'OPD-03 (contoh)', 'Analisis kebutuhan pelatihan', 'Teknis', 'Keterampilan', 3, 2, 'Strategis', TRUE),
  ('k20', 'g20', 'Pegawai Contoh 20', 'CTH000000000000020', 'OPD-04 (contoh)', 'Penyusunan laporan kinerja dan SKP', 'Teknis', 'Keterampilan', 2, 3, 'Strategis', TRUE),
  ('k21', 'g21', 'Pegawai Contoh 21', 'CTH000000000000021', 'OPD-05 (contoh)', 'Pengelolaan keuangan dan pengadaan', 'Teknis', 'Pengetahuan', 3, 1, 'Operasional', TRUE),
  ('k22', 'g22', 'Pegawai Contoh 22', 'CTH000000000000022', 'OPD-06 (contoh)', 'Kepemimpinan dan pengelolaan tim', 'Manajerial', 'Perilaku', 3, 2, 'Teknis', TRUE),
  ('k23', 'g23', 'Pegawai Contoh 23', 'CTH000000000000023', 'OPD-07 (contoh)', 'Pelayanan publik yang responsif', 'Sosial Kultural', 'Perilaku', 2, 2, 'Teknis', TRUE),
  ('k24', 'g24', 'Pegawai Contoh 24', 'CTH000000000000024', 'OPD-08 (contoh)', 'Analisis kebutuhan pelatihan', 'Teknis', 'Keterampilan', 2, 2, 'Operasional', TRUE)
ON CONFLICT (id) DO NOTHING;

INSERT INTO program (
  id, kebutuhan, jenis, level, metode, tujuan, sasaran, jalur, penyelenggara, biaya,
  status_clo, status_tetap, p1, p2, p3, p4, p5,
  real_peserta, jp_rencana, jp_real, ang_rencana, ang_real, waktu_ok, metode_ok, kendala, rek, demo
) VALUES
  ('r1', 'Analisis kebutuhan pelatihan', 'Teknis', 'Operasional', 'Pengalaman', 'Pegawai mampu menerapkan kompetensi pada tugas [contoh]', 'Pegawai terkait', 'Pelatihan Nonklasikal', 'BKPSDM; mitra', 800000, 'Disetujui', 'Ditetapkan', 4, 4, 3, 3, 2, 4, 20, 20, 3200000, 3000000, 'Ya', 'Ya', 'Jadwal tepat', 'Lanjutkan', TRUE),
  ('r2', 'Penyusunan laporan kinerja dan SKP', 'Teknis', 'Operasional', 'Pengalaman', 'Pegawai mampu menerapkan kompetensi pada tugas [contoh]', 'Pegawai terkait', 'Pelatihan Nonklasikal', 'BKPSDM; mitra', 600000, 'Disetujui', 'Ditetapkan', 5, 4, 4, 3, 2, 5, 24, 22, 3000000, 2900000, 'Ya', 'Ya', '', 'Lanjutkan', TRUE),
  ('r3', 'Pengelolaan keuangan dan pengadaan', 'Teknis', 'Teknis', 'Formal', 'Pegawai mampu menerapkan kompetensi pada tugas [contoh]', 'Pegawai terkait', 'Pelatihan Klasikal', 'BKPSDM; mitra', 3500000, 'Disetujui', 'Ditetapkan', 4, 3, 2, 2, 1, 3, 32, 24, 14000000, 9000000, 'Tidak', 'Ya', 'Satu peserta berhalangan', 'Jadwalkan susulan', TRUE),
  ('r4', 'Perencanaan dan penganggaran berbasis kinerja', 'Manajerial', 'Strategis', 'Formal', 'Pegawai mampu menerapkan kompetensi pada tugas [contoh]', 'Pegawai terkait', 'Pelatihan Klasikal', 'BKPSDM; mitra', 2500000, 'Disetujui', 'Ditunda', 4, 3, 2, 2, 1, NULL, NULL, NULL, NULL, NULL, '', '', '', '', TRUE),
  ('r5', 'Kepemimpinan dan pengelolaan tim', 'Manajerial', 'Strategis', 'Pengalaman', 'Pegawai mampu menerapkan kompetensi pada tugas [contoh]', 'Pegawai terkait', 'Pelatihan Nonklasikal', 'BKPSDM; mitra', 1200000, 'Revisi', 'Belum', 2, 2, 1, 1, 1, NULL, NULL, NULL, NULL, NULL, '', '', '', '', TRUE)
ON CONFLICT (id) DO NOTHING;

INSERT INTO idp (
  id, pegawai_id, nama, nip, opd, kompetensi, bentuk, jp, triwulan, level,
  keputusan, real_jp, status_real, kelompok, demo
) VALUES
  ('i01', 'g01', 'Pegawai Contoh 01', 'CTH000000000000001', 'OPD-01 (contoh)', 'Analisis kebutuhan pelatihan', 'Keterampilan', 28, 'III', 'Teknis', 'Disetujui', 26, 'Sebagian', 'Pengembangan Kompetensi', TRUE),
  ('i02', 'g02', 'Pegawai Contoh 02', 'CTH000000000000002', 'OPD-02 (contoh)', 'Penyusunan laporan kinerja dan SKP', 'Keterampilan', 20, 'I', 'Operasional', 'Disetujui', 14, 'Sebagian', 'Pengembangan Kompetensi', TRUE),
  ('i03', 'g03', 'Pegawai Contoh 03', 'CTH000000000000003', 'OPD-03 (contoh)', 'Pengelolaan keuangan dan pengadaan', 'Pengetahuan', 24, 'III', 'Operasional', 'Disetujui', 14, 'Sebagian', 'Pengembangan Kompetensi', TRUE),
  ('i04', 'g04', 'Pegawai Contoh 04', 'CTH000000000000004', 'OPD-04 (contoh)', 'Analisis kebutuhan pelatihan', 'Keterampilan', 24, 'I', 'Teknis', 'Disetujui', 20, 'Sebagian', 'Pengembangan Kompetensi', TRUE),
  ('i05', 'g05', 'Pegawai Contoh 05', 'CTH000000000000005', 'OPD-05 (contoh)', 'Penyusunan laporan kinerja dan SKP', 'Keterampilan', 20, 'III', 'Strategis', 'Disetujui', 15, 'Sebagian', 'Pengembangan Kompetensi', TRUE),
  ('i06', 'g06', 'Pegawai Contoh 06', 'CTH000000000000006', 'OPD-06 (contoh)', 'Pengelolaan keuangan dan pengadaan', 'Pengetahuan', 20, 'III', 'Operasional', 'Disetujui', 12, 'Sebagian', 'Pengembangan Kompetensi', TRUE),
  ('i07', 'g07', 'Pegawai Contoh 07', 'CTH000000000000007', 'OPD-07 (contoh)', 'Analisis kebutuhan pelatihan', 'Keterampilan', 24, 'III', 'Operasional', 'Revisi', NULL, '', 'Pengembangan Kompetensi', TRUE),
  ('i08', 'g08', 'Pegawai Contoh 08', 'CTH000000000000008', 'OPD-08 (contoh)', 'Penyusunan laporan kinerja dan SKP', 'Keterampilan', 20, 'III', 'Teknis', 'Disetujui', 19, 'Sebagian', 'Pengembangan Kompetensi', TRUE),
  ('i09', 'g09', 'Pegawai Contoh 09', 'CTH000000000000009', 'OPD-01 (contoh)', 'Pengelolaan keuangan dan pengadaan', 'Pengetahuan', 24, 'III', 'Teknis', 'Disetujui', 16, 'Sebagian', 'Pengembangan Kompetensi', TRUE),
  ('i10', 'g10', 'Pegawai Contoh 10', 'CTH000000000000010', 'OPD-02 (contoh)', 'Analisis kebutuhan pelatihan', 'Keterampilan', 24, 'III', 'Teknis', 'Disetujui', 17, 'Sebagian', 'Pengembangan Kompetensi', TRUE),
  ('i11', 'g11', 'Pegawai Contoh 11', 'CTH000000000000011', 'OPD-03 (contoh)', 'Penyusunan laporan kinerja dan SKP', 'Keterampilan', 28, 'I', 'Strategis', 'Disetujui', 19, 'Sebagian', 'Pengembangan Kompetensi', TRUE),
  ('i12', 'g12', 'Pegawai Contoh 12', 'CTH000000000000012', 'OPD-04 (contoh)', 'Pengelolaan keuangan dan pengadaan', 'Pengetahuan', 28, 'I', 'Strategis', 'Disetujui', 24, 'Sebagian', 'Pengembangan Kompetensi', TRUE),
  ('i13', 'g13', 'Pegawai Contoh 13', 'CTH000000000000013', 'OPD-05 (contoh)', 'Analisis kebutuhan pelatihan', 'Keterampilan', 24, 'III', 'Teknis', 'Disetujui', 21, 'Sebagian', 'Pengembangan Kompetensi', TRUE),
  ('i14', 'g14', 'Pegawai Contoh 14', 'CTH000000000000014', 'OPD-06 (contoh)', 'Penyusunan laporan kinerja dan SKP', 'Keterampilan', 24, 'I', 'Teknis', 'Revisi', NULL, '', 'Pengembangan Kompetensi', TRUE),
  ('i15', 'g15', 'Pegawai Contoh 15', 'CTH000000000000015', 'OPD-07 (contoh)', 'Pengelolaan keuangan dan pengadaan', 'Pengetahuan', 20, 'III', 'Operasional', 'Disetujui', 12, 'Sebagian', 'Pengembangan Kompetensi', TRUE)
ON CONFLICT (id) DO NOTHING;

INSERT INTO f8 (id, program, tanggal, penilai, saran, a1, a2, a3, a4, a5, a6, demo) VALUES
  ('e1', 'Analisis kebutuhan pelatihan', '2027-03-15', 'Peserta', '', 3, 2, 4, 2, 2, 4, TRUE),
  ('e2', 'Penyusunan laporan kinerja dan SKP', '2027-04-15', 'Penyelenggara', '', 3, 3, 3, 3, 2, 3, TRUE),
  ('e3', 'Pengelolaan keuangan dan pengadaan', '2027-05-15', 'Atasan', '', 4, 3, 3, 3, 3, 4, TRUE),
  ('e4', 'Analisis kebutuhan pelatihan', '2027-06-15', 'Peserta', '', 2, 2, 3, 3, 3, 3, TRUE),
  ('e5', 'Penyusunan laporan kinerja dan SKP', '2027-07-15', 'Penyelenggara', '', 4, 4, 3, 3, 4, 3, TRUE)
ON CONFLICT (id) DO NOTHING;

INSERT INTO f9 (id, pegawai_id, nama, nip, opd, program, model, persepsi, bukti, l1, l2, l3, l4, demo) VALUES
  ('d1', 'g01', 'Pegawai Contoh 01', 'CTH000000000000001', 'OPD-01 (contoh)', 'Analisis kebutuhan pelatihan', 'Kirkpatrick', 'Meningkat', 'Perbaikan hasil kerja [contoh]', 2, 3, 4, 3, TRUE),
  ('d2', 'g02', 'Pegawai Contoh 02', 'CTH000000000000002', 'OPD-02 (contoh)', 'Penyusunan laporan kinerja dan SKP', 'RoTI', 'Meningkat', 'Perbaikan hasil kerja [contoh]', 3, 2, 3, 3, TRUE),
  ('d3', 'g03', 'Pegawai Contoh 03', 'CTH000000000000003', 'OPD-03 (contoh)', 'Pengelolaan keuangan dan pengadaan', 'CIPPO', 'Tetap', 'Perbaikan hasil kerja [contoh]', 3, 3, 3, 2, TRUE),
  ('d4', 'g04', 'Pegawai Contoh 04', 'CTH000000000000004', 'OPD-04 (contoh)', 'Analisis kebutuhan pelatihan', 'Kirkpatrick', 'Meningkat', 'Perbaikan hasil kerja [contoh]', 3, 3, 3, 4, TRUE)
ON CONFLICT (id) DO NOTHING;

INSERT INTO tim (id, nama, jabatan, peran, tugas, kontak, demo) VALUES
  ('m1', 'Ketua Tim (contoh)', 'Analis SDMA Ahli Pertama', 'Ketua', 'Mengoordinasikan seluruh tahapan', '', TRUE),
  ('m2', 'Sekretaris (contoh)', 'Pengelola Kepegawaian', 'Sekretaris', 'Administrasi, undangan, berita acara', '', TRUE),
  ('m3', 'Anggota 1 (contoh)', 'Analis Kepegawaian', 'Anggota', 'Verifikasi data dan kesenjangan', '', TRUE),
  ('m4', 'Anggota 2 (contoh)', 'Pengadministrasi', 'Anggota', 'Rekap anggaran dan evaluasi', '', TRUE)
ON CONFLICT (id) DO NOTHING;

INSERT INTO tugas (id, urut, nama, pic, durasi, keluaran, status, demo) VALUES
  ('t01', 1, 'Konfirmasi periode RPJMD/HCDP; terbitkan SK struktur ASN Corpu', 'Ketua Tim, Kabid, Bagian Hukum', 15, 'SK struktur Corpu', 'Selesai', TRUE),
  ('t02', 2, 'Surat permintaan data dan distribusi instrumen ke OPD', 'Ketua Tim, Sekda/Kepala BKPSDM', 3, 'Surat terkirim', 'Selesai', TRUE),
  ('t03', 3, 'OPD mengisi instrumen data dasar (F1–F2, data pegawai)', 'OPD', 15, 'Instrumen terisi', 'Selesai', TRUE),
  ('t04', 4, 'Verifikasi dan rekap data (3.3)', 'Tim', 8, 'Rekap kompetensi', 'Selesai', TRUE),
  ('t05', 5, 'Analisis kesenjangan (3.4)', 'Tim', 10, 'F3 gabungan', 'Selesai', TRUE),
  ('t06', 6, 'Klarifikasi OPD (3.5)', 'Tim, OPD', 7, 'Berita acara klarifikasi', 'Berjalan', TRUE),
  ('t07', 7, 'Laporan data dasar ke Dewan Pengarah (3.6)', 'Ketua Tim, CLO', 5, 'Laporan dan keputusan arah', 'Belum mulai', TRUE),
  ('t08', 8, 'Desain pembelajaran dan anggaran (F4–F5)', 'Tim, Kelompok Keahlian', 15, 'Desain dan usulan anggaran', 'Belum mulai', TRUE),
  ('t09', 9, 'Forum operasional – verifikasi CLO', 'CLO, Tim', 3, 'Hasil verifikasi', 'Belum mulai', TRUE),
  ('t10', 10, 'Penyusunan dokumen HCDP', 'Tim', 15, 'Draf HCDP', 'Belum mulai', TRUE),
  ('t11', 11, 'Forum strategis – persetujuan PPK', 'Bupati/Dewan Pengarah', 3, 'Persetujuan HCDP', 'Belum mulai', TRUE),
  ('t12', 12, 'Proses penetapan SK Bupati (Bagian Hukum, paraf, tanda tangan)', 'Bagian Hukum, Sekda', 10, 'SK Penetapan HCDP', 'Belum mulai', TRUE)
ON CONFLICT (id) DO NOTHING;

INSERT INTO forum (id, jenis, tanggal, waktu, tempat, agenda, undangan, hadir, keputusan, status, demo) VALUES
  ('f1', 'Operasional (CLO)', '2027-03-15', '09.00 WIB', 'Aula BKPSDM (contoh)', E'Pemaparan hasil analisis kesenjangan\nVerifikasi usulan program dan anggaran', E'Chief Learning Officer\nKepala OPD terkait\nTim Pengembangan Kompetensi', E'Pegawai Contoh 01 – OPD-01\nPegawai Contoh 02 – OPD-02\nPegawai Contoh 03 – OPD-03', E'Program prioritas disetujui untuk diteruskan\nUsulan anggaran diteruskan ke forum strategis', 'Terlaksana', TRUE),
  ('f2', 'Strategis (PPK/Bupati)', '2027-04-12', '10.00 WIB', 'Ruang rapat Bupati (contoh)', 'Persetujuan HCDP Instansi', E'Bupati\nSekretaris Daerah\nDewan Pengarah', '', '', 'Direncanakan', TRUE)
ON CONFLICT (id) DO NOTHING;

INSERT INTO dok (id, nama, jenis, status, demo) VALUES
  ('d1', 'Surat permintaan data ke OPD', 'Surat', 'Terbit', TRUE),
  ('d2', 'SK Struktur ASN Corpu', 'SK', 'Diajukan', TRUE),
  ('d3', 'Laporan data dasar kepada Dewan Pengarah (3.6)', 'Laporan', 'Draf', TRUE),
  ('d4', 'Berita acara klarifikasi OPD (3.5)', 'Berita acara', 'Draf', TRUE),
  ('d5', 'Berita acara Forum Operasional', 'Berita acara', 'Belum', TRUE),
  ('d6', 'Berita acara Forum Strategis', 'Berita acara', 'Belum', TRUE),
  ('d7', 'Dokumen HCDP Instansi (final)', 'Dokumen', 'Belum', TRUE),
  ('d8', 'SK Penetapan HCDP', 'SK', 'Belum', TRUE)
ON CONFLICT (id) DO NOTHING;

INSERT INTO klar (id, opd, tanggal, kebutuhan, temuan, tindak, status, demo) VALUES
  ('c1', 'OPD-01 (contoh)', '2027-03-02', 'Analisis kebutuhan pelatihan', 'Skor kinerja belum diisi untuk 3 pegawai', 'Melengkapi skor dalam 5 hari kerja', 'Terbuka', TRUE),
  ('c2', 'OPD-02 (contoh)', '2027-03-02', 'Penyusunan laporan kinerja dan SKP', 'Jumlah pegawai berbeda dengan data kepegawaian', 'Dicocokkan dengan data BKPSDM', 'Selesai', TRUE),
  ('c3', 'OPD-03 (contoh)', '2027-03-02', 'Pengelolaan keuangan dan pengadaan', 'Level penyelesaian belum ditentukan', 'Ditetapkan bersama Tim', 'Selesai', TRUE)
ON CONFLICT (id) DO NOTHING;
