-- Menghapus penilaian F8 berdasarkan ID.
DELETE FROM f8 WHERE id = $1 RETURNING id;
