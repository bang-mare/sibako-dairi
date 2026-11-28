-- Mengambil daftar anggota tim penyusun HCDP.
SELECT id, nama, jabatan, peran, tugas, kontak, demo
FROM tim
ORDER BY nama ASC;
