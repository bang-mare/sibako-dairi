-- ============================================================================
-- Migrasi 0003: Penguatan Keamanan Sesi (Revokasi Token) & Pembatasan Registrasi
-- Tujuan    : Menambahkan tabel revoked_sessions untuk pencabutan token Bearer
--             saat pengguna keluar (logout) serta kolom allowed_register_domains
--             pada tabel conf untuk pembatasan domain pendaftaran mandiri.
-- Tanggal   : 2026-11-27
-- Pembatalan: Jalankan db/migrations/0003_security_sessions_and_registration.down.sql
-- ============================================================================

ALTER TABLE conf
  ADD COLUMN IF NOT EXISTS allowed_register_domains TEXT NOT NULL DEFAULT '';

CREATE TABLE IF NOT EXISTS revoked_sessions (
  jti         TEXT PRIMARY KEY,
  uid         TEXT NOT NULL REFERENCES akun(id) ON DELETE CASCADE,
  expires_at  TIMESTAMPTZ NOT NULL,
  revoked_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_revoked_sessions_expires_at ON revoked_sessions (expires_at);
CREATE INDEX IF NOT EXISTS idx_revoked_sessions_uid ON revoked_sessions (uid);
