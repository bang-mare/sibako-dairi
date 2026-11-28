-- Mengambil pengaturan sistem dan parameter aturan hitung utama.
SELECT
  id,
  tahun_awal AS "tahunAwal",
  batas,
  kontak,
  target_sk AS "targetSK",
  libur,
  jp_minimum_pns::FLOAT8 AS "jpMinimumPns",
  jp_batas_pppk::FLOAT8 AS "jpBatasPppk",
  ambang_tinggi::FLOAT8 AS "ambangTinggi",
  ambang_sedang::FLOAT8 AS "ambangSedang",
  porsi_tinggi::FLOAT8 AS "porsiTinggi",
  porsi_sedang::FLOAT8 AS "porsiSedang",
  ambang_f7_sesuai::FLOAT8 AS "ambangF7Sesuai",
  ambang_f7_tidak::FLOAT8 AS "ambangF7Tidak",
  batas_anggaran_f7::FLOAT8 AS "batasAnggaranF7",
  ambang_f8_baik::FLOAT8 AS "ambangF8Baik",
  ambang_f9_tinggi::FLOAT8 AS "ambangF9Tinggi",
  ambang_f9_sedang::FLOAT8 AS "ambangF9Sedang",
  alur_surat AS "alurSurat",
  allowed_register_domains AS "allowedRegisterDomains",
  notif_email_penerima AS "notifEmailPenerima"
FROM conf
WHERE id = 'main'
LIMIT 1;
