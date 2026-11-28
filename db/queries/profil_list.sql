-- Mengambil seluruh profil kebutuhan & kesenjangan kompetensi pegawai.
SELECT
  id,
  pegawai_id AS "pegawaiId",
  nama,
  nip,
  opd,
  kebutuhan,
  jenis,
  aspek,
  skor_k::FLOAT8 AS "skorK",
  skor_kinerja::FLOAT8 AS "skorKinerja",
  level,
  catatan,
  demo
FROM profil
ORDER BY opd ASC, nama ASC, kebutuhan ASC;
