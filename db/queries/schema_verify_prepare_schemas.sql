-- Menyiapkan dua skema sementara bersih untuk uji kesetaraan schema.sql vs migrasi
DROP SCHEMA IF EXISTS _sibako_verify_full CASCADE;
DROP SCHEMA IF EXISTS _sibako_verify_mig CASCADE;
CREATE SCHEMA _sibako_verify_full;
CREATE SCHEMA _sibako_verify_mig;
