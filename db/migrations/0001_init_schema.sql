-- Tujuan          : Membuat seluruh tabel inti SIBAKO Dairi (OPD, Pegawai, Profil, Prioritas,
--                   Program HCDP, IDP, Evaluasi F8/F9, Tim, Tugas, Forum, Dokumen, Klarifikasi,
--                   Akun, Kredensial, Konfigurasi, Lampiran, Jejak Audit) beserta pemicu updated_at.
-- Tanggal         : 2026-11-27
-- Cara membatalkan: Jalankan berkas pasangan 0001_init_schema.down.sql untuk menghapus tabel & fungsi.

CREATE TABLE IF NOT EXISTS schema_migrations (
  version     TEXT PRIMARY KEY,
  filename    TEXT NOT NULL,
  checksum    TEXT NOT NULL,
  applied_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE OR REPLACE FUNCTION sibako_set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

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

CREATE TABLE IF NOT EXISTS kebprio (
  id          TEXT PRIMARY KEY,
  kebutuhan   TEXT NOT NULL UNIQUE,
  final       TEXT NOT NULL DEFAULT '' CHECK (final IN ('', 'Tinggi', 'Sedang', 'Rendah')),
  level       TEXT NOT NULL DEFAULT '' CHECK (level IN ('', 'Teknis', 'Operasional', 'Strategis')),
  demo        BOOLEAN NOT NULL DEFAULT FALSE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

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

CREATE TABLE IF NOT EXISTS idp (
  id           TEXT PRIMARY KEY,
  pegawai_id   TEXT NOT NULL REFERENCES pegawai(id) ON DELETE CASCADE,
  nama         TEXT NOT NULL DEFAULT '',
  nip          TEXT NOT NULL DEFAULT '',
  opd          TEXT NOT NULL DEFAULT '',
  kompetensi   TEXT NOT NULL,
  bentuk       TEXT NOT NULL CHECK (bentuk IN ('Pengetahuan', 'Keterampilan', 'Perilaku')),
  jp           NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (jp >= 0),
  triwulan     TEXT NOT NULL DEFAULT 'I',
  level        TEXT NOT NULL CHECK (level IN ('Teknis', 'Operasional', 'Strategis')),
  formal       TEXT NOT NULL DEFAULT '',
  sosial       TEXT NOT NULL DEFAULT '',
  pengalaman   TEXT NOT NULL DEFAULT '',
  kelompok     TEXT NOT NULL DEFAULT '',
  skp          TEXT NOT NULL DEFAULT '',
  keputusan    TEXT NOT NULL DEFAULT 'Belum',
  catatan_v    TEXT NOT NULL DEFAULT '',
  real_jp      NUMERIC(10, 2) CHECK (real_jp IS NULL OR real_jp >= 0),
  status_real  TEXT NOT NULL DEFAULT '',
  dampak       TEXT NOT NULL DEFAULT '',
  demo         BOOLEAN NOT NULL DEFAULT FALSE,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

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

CREATE TABLE IF NOT EXISTS dok (
  id          TEXT PRIMARY KEY,
  nama        TEXT NOT NULL,
  jenis       TEXT NOT NULL DEFAULT 'Dokumen',
  status      TEXT NOT NULL DEFAULT 'Belum',
  nomor       TEXT NOT NULL DEFAULT '',
  tanggal     TEXT NOT NULL DEFAULT '',
  catatan     TEXT NOT NULL DEFAULT '',
  demo        BOOLEAN NOT NULL DEFAULT FALSE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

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

CREATE TABLE IF NOT EXISTS akun (
  id            TEXT PRIMARY KEY,
  email         TEXT NOT NULL UNIQUE,
  display_name  TEXT NOT NULL,
  role          TEXT NOT NULL DEFAULT 'belum' CHECK (role IN ('admin', 'opd', 'asn', 'pimpinan', 'belum')),
  opd           TEXT NOT NULL DEFAULT '',
  nip           TEXT NOT NULL DEFAULT '',
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS auth_credentials (
  uid            TEXT PRIMARY KEY REFERENCES akun(id) ON DELETE CASCADE,
  email          TEXT NOT NULL UNIQUE,
  password_hash  TEXT NOT NULL,
  salt           TEXT NOT NULL,
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS conf (
  id                 TEXT PRIMARY KEY,
  tahun_awal         INTEGER NOT NULL DEFAULT 2027,
  batas              TEXT NOT NULL DEFAULT '',
  kontak             TEXT NOT NULL DEFAULT '',
  target_sk          TEXT NOT NULL DEFAULT '',
  libur              TEXT NOT NULL DEFAULT '',
  jp_minimum_pns     NUMERIC(8, 2) NOT NULL DEFAULT 20,
  jp_batas_pppk      NUMERIC(8, 2),
  ambang_tinggi      NUMERIC(6, 3) NOT NULL DEFAULT 2.5,
  ambang_sedang      NUMERIC(6, 3) NOT NULL DEFAULT 1.5,
  porsi_tinggi       NUMERIC(8, 6) NOT NULL DEFAULT 0.333333,
  porsi_sedang       NUMERIC(8, 6) NOT NULL DEFAULT 0.166667,
  ambang_f7_sesuai   NUMERIC(6, 3) NOT NULL DEFAULT 0.8,
  ambang_f7_tidak    NUMERIC(6, 3) NOT NULL DEFAULT 0.5,
  batas_anggaran_f7  NUMERIC(6, 3) NOT NULL DEFAULT 1.05,
  ambang_f8_baik     NUMERIC(6, 3) NOT NULL DEFAULT 3.0,
  ambang_f9_tinggi   NUMERIC(6, 3) NOT NULL DEFAULT 3.5,
  ambang_f9_sedang   NUMERIC(6, 3) NOT NULL DEFAULT 2.5,
  alur_surat         TEXT NOT NULL DEFAULT 'Kepala BKPSDM',
  updated_at         TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS attachments (
  id           TEXT PRIMARY KEY,
  target_type  TEXT NOT NULL CHECK (target_type IN ('idp', 'dok')),
  target_id    TEXT NOT NULL,
  file_name    TEXT NOT NULL,
  mime_type    TEXT NOT NULL,
  size_bytes   INTEGER NOT NULL CHECK (size_bytes >= 0),
  storage_key  TEXT NOT NULL,
  uploaded_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  uploaded_by  TEXT NOT NULL
);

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
