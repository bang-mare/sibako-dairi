-- Mencatat metadata lampiran berkas baru untuk IDP atau Dokumen.
INSERT INTO attachments (
  id, target_type, target_id, file_name, mime_type, size_bytes, storage_key, uploaded_by
)
VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
RETURNING
  id,
  target_type AS "targetType",
  target_id AS "targetId",
  file_name AS "fileName",
  mime_type AS "mimeType",
  size_bytes AS "size",
  storage_key AS "storageKey",
  uploaded_at AS "uploadedAt",
  uploaded_by AS "uploadedBy";
