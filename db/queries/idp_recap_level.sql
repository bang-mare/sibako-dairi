-- Rekap IDP disetujui per level kompetensi sesuai filter.
SELECT
  level,
  COUNT(*)::INTEGER AS count,
  COALESCE(SUM(jp), 0)::FLOAT8 AS jr,
  COALESCE(SUM(COALESCE(real_jp, 0)), 0)::FLOAT8 AS jl
FROM idp
WHERE keputusan = 'Disetujui'
  AND ($1 = '' OR opd = $1)
  AND ($2 = '' OR nip = $2)
  AND ($3 = '' OR level = $3)
  AND (
    $4 = ''
    OR nama ILIKE '%' || $4 || '%'
    OR opd ILIKE '%' || $4 || '%'
    OR kompetensi ILIKE '%' || $4 || '%'
    OR kelompok ILIKE '%' || $4 || '%'
  )
GROUP BY level;
