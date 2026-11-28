-- Menghapus data pegawai ASN berdasarkan ID.
DELETE FROM pegawai WHERE id = $1 RETURNING id;
