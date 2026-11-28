-- Mengambil daftar pegawai ASN terpaginasi (50 baris/halaman) dengan filter OPD, status, dan kata kunci.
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
WHERE ($1 = '' OR opd = $1)
  AND ($2 = '' OR status = $2)
  AND ($3 = '' OR nip = $3)
  AND (
    $4 = ''
    OR nama ILIKE '%' || $4 || '%'
    OR nip ILIKE '%' || $4 || '%'
    OR jabatan ILIKE '%' || $4 || '%'
    OR opd ILIKE '%' || $4 || '%'
  )
ORDER BY opd ASC, nama ASC
LIMIT $5 OFFSET $6;
