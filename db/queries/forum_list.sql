-- Mengambil daftar agenda & risalah Forum Operasional dan Forum Strategis.
SELECT id, jenis, tanggal, waktu, tempat, agenda, undangan, hadir, keputusan, status, demo
FROM forum
ORDER BY tanggal ASC, id ASC;
