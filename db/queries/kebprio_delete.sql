-- Menghapus penetapan prioritas berdasarkan ID.
DELETE FROM kebprio WHERE id = $1 RETURNING id;
