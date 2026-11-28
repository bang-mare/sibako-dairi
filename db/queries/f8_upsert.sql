-- Menambah atau memperbarui penilaian desain pembelajaran (F8).
INSERT INTO f8 (id, program, tanggal, penilai, a1, a2, a3, a4, a5, a6, saran, demo)
VALUES ($1, $2, COALESCE($3, ''), COALESCE($4, 'Peserta'), $5, $6, $7, $8, $9, $10, COALESCE($11, ''), COALESCE($12, FALSE))
ON CONFLICT (id) DO UPDATE SET
  program = EXCLUDED.program,
  tanggal = EXCLUDED.tanggal,
  penilai = EXCLUDED.penilai,
  a1 = EXCLUDED.a1,
  a2 = EXCLUDED.a2,
  a3 = EXCLUDED.a3,
  a4 = EXCLUDED.a4,
  a5 = EXCLUDED.a5,
  a6 = EXCLUDED.a6,
  saran = EXCLUDED.saran,
  demo = EXCLUDED.demo
RETURNING id;
