-- Menghitung jumlah pegawai ASN per OPD secara agregat.
SELECT
  opd,
  COUNT(*)::INTEGER AS total
FROM pegawai
WHERE ($1 = '' OR opd = $1)
GROUP BY opd
ORDER BY opd ASC;
