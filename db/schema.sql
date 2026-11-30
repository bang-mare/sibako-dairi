-- ============================================================================
-- SIBAKO DAIRI — Skema Lengkap Basis Data PostgreSQL (Minimal PostgreSQL 14)
-- Deskripsi : Gabungan lengkap seluruh migrasi terkini (0001 s.d. 0006).
--             Dapat dijalankan satu kali pada basis data kosong (Supabase maupun
--             server PostgreSQL 14+ mandiri di Diskominfo).
-- Catatan   : Standar PostgreSQL murni tanpa fungsi khusus Supabase.
-- Tanggal   : 2026-11-30
-- ============================================================================

-- Tabel pencatat riwayat migrasi (idempoten)
CREATE TABLE IF NOT EXISTS schema_migrations (
  version     TEXT PRIMARY KEY,
  filename    TEXT NOT NULL,
  checksum    TEXT NOT NULL,
  applied_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Fungsi pemicu pembaruan stempel waktu otomatis
CREATE OR REPLACE FUNCTION sibako_set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- Fungsi konteks sesi standar PostgreSQL 14+ (tanpa ekstensi/fungsi khusus vendor)
CREATE OR REPLACE FUNCTION app_current_user_id()
RETURNS TEXT
LANGUAGE sql
STABLE
AS $$
  SELECT COALESCE(NULLIF(current_setting('app.current_user_id', true), ''), '');
$$;

CREATE OR REPLACE FUNCTION app_current_role()
RETURNS TEXT
LANGUAGE sql
STABLE
AS $$
  SELECT COALESCE(NULLIF(current_setting('app.current_role', true), ''), 'belum');
$$;

CREATE OR REPLACE FUNCTION app_current_opd()
RETURNS TEXT
LANGUAGE sql
STABLE
AS $$
  SELECT COALESCE(NULLIF(current_setting('app.current_opd', true), ''), '');
$$;

CREATE OR REPLACE FUNCTION app_current_nip()
RETURNS TEXT
LANGUAGE sql
STABLE
AS $$
  SELECT COALESCE(NULLIF(current_setting('app.current_nip', true), ''), '');
$$;

-- 1. Data Perangkat Daerah (OPD)
CREATE TABLE IF NOT EXISTS opd (
  id          TEXT PRIMARY KEY,
  nama        TEXT NOT NULL UNIQUE,
  kontak      TEXT NOT NULL DEFAULT '',
  c1          BOOLEAN NOT NULL DEFAULT FALSE,
  c2          BOOLEAN NOT NULL DEFAULT FALSE,
  c3          BOOLEAN NOT NULL DEFAULT FALSE,
  c4          BOOLEAN NOT NULL DEFAULT FALSE,
  catatan     TEXT NOT NULL DEFAULT '',
  demo        BOOLEAN NOT NULL DEFAULT FALSE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Data Pegawai ASN
CREATE TABLE IF NOT EXISTS pegawai (
  id          TEXT PRIMARY KEY,
  nama        TEXT NOT NULL,
  nip         TEXT NOT NULL UNIQUE,
  opd         TEXT NOT NULL DEFAULT '',
  status      TEXT NOT NULL CHECK (status IN ('PNS', 'PPPK')),
  jabatan     TEXT NOT NULL DEFAULT '',
  pendidikan  TEXT NOT NULL DEFAULT '',
  jp_lalu     NUMERIC(10, 2),
  demo        BOOLEAN NOT NULL DEFAULT FALSE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Profil Kebutuhan & Kesenjangan Kompetensi Pegawai
CREATE TABLE IF NOT EXISTS profil (
  id            TEXT PRIMARY KEY,
  pegawai_id    TEXT NOT NULL REFERENCES pegawai(id) ON DELETE CASCADE,
  nama          TEXT NOT NULL DEFAULT '',
  nip           TEXT NOT NULL DEFAULT '',
  opd           TEXT NOT NULL DEFAULT '',
  kebutuhan     TEXT NOT NULL,
  jenis         TEXT NOT NULL CHECK (jenis IN ('Teknis', 'Manajerial', 'Sosial Kultural')),
  aspek         TEXT NOT NULL CHECK (aspek IN ('Pengetahuan', 'Keterampilan', 'Perilaku')),
  skor_k        NUMERIC(4, 2) NOT NULL CHECK (skor_k >= 1 AND skor_k <= 3),
  skor_kinerja  NUMERIC(4, 2) NOT NULL CHECK (skor_kinerja >= 1 AND skor_kinerja <= 3),
  level         TEXT NOT NULL CHECK (level IN ('Teknis', 'Operasional', 'Strategis')),
  catatan       TEXT NOT NULL DEFAULT '',
  demo          BOOLEAN NOT NULL DEFAULT FALSE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Penetapan Prioritas Final Kebutuhan (F3)
CREATE TABLE IF NOT EXISTS kebprio (
  id          TEXT PRIMARY KEY,
  kebutuhan   TEXT NOT NULL UNIQUE,
  final       TEXT NOT NULL DEFAULT '' CHECK (final IN ('', 'Tinggi', 'Sedang', 'Rendah')),
  level       TEXT NOT NULL DEFAULT '' CHECK (level IN ('', 'Teknis', 'Operasional', 'Strategis')),
  demo        BOOLEAN NOT NULL DEFAULT FALSE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Rancangan Program HCDP 5 Tahun & Evaluasi F7
CREATE TABLE IF NOT EXISTS program (
  id             TEXT PRIMARY KEY,
  kebutuhan      TEXT NOT NULL,
  jenis          TEXT NOT NULL CHECK (jenis IN ('Teknis', 'Manajerial', 'Sosial Kultural')),
  level          TEXT NOT NULL CHECK (level IN ('Teknis', 'Operasional', 'Strategis')),
  tujuan         TEXT NOT NULL DEFAULT '',
  sasaran        TEXT NOT NULL DEFAULT '',
  metode         TEXT NOT NULL DEFAULT 'Kombinasi',
  jalur          TEXT NOT NULL DEFAULT 'Pelatihan Klasikal',
  penyelenggara  TEXT NOT NULL DEFAULT 'BKPSDM',
  p1             INTEGER NOT NULL DEFAULT 0 CHECK (p1 >= 0),
  p2             INTEGER NOT NULL DEFAULT 0 CHECK (p2 >= 0),
  p3             INTEGER NOT NULL DEFAULT 0 CHECK (p3 >= 0),
  p4             INTEGER NOT NULL DEFAULT 0 CHECK (p4 >= 0),
  p5             INTEGER NOT NULL DEFAULT 0 CHECK (p5 >= 0),
  biaya          NUMERIC(16, 2) NOT NULL DEFAULT 0 CHECK (biaya >= 0),
  status_clo     TEXT NOT NULL DEFAULT 'Belum diperiksa',
  status_tetap   TEXT NOT NULL DEFAULT 'Belum',
  catatan        TEXT NOT NULL DEFAULT '',
  real_peserta   INTEGER CHECK (real_peserta IS NULL OR real_peserta >= 0),
  jp_rencana     NUMERIC(10, 2) CHECK (jp_rencana IS NULL OR jp_rencana >= 0),
  jp_real        NUMERIC(10, 2) CHECK (jp_real IS NULL OR jp_real >= 0),
  ang_rencana    NUMERIC(16, 2) CHECK (ang_rencana IS NULL OR ang_rencana >= 0),
  ang_real       NUMERIC(16, 2) CHECK (ang_real IS NULL OR ang_real >= 0),
  waktu_ok       TEXT NOT NULL DEFAULT '' CHECK (waktu_ok IN ('', 'Ya', 'Tidak')),
  metode_ok      TEXT NOT NULL DEFAULT '' CHECK (metode_ok IN ('', 'Ya', 'Tidak')),
  kendala        TEXT NOT NULL DEFAULT '',
  rek            TEXT NOT NULL DEFAULT '',
  demo           BOOLEAN NOT NULL DEFAULT FALSE,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Rencana Pengembangan Individu (IDP)
CREATE TABLE IF NOT EXISTS idp (
  id                TEXT PRIMARY KEY,
  pegawai_id        TEXT NOT NULL REFERENCES pegawai(id) ON DELETE CASCADE,
  nama              TEXT NOT NULL DEFAULT '',
  nip               TEXT NOT NULL DEFAULT '',
  opd               TEXT NOT NULL DEFAULT '',
  kompetensi        TEXT NOT NULL,
  bentuk            TEXT NOT NULL CHECK (bentuk IN ('Pengetahuan', 'Keterampilan', 'Perilaku')),
  jp                NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (jp >= 0),
  triwulan          TEXT NOT NULL DEFAULT 'I',
  level             TEXT NOT NULL CHECK (level IN ('Teknis', 'Operasional', 'Strategis')),
  formal            TEXT NOT NULL DEFAULT '',
  sosial            TEXT NOT NULL DEFAULT '',
  pengalaman        TEXT NOT NULL DEFAULT '',
  kelompok          TEXT NOT NULL DEFAULT '',
  skp               TEXT NOT NULL DEFAULT '',
  keputusan         TEXT NOT NULL DEFAULT 'Belum',
  catatan_v         TEXT NOT NULL DEFAULT '',
  real_jp           NUMERIC(10, 2) CHECK (real_jp IS NULL OR real_jp >= 0),
  status_real       TEXT NOT NULL DEFAULT '',
  dampak            TEXT NOT NULL DEFAULT '',
  tautan_bukti      TEXT NOT NULL DEFAULT '',
  keterangan_bukti  TEXT NOT NULL DEFAULT '',
  demo              BOOLEAN NOT NULL DEFAULT FALSE,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Evaluasi Desain Pembelajaran (F8)
CREATE TABLE IF NOT EXISTS f8 (
  id          TEXT PRIMARY KEY,
  program     TEXT NOT NULL,
  tanggal     TEXT NOT NULL DEFAULT '',
  penilai     TEXT NOT NULL DEFAULT 'Peserta',
  a1          NUMERIC(4, 2) NOT NULL CHECK (a1 >= 1 AND a1 <= 4),
  a2          NUMERIC(4, 2) NOT NULL CHECK (a2 >= 1 AND a2 <= 4),
  a3          NUMERIC(4, 2) NOT NULL CHECK (a3 >= 1 AND a3 <= 4),
  a4          NUMERIC(4, 2) NOT NULL CHECK (a4 >= 1 AND a4 <= 4),
  a5          NUMERIC(4, 2) NOT NULL CHECK (a5 >= 1 AND a5 <= 4),
  a6          NUMERIC(4, 2) NOT NULL CHECK (a6 >= 1 AND a6 <= 4),
  saran       TEXT NOT NULL DEFAULT '',
  demo        BOOLEAN NOT NULL DEFAULT FALSE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Evaluasi Dampak Pasca-Program (F9)
CREATE TABLE IF NOT EXISTS f9 (
  id          TEXT PRIMARY KEY,
  pegawai_id  TEXT NOT NULL REFERENCES pegawai(id) ON DELETE CASCADE,
  nama        TEXT NOT NULL DEFAULT '',
  nip         TEXT NOT NULL DEFAULT '',
  opd         TEXT NOT NULL DEFAULT '',
  program     TEXT NOT NULL,
  model       TEXT NOT NULL DEFAULT 'Kirkpatrick',
  l1          NUMERIC(4, 2) NOT NULL CHECK (l1 >= 1 AND l1 <= 4),
  l2          NUMERIC(4, 2) NOT NULL CHECK (l2 >= 1 AND l2 <= 4),
  l3          NUMERIC(4, 2) NOT NULL CHECK (l3 >= 1 AND l3 <= 4),
  l4          NUMERIC(4, 2) NOT NULL CHECK (l4 >= 1 AND l4 <= 4),
  bukti       TEXT NOT NULL DEFAULT '',
  persepsi    TEXT NOT NULL DEFAULT 'Meningkat',
  tindak      TEXT NOT NULL DEFAULT '',
  demo        BOOLEAN NOT NULL DEFAULT FALSE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. Tim Penyusun HCDP
CREATE TABLE IF NOT EXISTS tim (
  id          TEXT PRIMARY KEY,
  nama        TEXT NOT NULL,
  jabatan     TEXT NOT NULL DEFAULT '',
  peran       TEXT NOT NULL DEFAULT '',
  tugas       TEXT NOT NULL DEFAULT '',
  kontak      TEXT NOT NULL DEFAULT '',
  demo        BOOLEAN NOT NULL DEFAULT FALSE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. Jadwal Kerja Mundur & Tugas Penyusunan (12 Tahapan)
CREATE TABLE IF NOT EXISTS tugas (
  id          TEXT PRIMARY KEY,
  urut        INTEGER NOT NULL CHECK (urut >= 1),
  nama        TEXT NOT NULL,
  pic         TEXT NOT NULL DEFAULT '',
  durasi      INTEGER NOT NULL DEFAULT 1 CHECK (durasi >= 1),
  status      TEXT NOT NULL DEFAULT 'Belum mulai',
  keluaran    TEXT NOT NULL DEFAULT '',
  catatan     TEXT NOT NULL DEFAULT '',
  demo        BOOLEAN NOT NULL DEFAULT FALSE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. Forum Operasional (CLO) & Forum Strategis (PPK/Bupati)
CREATE TABLE IF NOT EXISTS forum (
  id          TEXT PRIMARY KEY,
  jenis       TEXT NOT NULL,
  tanggal     TEXT NOT NULL DEFAULT '',
  waktu       TEXT NOT NULL DEFAULT '',
  tempat      TEXT NOT NULL DEFAULT '',
  agenda      TEXT NOT NULL DEFAULT '',
  undangan    TEXT NOT NULL DEFAULT '',
  hadir       TEXT NOT NULL DEFAULT '',
  keputusan   TEXT NOT NULL DEFAULT '',
  status      TEXT NOT NULL DEFAULT 'Direncanakan',
  demo        BOOLEAN NOT NULL DEFAULT FALSE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 12. Dokumen & Surat Keputusan
CREATE TABLE IF NOT EXISTS dok (
  id                TEXT PRIMARY KEY,
  nama              TEXT NOT NULL,
  jenis             TEXT NOT NULL DEFAULT 'Dokumen',
  status            TEXT NOT NULL DEFAULT 'Belum',
  nomor             TEXT NOT NULL DEFAULT '',
  tanggal           TEXT NOT NULL DEFAULT '',
  catatan           TEXT NOT NULL DEFAULT '',
  tautan_bukti      TEXT NOT NULL DEFAULT '',
  keterangan_bukti  TEXT NOT NULL DEFAULT '',
  demo              BOOLEAN NOT NULL DEFAULT FALSE,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 13. Catatan Klarifikasi OPD
CREATE TABLE IF NOT EXISTS klar (
  id          TEXT PRIMARY KEY,
  opd         TEXT NOT NULL DEFAULT '',
  tanggal     TEXT NOT NULL DEFAULT '',
  kebutuhan   TEXT NOT NULL,
  temuan      TEXT NOT NULL DEFAULT '',
  tindak      TEXT NOT NULL DEFAULT '',
  status      TEXT NOT NULL DEFAULT 'Terbuka',
  demo        BOOLEAN NOT NULL DEFAULT FALSE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 14. Akun Pengguna & Pemetaan Peran RBAC
CREATE TABLE IF NOT EXISTS akun (
  id            TEXT PRIMARY KEY,
  email         TEXT NOT NULL UNIQUE,
  display_name  TEXT NOT NULL,
  role          TEXT NOT NULL DEFAULT 'belum' CHECK (role IN ('admin', 'opd', 'asn', 'pimpinan', 'belum')),
  opd                   TEXT NOT NULL DEFAULT '',
  nip                   TEXT NOT NULL DEFAULT '',
  must_change_password  BOOLEAN NOT NULL DEFAULT FALSE,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 15. Kredensial Autentikasi (Terpisah dari profil akun)
CREATE TABLE IF NOT EXISTS auth_credentials (
  uid            TEXT PRIMARY KEY REFERENCES akun(id) ON DELETE CASCADE,
  email          TEXT NOT NULL UNIQUE,
  password_hash  TEXT NOT NULL,
  salt           TEXT NOT NULL,
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 16. Pengaturan Sistem & Parameter Aturan Hitung
CREATE TABLE IF NOT EXISTS conf (
  id                       TEXT PRIMARY KEY,
  tahun_awal               INTEGER NOT NULL DEFAULT 2027,
  batas                    TEXT NOT NULL DEFAULT '',
  kontak                   TEXT NOT NULL DEFAULT '',
  target_sk                TEXT NOT NULL DEFAULT '',
  libur                    TEXT NOT NULL DEFAULT '',
  jp_minimum_pns           NUMERIC(8, 2) NOT NULL DEFAULT 20,
  jp_batas_pppk            NUMERIC(8, 2),
  ambang_tinggi            NUMERIC(6, 3) NOT NULL DEFAULT 2.5,
  ambang_sedang            NUMERIC(6, 3) NOT NULL DEFAULT 1.5,
  porsi_tinggi             NUMERIC(8, 6) NOT NULL DEFAULT 0.333333,
  porsi_sedang             NUMERIC(8, 6) NOT NULL DEFAULT 0.166667,
  ambang_f7_sesuai         NUMERIC(6, 3) NOT NULL DEFAULT 0.8,
  ambang_f7_tidak          NUMERIC(6, 3) NOT NULL DEFAULT 0.5,
  batas_anggaran_f7        NUMERIC(6, 3) NOT NULL DEFAULT 1.05,
  ambang_f8_baik           NUMERIC(6, 3) NOT NULL DEFAULT 3.0,
  ambang_f9_tinggi         NUMERIC(6, 3) NOT NULL DEFAULT 3.5,
  ambang_f9_sedang         NUMERIC(6, 3) NOT NULL DEFAULT 2.5,
  alur_surat               TEXT NOT NULL DEFAULT 'Kepala BKPSDM',
  allowed_register_domains TEXT NOT NULL DEFAULT '',
  notif_email_penerima     TEXT NOT NULL DEFAULT '',
  updated_at               TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 16b. Daftar Token Sesi yang Dicabut (Logout) & Pelacakan Sesi
CREATE TABLE IF NOT EXISTS revoked_sessions (
  jti         TEXT PRIMARY KEY,
  uid         TEXT NOT NULL REFERENCES akun(id) ON DELETE CASCADE,
  expires_at  TIMESTAMPTZ NOT NULL,
  revoked_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS sesi (
  jti         TEXT PRIMARY KEY,
  uid         TEXT NOT NULL REFERENCES akun(id) ON DELETE CASCADE,
  issued_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at  TIMESTAMPTZ NOT NULL,
  revoked_at  TIMESTAMPTZ,
  ip_address  TEXT NOT NULL DEFAULT ''
);

-- 17. Metadata Lampiran & Tautan Bukti (IDP & Dokumen, maks. 1 MB untuk unggahan berkas)
CREATE TABLE IF NOT EXISTS attachments (
  id            TEXT PRIMARY KEY,
  target_type   TEXT NOT NULL CHECK (target_type IN ('idp', 'dok')),
  target_id     TEXT NOT NULL,
  file_name     TEXT NOT NULL,
  mime_type     TEXT NOT NULL DEFAULT '',
  size_bytes    INTEGER NOT NULL CONSTRAINT attachments_size_bytes_1mb_check CHECK (size_bytes >= 0 AND size_bytes <= 1048576),
  storage_key   TEXT NOT NULL DEFAULT '',
  tautan_bukti  TEXT NOT NULL DEFAULT '',
  keterangan    TEXT NOT NULL DEFAULT '',
  uploaded_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  uploaded_by   TEXT NOT NULL
);

-- 18. Jejak Audit Aktivitas
CREATE TABLE IF NOT EXISTS audit_logs (
  id          TEXT PRIMARY KEY,
  timestamp   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  actor_id    TEXT NOT NULL,
  actor_name  TEXT NOT NULL,
  actor_role  TEXT NOT NULL,
  action      TEXT NOT NULL CHECK (action IN ('CREATE', 'UPDATE', 'DELETE', 'IMPORT', 'CLEAR_DEMO', 'UPLOAD', 'AUTH')),
  collection  TEXT NOT NULL,
  target_id   TEXT NOT NULL,
  summary     TEXT NOT NULL
);

-- 19. Riwayat Pencadangan & Pemulihan Data
CREATE TABLE IF NOT EXISTS riwayat_cadangan (
  id          TEXT PRIMARY KEY,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  actor_id    TEXT NOT NULL,
  actor_name  TEXT NOT NULL,
  format      TEXT NOT NULL CHECK (format IN ('json', 'xlsx', 'restore')),
  file_name   TEXT NOT NULL DEFAULT '',
  total_rows  INTEGER NOT NULL DEFAULT 0 CHECK (total_rows >= 0),
  notes       TEXT NOT NULL DEFAULT ''
);

-- Indeks Kinerja Kueri
CREATE INDEX IF NOT EXISTS idx_pegawai_opd ON pegawai (opd);
CREATE INDEX IF NOT EXISTS idx_pegawai_nip ON pegawai (nip);
CREATE INDEX IF NOT EXISTS idx_pegawai_nama ON pegawai (nama);
CREATE INDEX IF NOT EXISTS idx_pegawai_status ON pegawai (status);
CREATE INDEX IF NOT EXISTS idx_profil_opd ON profil (opd);
CREATE INDEX IF NOT EXISTS idx_profil_nama ON profil (nama);
CREATE INDEX IF NOT EXISTS idx_profil_pegawai ON profil (pegawai_id);
CREATE INDEX IF NOT EXISTS idx_profil_kebutuhan ON profil (kebutuhan);
CREATE INDEX IF NOT EXISTS idx_program_kebutuhan ON program (kebutuhan);
CREATE INDEX IF NOT EXISTS idx_idp_opd ON idp (opd);
CREATE INDEX IF NOT EXISTS idx_idp_nip ON idp (nip);
CREATE INDEX IF NOT EXISTS idx_idp_level ON idp (level);
CREATE INDEX IF NOT EXISTS idx_idp_pegawai ON idp (pegawai_id);
CREATE INDEX IF NOT EXISTS idx_f8_program ON f8 (program);
CREATE INDEX IF NOT EXISTS idx_f9_pegawai ON f9 (pegawai_id);
CREATE INDEX IF NOT EXISTS idx_dok_tanggal ON dok (tanggal);
CREATE INDEX IF NOT EXISTS idx_forum_tanggal ON forum (tanggal);
CREATE INDEX IF NOT EXISTS idx_klar_opd ON klar (opd);
CREATE INDEX IF NOT EXISTS idx_klar_tanggal ON klar (tanggal);
CREATE INDEX IF NOT EXISTS idx_attachments_target ON attachments (target_type, target_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_timestamp ON audit_logs (timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_revoked_sessions_expires_at ON revoked_sessions (expires_at);
CREATE INDEX IF NOT EXISTS idx_revoked_sessions_uid ON revoked_sessions (uid);
CREATE INDEX IF NOT EXISTS idx_sesi_uid ON sesi (uid);
CREATE INDEX IF NOT EXISTS idx_sesi_expires_at ON sesi (expires_at);
CREATE INDEX IF NOT EXISTS idx_riwayat_cadangan_created_at ON riwayat_cadangan (created_at DESC);

-- Pemicu Pembaruan updated_at
DO $$
DECLARE
  t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'opd', 'pegawai', 'profil', 'kebprio', 'program', 'idp',
    'f8', 'f9', 'tim', 'tugas', 'forum', 'dok', 'klar',
    'akun', 'auth_credentials', 'conf'
  ]
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%I_updated_at ON %I;', t, t);
    EXECUTE format(
      'CREATE TRIGGER trg_%I_updated_at BEFORE UPDATE ON %I FOR EACH ROW EXECUTE FUNCTION sibako_set_updated_at();',
      t, t
    );
  END LOOP;
END;
$$;

-- ----------------------------------------------------------------------------
-- 0006: Penyimpanan status aplikasi & lampiran (hosting serverless)
-- ----------------------------------------------------------------------------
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
