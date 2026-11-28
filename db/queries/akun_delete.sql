-- Menghapus akun pengguna berdasarkan ID.
DELETE FROM akun
WHERE id = $1
RETURNING id;
