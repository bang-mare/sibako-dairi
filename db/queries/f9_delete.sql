-- Menghapus evaluasi F9 berdasarkan ID.
DELETE FROM f9 WHERE id = $1 RETURNING id;
