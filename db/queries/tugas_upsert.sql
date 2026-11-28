-- Menambah atau memperbarui tahapan jadwal kerja mundur.
INSERT INTO tugas (id, urut, nama, pic, durasi, status, keluaran, catatan, demo)
VALUES ($1, $2, $3, COALESCE($4, ''), COALESCE($5, 1), COALESCE($6, 'Belum mulai'), COALESCE($7, ''), COALESCE($8, ''), COALESCE($9, FALSE))
ON CONFLICT (id) DO UPDATE SET
  urut = EXCLUDED.urut,
  nama = EXCLUDED.nama,
  pic = EXCLUDED.pic,
  durasi = EXCLUDED.durasi,
  status = EXCLUDED.status,
  keluaran = EXCLUDED.keluaran,
  catatan = EXCLUDED.catatan,
  demo = EXCLUDED.demo
RETURNING id;
