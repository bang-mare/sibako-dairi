-- Menambah atau memperbarui daftar dokumen & SK beserta tautan bukti.
INSERT INTO dok (
  id, nama, jenis, status, nomor, tanggal, catatan, tautan_bukti, keterangan_bukti, demo
)
VALUES (
  $1, $2, COALESCE($3, 'Dokumen'), COALESCE($4, 'Belum'),
  COALESCE($5, ''), COALESCE($6, ''), COALESCE($7, ''),
  COALESCE($8, ''), COALESCE($9, ''), COALESCE($10, FALSE)
)
ON CONFLICT (id) DO UPDATE SET
  nama = EXCLUDED.nama,
  jenis = EXCLUDED.jenis,
  status = EXCLUDED.status,
  nomor = EXCLUDED.nomor,
  tanggal = EXCLUDED.tanggal,
  catatan = EXCLUDED.catatan,
  tautan_bukti = EXCLUDED.tautan_bukti,
  keterangan_bukti = EXCLUDED.keterangan_bukti,
  demo = EXCLUDED.demo
RETURNING id;
