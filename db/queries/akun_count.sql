-- Menghitung jumlah akun terdaftar untuk deteksi inisialisasi Admin awal.
SELECT COUNT(*)::BIGINT AS total
FROM akun;
