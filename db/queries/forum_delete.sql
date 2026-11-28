-- Menghapus agenda forum berdasarkan ID.
DELETE FROM forum WHERE id = $1 RETURNING id;
