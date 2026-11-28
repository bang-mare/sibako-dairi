-- Menghapus tahapan tugas berdasarkan ID.
DELETE FROM tugas WHERE id = $1 RETURNING id;
