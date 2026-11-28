-- Menyimpan atau memperbarui penetapan prioritas final kebutuhan (F3).
INSERT INTO kebprio (id, kebutuhan, final, level, demo)
VALUES ($1, $2, COALESCE($3, ''), COALESCE($4, ''), COALESCE($5, FALSE))
ON CONFLICT (id) DO UPDATE SET
  kebutuhan = EXCLUDED.kebutuhan,
  final = EXCLUDED.final,
  level = EXCLUDED.level,
  demo = EXCLUDED.demo
RETURNING id, kebutuhan, final, level, demo;
