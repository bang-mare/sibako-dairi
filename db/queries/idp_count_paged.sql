-- Menghitung total dan ringkasan rencana IDP sesuai filter.
SELECT
  COUNT(*)::INTEGER AS total,
  COUNT(*) FILTER (WHERE keputusan = 'Disetujui')::INTEGER AS approved,
  COALESCE(SUM(jp) FILTER (WHERE keputusan = 'Disetujui'), 0)::FLOAT8 AS "jpRencana",
  COALESCE(SUM(COALESCE(real_jp, 0)) FILTER (WHERE keputusan = 'Disetujui'), 0)::FLOAT8 AS "jpReal"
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
  );
