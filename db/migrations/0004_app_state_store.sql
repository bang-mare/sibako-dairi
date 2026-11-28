-- ============================================================================
-- Migrasi 0004: Penyimpanan Status Aplikasi & Lampiran (untuk hosting serverless)
-- Tujuan    : Backend Express kini berjalan sebagai Vercel Function, sehingga
--             data tidak boleh lagi disimpan pada berkas JSON/folder lokal.
--             - app_state : satu baris dokumen JSONB (id = 'main') berisi seluruh
--                           data aplikasi, dengan kolom version untuk kontrol
--                           konkurensi.
--             - app_blobs : isi berkas lampiran (PDF/JPG/PNG/DOCX/XLSX, maks 5 MB).
--             RLS diaktifkan TANPA kebijakan: akses lewat API publik Supabase
--             (kunci anon/authenticated) ditolak; hanya koneksi server
--             (DATABASE_URL, peran pemilik tabel) yang dapat membaca/menulis.
-- Catatan   : Skrip ini idempoten dan identik dengan db/queries/app_state_ensure_schema.sql
--             (aplikasi akan membuatnya otomatis bila belum ada).
-- Pembatalan: Jalankan db/migrations/0004_app_state_store.down.sql
-- ============================================================================

CREATE TABLE IF NOT EXISTS app_state (
  id         TEXT PRIMARY KEY,
  data       JSONB NOT NULL,
  version    BIGINT NOT NULL DEFAULT 1,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS app_blobs (
  id         TEXT PRIMARY KEY,
  mime_type  TEXT NOT NULL DEFAULT 'application/octet-stream',
  data       BYTEA NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE app_state ENABLE ROW LEVEL SECURITY;
ALTER TABLE app_blobs ENABLE ROW LEVEL SECURITY;
