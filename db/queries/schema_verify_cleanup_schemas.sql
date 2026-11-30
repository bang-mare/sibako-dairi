-- Membersihkan skema sementara setelah verifikasi kesetaraan selesai
SET search_path TO public;
DROP SCHEMA IF EXISTS _sibako_verify_full CASCADE;
DROP SCHEMA IF EXISTS _sibako_verify_mig CASCADE;
