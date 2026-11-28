-- Mengambil daftar tahapan jadwal kerja mundur.
SELECT id, urut, nama, pic, durasi, status, keluaran, catatan, demo
FROM tugas
ORDER BY urut ASC;
