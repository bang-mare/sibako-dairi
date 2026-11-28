-- Menyimpan atau memperbarui pengaturan sistem dan parameter aturan hitung utama.
INSERT INTO conf (
  id, tahun_awal, batas, kontak, target_sk, libur,
  jp_minimum_pns, jp_batas_pppk,
  ambang_tinggi, ambang_sedang, porsi_tinggi, porsi_sedang,
  ambang_f7_sesuai, ambang_f7_tidak, batas_anggaran_f7,
  ambang_f8_baik, ambang_f9_tinggi, ambang_f9_sedang, alur_surat, allowed_register_domains, notif_email_penerima
)
VALUES (
  'main', $1, $2, $3, $4, $5,
  $6, $7,
  $8, $9, $10, $11,
  $12, $13, $14,
  $15, $16, $17, $18, $19, $20
)
ON CONFLICT (id) DO UPDATE SET
  tahun_awal = EXCLUDED.tahun_awal,
  batas = EXCLUDED.batas,
  kontak = EXCLUDED.kontak,
  target_sk = EXCLUDED.target_sk,
  libur = EXCLUDED.libur,
  jp_minimum_pns = EXCLUDED.jp_minimum_pns,
  jp_batas_pppk = EXCLUDED.jp_batas_pppk,
  ambang_tinggi = EXCLUDED.ambang_tinggi,
  ambang_sedang = EXCLUDED.ambang_sedang,
  porsi_tinggi = EXCLUDED.porsi_tinggi,
  porsi_sedang = EXCLUDED.porsi_sedang,
  ambang_f7_sesuai = EXCLUDED.ambang_f7_sesuai,
  ambang_f7_tidak = EXCLUDED.ambang_f7_tidak,
  batas_anggaran_f7 = EXCLUDED.batas_anggaran_f7,
  ambang_f8_baik = EXCLUDED.ambang_f8_baik,
  ambang_f9_tinggi = EXCLUDED.ambang_f9_tinggi,
  ambang_f9_sedang = EXCLUDED.ambang_f9_sedang,
  alur_surat = EXCLUDED.alur_surat,
  allowed_register_domains = EXCLUDED.allowed_register_domains,
  notif_email_penerima = EXCLUDED.notif_email_penerima
RETURNING id;
