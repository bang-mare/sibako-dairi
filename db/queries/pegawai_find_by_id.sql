-- Mengambil satu data pegawai ASN berdasarkan ID.
SELECT
  id,
  nama,
  nip,
  opd,
  status,
  jabatan,
  pendidikan,
  jp_lalu::FLOAT8 AS "jpLalu",
  demo
FROM pegawai
WHERE id = $1
LIMIT 1;
