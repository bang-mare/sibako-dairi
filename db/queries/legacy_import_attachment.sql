-- Templat impor satu kali metadata lampiran legacy dari JSON.
INSERT INTO attachments (
  id, target_type, target_id, file_name, mime_type, size_bytes,
  storage_key, tautan_bukti, keterangan, uploaded_at, uploaded_by
)
VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
ON CONFLICT (id) DO NOTHING;
