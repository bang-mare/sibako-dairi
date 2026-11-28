-- Mengambil satu profil kesenjangan kompetensi berdasarkan ID.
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
WHERE id = $1
LIMIT 1;
