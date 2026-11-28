-- Menghapus rencana IDP berdasarkan ID.
DELETE FROM idp WHERE id = $1 RETURNING id;
