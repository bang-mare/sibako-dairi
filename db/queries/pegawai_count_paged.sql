-- Menghitung total pegawai ASN sesuai filter OPD, status, NIP, dan kata kunci.
SELECT COUNT(*)::INTEGER AS total
FROM pegawai
WHERE ($1 = '' OR opd = $1)
  AND ($2 = '' OR status = $2)
  AND ($3 = '' OR nip = $3)
  AND (
    $4 = ''
    OR nama ILIKE '%' || $4 || '%'
    OR nip ILIKE '%' || $4 || '%'
    OR jabatan ILIKE '%' || $4 || '%'
    OR opd ILIKE '%' || $4 || '%'
  );
