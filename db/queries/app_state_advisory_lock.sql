-- Kunci transaksi advisory agar pembuatan skema app_state serentak tetap aman.
SELECT pg_advisory_xact_lock(727001);
