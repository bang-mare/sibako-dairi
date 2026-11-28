-- Mengambil satu data pegawai ASN berdasarkan NIP.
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
WHERE nip = $1
LIMIT 1;
