-- Mengambil seluruh hasil evaluasi desain pembelajaran (F8).
SELECT
  id,
  program,
  tanggal,
  penilai,
  a1::FLOAT8 AS "a1",
  a2::FLOAT8 AS "a2",
  a3::FLOAT8 AS "a3",
  a4::FLOAT8 AS "a4",
  a5::FLOAT8 AS "a5",
  a6::FLOAT8 AS "a6",
  saran,
  demo
FROM f8
ORDER BY tanggal DESC, program ASC;
