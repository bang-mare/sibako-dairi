-- Mengambil seluruh rencana IDP pegawai.
SELECT
  id,
  pegawai_id AS "pegawaiId",
  nama,
  nip,
  opd,
  kompetensi,
  bentuk,
  jp::FLOAT8 AS "jp",
  triwulan,
  level,
  formal,
  sosial,
  pengalaman,
  kelompok,
  skp,
  keputusan,
  catatan_v AS "catatanV",
  real_jp::FLOAT8 AS "realJp",
  status_real AS "statusReal",
  dampak,
  demo
FROM idp
ORDER BY opd ASC, nama ASC, triwulan ASC;
