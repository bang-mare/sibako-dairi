-- Mencatat metadata lampiran berkas (maks. 1 MB) atau tautan bukti Google Drive untuk IDP atau Dokumen.
INSERT INTO attachments (
  id, target_type, target_id, file_name, mime_type, size_bytes, storage_key, tautan_bukti, keterangan, uploaded_by
)
VALUES ($1, $2, $3, $4, COALESCE($5, ''), COALESCE($6, 0), COALESCE($7, ''), COALESCE($8, ''), COALESCE($9, ''), $10)
RETURNING
  id,
  target_type AS "targetType",
  target_id AS "targetId",
  file_name AS "fileName",
  mime_type AS "mimeType",
  size_bytes AS "size",
  storage_key AS "storageKey",
  tautan_bukti AS "tautanBukti",
  keterangan,
  uploaded_at AS "uploadedAt",
  uploaded_by AS "uploadedBy";
