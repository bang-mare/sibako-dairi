-- Menghapus profil kompetensi berdasarkan ID.
DELETE FROM profil WHERE id = $1 RETURNING id;
