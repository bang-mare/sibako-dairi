-- Menyisipkan atau memperbarui pegawai berdasarkan NIP secara atomik (tanpa duplikasi).
INSERT INTO pegawai (id, nama, nip, opd, status, jabatan, pendidikan, jp_lalu, demo)
VALUES ($1, $2, $3, $4, $5, COALESCE($6, ''), COALESCE($7, ''), $8, COALESCE($9, FALSE))
ON CONFLICT (nip) DO UPDATE SET
  nama = EXCLUDED.nama,
  opd = EXCLUDED.opd,
  status = EXCLUDED.status,
  jabatan = CASE WHEN EXCLUDED.jabatan <> '' THEN EXCLUDED.jabatan ELSE pegawai.jabatan END,
  pendidikan = CASE WHEN EXCLUDED.pendidikan <> '' THEN EXCLUDED.pendidikan ELSE pegawai.pendidikan END,
  jp_lalu = COALESCE(EXCLUDED.jp_lalu, pegawai.jp_lalu),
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
  demo,
  (xmax = 0) AS "isInserted";
