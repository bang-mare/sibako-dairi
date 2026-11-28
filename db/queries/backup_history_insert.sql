-- Mencatat satu peristiwa pencadangan atau pemulihan data ke riwayat_cadangan.
INSERT INTO riwayat_cadangan (
  id, created_at, actor_id, actor_name, format, file_name, total_rows, notes
)
VALUES (
  $1, COALESCE($2::TIMESTAMPTZ, NOW()), $3, $4, $5, COALESCE($6, ''), COALESCE($7, 0), COALESCE($8, '')
)
RETURNING
  id,
  created_at AS "createdAt",
  actor_id AS "actorId",
  actor_name AS "actorName",
  format,
  file_name AS "fileName",
  total_rows AS "totalRows",
  notes;
