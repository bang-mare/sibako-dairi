-- Pencarian ringan pegawai untuk dropdown/picker formulir (maks. 50 hasil).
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
  AND ($2 = '' OR nip = $2)
  AND (
    $3 = ''
    OR nama ILIKE '%' || $3 || '%'
    OR nip ILIKE '%' || $3 || '%'
    OR opd ILIKE '%' || $3 || '%'
  )
ORDER BY opd ASC, nama ASC
LIMIT $4;
