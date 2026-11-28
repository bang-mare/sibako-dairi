-- Menambah atau memperbarui program pengembangan kompetensi HCDP 5 tahun & evaluasi F7.
INSERT INTO program (
  id, kebutuhan, jenis, level, tujuan, sasaran, metode, jalur, penyelenggara,
  p1, p2, p3, p4, p5, biaya, status_clo, status_tetap, catatan,
  real_peserta, jp_rencana, jp_real, ang_rencana, ang_real, waktu_ok, metode_ok, kendala, rek, demo
)
VALUES (
  $1, $2, $3, $4, COALESCE($5, ''), COALESCE($6, ''), COALESCE($7, 'Kombinasi'), COALESCE($8, 'Pelatihan Klasikal'), COALESCE($9, 'BKPSDM'),
  COALESCE($10, 0), COALESCE($11, 0), COALESCE($12, 0), COALESCE($13, 0), COALESCE($14, 0), COALESCE($15, 0),
  COALESCE($16, 'Belum diperiksa'), COALESCE($17, 'Belum'), COALESCE($18, ''),
  $19, $20, $21, $22, $23, COALESCE($24, ''), COALESCE($25, ''), COALESCE($26, ''), COALESCE($27, ''), COALESCE($28, FALSE)
)
ON CONFLICT (id) DO UPDATE SET
  kebutuhan = EXCLUDED.kebutuhan,
  jenis = EXCLUDED.jenis,
  level = EXCLUDED.level,
  tujuan = EXCLUDED.tujuan,
  sasaran = EXCLUDED.sasaran,
  metode = EXCLUDED.metode,
  jalur = EXCLUDED.jalur,
  penyelenggara = EXCLUDED.penyelenggara,
  p1 = EXCLUDED.p1,
  p2 = EXCLUDED.p2,
  p3 = EXCLUDED.p3,
  p4 = EXCLUDED.p4,
  p5 = EXCLUDED.p5,
  biaya = EXCLUDED.biaya,
  status_clo = EXCLUDED.status_clo,
  status_tetap = EXCLUDED.status_tetap,
  catatan = EXCLUDED.catatan,
  real_peserta = EXCLUDED.real_peserta,
  jp_rencana = EXCLUDED.jp_rencana,
  jp_real = EXCLUDED.jp_real,
  ang_rencana = EXCLUDED.ang_rencana,
  ang_real = EXCLUDED.ang_real,
  waktu_ok = EXCLUDED.waktu_ok,
  metode_ok = EXCLUDED.metode_ok,
  kendala = EXCLUDED.kendala,
  rek = EXCLUDED.rek,
  demo = EXCLUDED.demo
RETURNING id;
