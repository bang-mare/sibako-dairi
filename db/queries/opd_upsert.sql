-- Menambah atau memperbarui data Perangkat Daerah (OPD).
INSERT INTO opd (id, nama, kontak, c1, c2, c3, c4, catatan, demo)
VALUES ($1, $2, COALESCE($3, ''), COALESCE($4, FALSE), COALESCE($5, FALSE), COALESCE($6, FALSE), COALESCE($7, FALSE), COALESCE($8, ''), COALESCE($9, FALSE))
ON CONFLICT (id) DO UPDATE SET
  nama = EXCLUDED.nama,
  kontak = EXCLUDED.kontak,
  c1 = EXCLUDED.c1,
  c2 = EXCLUDED.c2,
  c3 = EXCLUDED.c3,
  c4 = EXCLUDED.c4,
  catatan = EXCLUDED.catatan,
  demo = EXCLUDED.demo
RETURNING id, nama, kontak, c1, c2, c3, c4, catatan, demo;
