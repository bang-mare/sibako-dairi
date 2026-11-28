-- Mengambil daftar penetapan prioritas final F3.
SELECT id, kebutuhan, final, level, demo
FROM kebprio
ORDER BY kebutuhan ASC;
