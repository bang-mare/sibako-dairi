-- Laporan rekapitulasi proyeksi peserta dan anggaran HCDP 5 tahun untuk program ditetapkan.
SELECT
  COALESCE(SUM(p1), 0)::INTEGER AS "pesertaTahun1",
  COALESCE(SUM(p2), 0)::INTEGER AS "pesertaTahun2",
  COALESCE(SUM(p3), 0)::INTEGER AS "pesertaTahun3",
  COALESCE(SUM(p4), 0)::INTEGER AS "pesertaTahun4",
  COALESCE(SUM(p5), 0)::INTEGER AS "pesertaTahun5",
  COALESCE(SUM(p1 * biaya), 0)::NUMERIC(18, 2)::FLOAT8 AS "anggaranTahun1",
  COALESCE(SUM(p2 * biaya), 0)::NUMERIC(18, 2)::FLOAT8 AS "anggaranTahun2",
  COALESCE(SUM(p3 * biaya), 0)::NUMERIC(18, 2)::FLOAT8 AS "anggaranTahun3",
  COALESCE(SUM(p4 * biaya), 0)::NUMERIC(18, 2)::FLOAT8 AS "anggaranTahun4",
  COALESCE(SUM(p5 * biaya), 0)::NUMERIC(18, 2)::FLOAT8 AS "anggaranTahun5"
FROM program
WHERE status_tetap = 'Ditetapkan';
