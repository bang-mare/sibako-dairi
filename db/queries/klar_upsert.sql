-- Menambah atau memperbarui catatan klarifikasi OPD.
INSERT INTO klar (id, opd, tanggal, kebutuhan, temuan, tindak, status, demo)
VALUES ($1, COALESCE($2, ''), COALESCE($3, ''), $4, COALESCE($5, ''), COALESCE($6, ''), COALESCE($7, 'Terbuka'), COALESCE($8, FALSE))
ON CONFLICT (id) DO UPDATE SET
  opd = EXCLUDED.opd,
  tanggal = EXCLUDED.tanggal,
  kebutuhan = EXCLUDED.kebutuhan,
  temuan = EXCLUDED.temuan,
  tindak = EXCLUDED.tindak,
  status = EXCLUDED.status,
  demo = EXCLUDED.demo
RETURNING id;
