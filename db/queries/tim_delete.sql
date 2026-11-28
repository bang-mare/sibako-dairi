-- Menghapus anggota tim penyusun berdasarkan ID.
DELETE FROM tim WHERE id = $1 RETURNING id;
