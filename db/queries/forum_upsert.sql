-- Menambah atau memperbarui agenda & keputusan forum.
INSERT INTO forum (id, jenis, tanggal, waktu, tempat, agenda, undangan, hadir, keputusan, status, demo)
VALUES ($1, $2, COALESCE($3, ''), COALESCE($4, ''), COALESCE($5, ''), COALESCE($6, ''), COALESCE($7, ''), COALESCE($8, ''), COALESCE($9, ''), COALESCE($10, 'Direncanakan'), COALESCE($11, FALSE))
ON CONFLICT (id) DO UPDATE SET
  jenis = EXCLUDED.jenis,
  tanggal = EXCLUDED.tanggal,
  waktu = EXCLUDED.waktu,
  tempat = EXCLUDED.tempat,
  agenda = EXCLUDED.agenda,
  undangan = EXCLUDED.undangan,
  hadir = EXCLUDED.hadir,
  keputusan = EXCLUDED.keputusan,
  status = EXCLUDED.status,
  demo = EXCLUDED.demo
RETURNING id;
