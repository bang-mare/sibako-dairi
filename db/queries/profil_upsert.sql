-- Menambah atau memperbarui profil kesenjangan kompetensi pegawai.
INSERT INTO profil (
  id, pegawai_id, nama, nip, opd, kebutuhan, jenis, aspek, skor_k, skor_kinerja, level, catatan, demo
)
VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, COALESCE($12, ''), COALESCE($13, FALSE))
ON CONFLICT (id) DO UPDATE SET
  pegawai_id = EXCLUDED.pegawai_id,
  nama = EXCLUDED.nama,
  nip = EXCLUDED.nip,
  opd = EXCLUDED.opd,
  kebutuhan = EXCLUDED.kebutuhan,
  jenis = EXCLUDED.jenis,
  aspek = EXCLUDED.aspek,
  skor_k = EXCLUDED.skor_k,
  skor_kinerja = EXCLUDED.skor_kinerja,
  level = EXCLUDED.level,
  catatan = EXCLUDED.catatan,
  demo = EXCLUDED.demo
RETURNING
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
  demo;
