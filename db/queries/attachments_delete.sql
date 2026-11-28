-- Menghapus metadata lampiran berkas berdasarkan ID.
DELETE FROM attachments
WHERE id = $1
RETURNING
  id,
  target_type AS "targetType",
  target_id AS "targetId",
  file_name AS "fileName",
  storage_key AS "storageKey";
