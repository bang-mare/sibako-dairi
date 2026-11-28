-- Menghitung total profil kebutuhan kompetensi sesuai filter OPD dan pencarian.
SELECT COUNT(*)::INTEGER AS total
FROM profil
WHERE ($1 = '' OR opd = $1)
  AND (
    $2 = ''
    OR nama ILIKE '%' || $2 || '%'
    OR opd ILIKE '%' || $2 || '%'
    OR kebutuhan ILIKE '%' || $2 || '%'
  );
