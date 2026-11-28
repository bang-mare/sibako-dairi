-- Mengambil seluruh metadata lampiran berkas & tautan bukti.
SELECT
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
  uploaded_by AS "uploadedBy"
FROM attachments
ORDER BY uploaded_at DESC;
