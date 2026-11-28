-- Menambah atau memperbarui evaluasi dampak pasca-program (F9).
INSERT INTO f9 (
  id, pegawai_id, nama, nip, opd, program, model, l1, l2, l3, l4, bukti, persepsi, tindak, demo
)
VALUES (
  $1, $2, $3, $4, $5, $6, COALESCE($7, 'Kirkpatrick'), $8, $9, $10, $11,
  COALESCE($12, ''), COALESCE($13, 'Meningkat'), COALESCE($14, ''), COALESCE($15, FALSE)
)
ON CONFLICT (id) DO UPDATE SET
  pegawai_id = EXCLUDED.pegawai_id,
  nama = EXCLUDED.nama,
  nip = EXCLUDED.nip,
  opd = EXCLUDED.opd,
  program = EXCLUDED.program,
  model = EXCLUDED.model,
  l1 = EXCLUDED.l1,
  l2 = EXCLUDED.l2,
  l3 = EXCLUDED.l3,
  l4 = EXCLUDED.l4,
  bukti = EXCLUDED.bukti,
  persepsi = EXCLUDED.persepsi,
  tindak = EXCLUDED.tindak,
  demo = EXCLUDED.demo
RETURNING id;
