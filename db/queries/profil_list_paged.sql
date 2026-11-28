-- Mengambil daftar profil kebutuhan kompetensi terpaginasi (50 baris/halaman).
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
WHERE ($1 = '' OR opd = $1)
  AND (
    $2 = ''
    OR nama ILIKE '%' || $2 || '%'
    OR opd ILIKE '%' || $2 || '%'
    OR kebutuhan ILIKE '%' || $2 || '%'
  )
ORDER BY opd ASC, nama ASC, kebutuhan ASC
LIMIT $3 OFFSET $4;
