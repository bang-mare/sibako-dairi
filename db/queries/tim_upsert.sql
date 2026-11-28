-- Menambah atau memperbarui anggota tim penyusun HCDP.
INSERT INTO tim (id, nama, jabatan, peran, tugas, kontak, demo)
VALUES ($1, $2, COALESCE($3, ''), COALESCE($4, ''), COALESCE($5, ''), COALESCE($6, ''), COALESCE($7, FALSE))
ON CONFLICT (id) DO UPDATE SET
  nama = EXCLUDED.nama,
  jabatan = EXCLUDED.jabatan,
  peran = EXCLUDED.peran,
  tugas = EXCLUDED.tugas,
  kontak = EXCLUDED.kontak,
  demo = EXCLUDED.demo
RETURNING id;
