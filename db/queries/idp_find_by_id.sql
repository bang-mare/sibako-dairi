-- Mengambil satu rencana IDP berdasarkan ID.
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
  tautan_bukti AS "tautanBukti",
  keterangan_bukti AS "keteranganBukti",
  demo
FROM idp
WHERE id = $1
LIMIT 1;
