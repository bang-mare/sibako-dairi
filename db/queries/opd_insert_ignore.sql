-- Menambahkan OPD baru secara aman apabila belum terdaftar (mengabaikan konflik nama).
INSERT INTO opd (id, nama, kontak, c1, c2, c3, c4, catatan, demo)
VALUES ($1, $2, '', FALSE, FALSE, FALSE, FALSE, COALESCE($3, ''), COALESCE($4, FALSE))
ON CONFLICT (nama) DO NOTHING
RETURNING id;
