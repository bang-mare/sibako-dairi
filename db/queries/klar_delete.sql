-- Menghapus catatan klarifikasi berdasarkan ID.
DELETE FROM klar WHERE id = $1 RETURNING id;
