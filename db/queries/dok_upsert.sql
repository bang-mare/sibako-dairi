-- Menambah atau memperbarui daftar dokumen & SK.
INSERT INTO dok (id, nama, jenis, status, nomor, tanggal, catatan, demo)
VALUES ($1, $2, COALESCE($3, 'Dokumen'), COALESCE($4, 'Belum'), COALESCE($5, ''), COALESCE($6, ''), COALESCE($7, ''), COALESCE($8, FALSE))
ON CONFLICT (id) DO UPDATE SET
  nama = EXCLUDED.nama,
  jenis = EXCLUDED.jenis,
  status = EXCLUDED.status,
  nomor = EXCLUDED.nomor,
  tanggal = EXCLUDED.tanggal,
  catatan = EXCLUDED.catatan,
  demo = EXCLUDED.demo
RETURNING id;
