-- Mengambil daftar riwayat pencadangan dan pemulihan data terbaru.
SELECT
  id,
  created_at AS "createdAt",
  actor_id AS "actorId",
  actor_name AS "actorName",
  format,
  file_name AS "fileName",
  total_rows AS "totalRows",
  notes
FROM riwayat_cadangan
ORDER BY created_at DESC
LIMIT 200;
