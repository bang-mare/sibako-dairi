-- Agregasi ringkasan angka dasbor di sisi server (PostgreSQL 14+).
SELECT
  (SELECT COUNT(*)::INTEGER FROM opd) AS "opdTotal",
  (SELECT COUNT(*)::INTEGER FROM opd WHERE c1 AND c2 AND c3 AND c4) AS "opdLengkap",
  (SELECT COUNT(*)::INTEGER FROM pegawai) AS "pegawaiTotal",
  (SELECT COUNT(*)::INTEGER FROM pegawai WHERE status = 'PNS') AS "pegawaiPns",
  (SELECT COUNT(*)::INTEGER FROM pegawai WHERE status = 'PPPK') AS "pegawaiPppk",
  (SELECT COUNT(*)::INTEGER FROM program WHERE status_tetap = 'Ditetapkan') AS "programDitetapkan",
  (SELECT COALESCE(SUM(p1 + p2 + p3 + p4 + p5), 0)::INTEGER FROM program WHERE status_tetap = 'Ditetapkan') AS "totalPesertaDitetapkan",
  (SELECT COALESCE(SUM((p1 + p2 + p3 + p4 + p5) * biaya), 0)::FLOAT8 FROM program WHERE status_tetap = 'Ditetapkan') AS "totalAnggaranDitetapkan",
  (SELECT COUNT(*)::INTEGER FROM idp) AS "idpTotal",
  (SELECT COUNT(*)::INTEGER FROM idp WHERE keputusan = 'Disetujui') AS "idpDisetujui",
  (SELECT COALESCE(SUM(jp), 0)::FLOAT8 FROM idp WHERE keputusan = 'Disetujui') AS "idpJpRencana",
  (SELECT COALESCE(SUM(COALESCE(real_jp, 0)), 0)::FLOAT8 FROM idp WHERE keputusan = 'Disetujui') AS "idpJpRealisasi",
  (SELECT AVG((a1 + a2 + a3 + a4 + a5 + a6) / 6.0)::FLOAT8 FROM f8) AS "f8Rata",
  (SELECT AVG((l1 + l2 + l3 + l4) / 4.0)::FLOAT8 FROM f9) AS "f9Rata",
  (SELECT COUNT(*)::INTEGER FROM tugas) AS "tahapanTotal",
  (SELECT COUNT(*)::INTEGER FROM klar WHERE status <> 'Selesai') AS "klarifikasiTerbuka",
  (
    EXISTS (SELECT 1 FROM opd WHERE demo = TRUE)
    OR EXISTS (SELECT 1 FROM pegawai WHERE demo = TRUE)
    OR EXISTS (SELECT 1 FROM profil WHERE demo = TRUE)
    OR EXISTS (SELECT 1 FROM program WHERE demo = TRUE)
    OR EXISTS (SELECT 1 FROM idp WHERE demo = TRUE)
  ) AS "hasDemoData";
