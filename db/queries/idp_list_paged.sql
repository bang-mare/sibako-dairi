-- Mengambil daftar rencana IDP pegawai terpaginasi (50 baris/halaman).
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
WHERE ($1 = '' OR opd = $1)
  AND ($2 = '' OR nip = $2)
  AND ($3 = '' OR level = $3)
  AND (
    $4 = ''
    OR nama ILIKE '%' || $4 || '%'
    OR opd ILIKE '%' || $4 || '%'
    OR kompetensi ILIKE '%' || $4 || '%'
    OR kelompok ILIKE '%' || $4 || '%'
  )
ORDER BY opd ASC, nama ASC, triwulan ASC
LIMIT $5 OFFSET $6;
