-- Laporan agregasi kesenjangan kompetensi F3 per kebutuhan kompetensi (PostgreSQL 14+).
SELECT
  pr.kebutuhan,
  MAX(pr.jenis) AS jenis,
  MAX(pr.aspek) AS aspek,
  COUNT(DISTINCT pr.opd)::INTEGER AS "jOpd",
  COUNT(*)::INTEGER AS n,
  COALESCE(
    ROUND(
      AVG(
        NULLIF(ROUND(((pr.skor_k + pr.skor_kinerja) / 2.0)::NUMERIC, 1), 0)
      ),
      1
    ),
    0
  )::FLOAT8 AS avg,
  COALESCE(MAX(kp.final), '') AS final,
  COALESCE(MAX(kp.level), '') AS level
FROM profil pr
LEFT JOIN kebprio kp ON kp.kebutuhan = pr.kebutuhan
GROUP BY pr.kebutuhan
ORDER BY avg DESC, pr.kebutuhan ASC;
