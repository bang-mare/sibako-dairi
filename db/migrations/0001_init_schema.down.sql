-- Tujuan          : Membatalkan migrasi 0001_init_schema.sql dengan menghapus seluruh tabel inti
--                   dan fungsi pemicu updated_at.
-- Tanggal         : 2026-11-27
-- Cara membatalkan: Jalankan file ini hanya bila ingin menghapus total seluruh skema SIBAKO Dairi.

DROP TABLE IF EXISTS audit_logs CASCADE;
DROP TABLE IF EXISTS attachments CASCADE;
DROP TABLE IF EXISTS conf CASCADE;
DROP TABLE IF EXISTS auth_credentials CASCADE;
DROP TABLE IF EXISTS akun CASCADE;
DROP TABLE IF EXISTS klar CASCADE;
DROP TABLE IF EXISTS dok CASCADE;
DROP TABLE IF EXISTS forum CASCADE;
DROP TABLE IF EXISTS tugas CASCADE;
DROP TABLE IF EXISTS tim CASCADE;
DROP TABLE IF EXISTS f9 CASCADE;
DROP TABLE IF EXISTS f8 CASCADE;
DROP TABLE IF EXISTS idp CASCADE;
DROP TABLE IF EXISTS program CASCADE;
DROP TABLE IF EXISTS kebprio CASCADE;
DROP TABLE IF EXISTS profil CASCADE;
DROP TABLE IF EXISTS pegawai CASCADE;
DROP TABLE IF EXISTS opd CASCADE;
DROP FUNCTION IF EXISTS sibako_set_updated_at() CASCADE;
