-- Membatasi waktu tunggu kunci transaksi app_state agar tidak menggantung.
SET LOCAL lock_timeout = '15s';
