-- Rata-rata skor kesenjangan gabungan per jenis kompetensi di sisi server.
SELECT
  jenis,
  ROUND(AVG(ROUND(((skor_k + skor_kinerja) / 2.0)::NUMERIC, 1)), 1)::FLOAT8 AS avg
FROM profil
GROUP BY jenis;
