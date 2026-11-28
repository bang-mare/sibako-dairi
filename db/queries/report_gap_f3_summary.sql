-- Laporan agregasi kesenjangan kompetensi F3 per kebutuhan kompetensi (PostgreSQL 14+).
SELECT
  pr.kebutuhan,
  MAX(pr.jenis) AS jenis,
  MAX(pr.aspek) AS aspek,
  COUNT(DISTINCT pr.opd)::INTEGER AS "jumlahOpd",
  COUNT(*)::INTEGER AS "jumlahPegawai",
  ROUND(AVG(pr.skor_k), 2)::FLOAT8 AS "rataSkorKompetensi",
  COALESCE(MAX(kp.final), '') AS "prioritasFinal",
  COALESCE(MAX(kp.level), '') AS "levelFinal"
FROM profil pr
LEFT JOIN kebprio kp ON kp.kebutuhan = pr.kebutuhan
GROUP BY pr.kebutuhan
ORDER BY AVG(pr.skor_k) ASC, COUNT(*) DESC, pr.kebutuhan ASC;
