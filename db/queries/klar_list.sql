-- Mengambil daftar catatan klarifikasi OPD.
SELECT id, opd, tanggal, kebutuhan, temuan, tindak, status, demo
FROM klar
ORDER BY tanggal DESC, opd ASC;
