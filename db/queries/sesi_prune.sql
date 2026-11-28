-- Membersihkan catatan sesi yang sudah kedaluwarsa.
DELETE FROM sesi
WHERE expires_at <= NOW();
