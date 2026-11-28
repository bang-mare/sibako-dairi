-- Menghapus dokumen berdasarkan ID.
DELETE FROM dok WHERE id = $1 RETURNING id;
