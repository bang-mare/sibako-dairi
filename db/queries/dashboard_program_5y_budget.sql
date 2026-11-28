-- Rekap anggaran 5 tahun program berstatus Ditetapkan di sisi server.
SELECT
  COALESCE(SUM(p1 * biaya), 0)::FLOAT8 AS "ang1",
  COALESCE(SUM(p2 * biaya), 0)::FLOAT8 AS "ang2",
  COALESCE(SUM(p3 * biaya), 0)::FLOAT8 AS "ang3",
  COALESCE(SUM(p4 * biaya), 0)::FLOAT8 AS "ang4",
  COALESCE(SUM(p5 * biaya), 0)::FLOAT8 AS "ang5"
FROM program
WHERE status_tetap = 'Ditetapkan';
