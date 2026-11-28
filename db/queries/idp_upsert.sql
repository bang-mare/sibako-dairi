-- Menambah atau memperbarui rencana IDP pegawai.
INSERT INTO idp (
  id, pegawai_id, nama, nip, opd, kompetensi, bentuk, jp, triwulan, level,
  formal, sosial, pengalaman, kelompok, skp, keputusan, catatan_v, real_jp, status_real, dampak, demo
)
VALUES (
  $1, $2, $3, $4, $5, $6, $7, COALESCE($8, 0), COALESCE($9, 'I'), $10,
  COALESCE($11, ''), COALESCE($12, ''), COALESCE($13, ''), COALESCE($14, ''), COALESCE($15, ''),
  COALESCE($16, 'Belum'), COALESCE($17, ''), $18, COALESCE($19, ''), COALESCE($20, ''), COALESCE($21, FALSE)
)
ON CONFLICT (id) DO UPDATE SET
  pegawai_id = EXCLUDED.pegawai_id,
  nama = EXCLUDED.nama,
  nip = EXCLUDED.nip,
  opd = EXCLUDED.opd,
  kompetensi = EXCLUDED.kompetensi,
  bentuk = EXCLUDED.bentuk,
  jp = EXCLUDED.jp,
  triwulan = EXCLUDED.triwulan,
  level = EXCLUDED.level,
  formal = EXCLUDED.formal,
  sosial = EXCLUDED.sosial,
  pengalaman = EXCLUDED.pengalaman,
  kelompok = EXCLUDED.kelompok,
  skp = EXCLUDED.skp,
  keputusan = EXCLUDED.keputusan,
  catatan_v = EXCLUDED.catatan_v,
  real_jp = EXCLUDED.real_jp,
  status_real = EXCLUDED.status_real,
  dampak = EXCLUDED.dampak,
  demo = EXCLUDED.demo
RETURNING id;
