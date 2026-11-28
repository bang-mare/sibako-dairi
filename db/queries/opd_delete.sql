-- Menghapus data OPD berdasarkan ID.
DELETE FROM opd WHERE id = $1 RETURNING id;
