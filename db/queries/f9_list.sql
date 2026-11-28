-- Mengambil seluruh hasil evaluasi dampak pasca-program (F9).
SELECT
  id,
  pegawai_id AS "pegawaiId",
  nama,
  nip,
  opd,
  program,
  model,
  l1::FLOAT8 AS "l1",
  l2::FLOAT8 AS "l2",
  l3::FLOAT8 AS "l3",
  l4::FLOAT8 AS "l4",
  bukti,
  persepsi,
  tindak,
  demo
FROM f9
ORDER BY opd ASC, nama ASC;
