-- Mengambil satu dokumen/SK berdasarkan ID.
SELECT
  id,
  nama,
  jenis,
  status,
  nomor,
  tanggal,
  catatan,
  tautan_bukti AS "tautanBukti",
  keterangan_bukti AS "keteranganBukti",
  demo
FROM dok
WHERE id = $1
LIMIT 1;
