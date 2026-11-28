-- Laporan capaian realisasi JP rencana IDP yang disetujui per OPD dan level pembelajaran.
SELECT
  opd,
  level,
  COUNT(*)::INTEGER AS "jumlahRencana",
  COALESCE(SUM(jp), 0)::FLOAT8 AS "totalJpRencana",
  COALESCE(SUM(real_jp), 0)::FLOAT8 AS "totalJpRealisasi"
FROM idp
WHERE keputusan = 'Disetujui'
GROUP BY opd, level
ORDER BY opd ASC, level ASC;
