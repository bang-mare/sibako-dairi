-- Menambah atau memperbarui data pegawai ASN (kunci id atau NIP saat impor).
INSERT INTO pegawai (id, nama, nip, opd, status, jabatan, pendidikan, jp_lalu, demo)
VALUES ($1, $2, $3, $4, $5, COALESCE($6, ''), COALESCE($7, ''), $8, COALESCE($9, FALSE))
ON CONFLICT (id) DO UPDATE SET
  nama = EXCLUDED.nama,
  nip = EXCLUDED.nip,
  opd = EXCLUDED.opd,
  status = EXCLUDED.status,
  jabatan = EXCLUDED.jabatan,
  pendidikan = EXCLUDED.pendidikan,
  jp_lalu = EXCLUDED.jp_lalu,
  demo = EXCLUDED.demo
RETURNING
  id,
  nama,
  nip,
  opd,
  status,
  jabatan,
  pendidikan,
  jp_lalu::FLOAT8 AS "jpLalu",
  demo;
