-- Mengambil seluruh daftar pegawai ASN.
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
ORDER BY opd ASC, nama ASC;
