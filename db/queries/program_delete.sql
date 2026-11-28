-- Menghapus program HCDP berdasarkan ID.
DELETE FROM program WHERE id = $1 RETURNING id;
