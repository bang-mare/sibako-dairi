-- Mengambil daftar dokumen dan SK HCDP beserta tautan bukti.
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
ORDER BY id ASC;
