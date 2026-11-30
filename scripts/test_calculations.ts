import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  computeDashboardAggregate,
  computeF3,
  computeF7,
  computeF8Avg,
  computeF9Avg,
  computeJadwalMundur,
  computeTujuhLangkah,
  DEFAULT_CONF,
  fmtPct,
  isWorkDay,
  jpKurangPegawai,
  kategoriSkor,
  metodeSaran,
  progTotalAnggaran,
  progTotalPeserta,
  skorGabungan,
  slugKeb,
  stepWorkDaysBack,
  toIsoDate,
} from '../src/utils/calculations.js';
import type {
  ConfItem,
  DokItem,
  F8Item,
  F9Item,
  IdpItem,
  KebPrioItem,
  KlarItem,
  OpdItem,
  PegawaiItem,
  ProfilItem,
  ProgramItem,
  TimItem,
  TugasItem,
} from '../src/types/simKompetensi.js';

interface SampleDataset {
  opd: OpdItem[];
  pegawai: PegawaiItem[];
  profil: ProfilItem[];
  program: ProgramItem[];
  idp: IdpItem[];
  f8: F8Item[];
  f9: F9Item[];
  tim: TimItem[];
  tugas: TugasItem[];
  dok: DokItem[];
  klar: KlarItem[];
}

function loadDoc03Sample(): SampleDataset {
  const p = path.resolve(process.cwd(), 'private_assets/aistudio/03_Data_Contoh_Fiktif_285a4065.json');
  return JSON.parse(fs.readFileSync(p, 'utf-8')) as SampleDataset;
}

function main(): void {
  const sample = loadDoc03Sample();
  const conf: ConfItem = { ...DEFAULT_CONF, targetSK: '2027-05-14', libur: '' };

  console.log('1. Menguji data dasar, skorGabungan, kategoriSkor, jpKurangPegawai...');
  assert.equal(sample.opd.length, 8);
  assert.equal(sample.opd.filter((o) => o.c1 && o.c2 && o.c3 && o.c4).length, 5, 'OPD lengkap harus 5 dari 8');
  assert.equal(sample.pegawai.length, 24);
  assert.equal(sample.pegawai.filter((p) => p.status === 'PNS').length, 19);
  assert.equal(sample.profil.length, 24);
  assert.equal(sample.program.length, 5);
  assert.equal(sample.idp.length, 15);
  assert.equal(sample.f8.length, 5);
  assert.equal(sample.f9.length, 4);

  assert.equal(skorGabungan({ skorK: '2', skorKinerja: '3' }), 2.5);
  assert.equal(skorGabungan({ skorK: '1', skorKinerja: '2' }), 1.5);
  assert.equal(skorGabungan({ skorK: '', skorKinerja: '2' }), 2);
  assert.equal(skorGabungan({ skorK: '', skorKinerja: '' }), 0);

  assert.equal(kategoriSkor(2.5, conf), 'Tinggi');
  assert.equal(kategoriSkor(2.4, conf), 'Sedang');
  assert.equal(kategoriSkor(1.5, conf), 'Sedang');
  assert.equal(kategoriSkor(1.4, conf), 'Rendah');
  assert.equal(kategoriSkor(0, conf), '');

  assert.equal(metodeSaran('Pengetahuan'), 'Formal + Sosial');
  assert.equal(metodeSaran('Keterampilan'), 'Pengalaman + Sosial');
  assert.equal(metodeSaran('Perilaku'), 'Pengalaman + Sosial');

  assert.equal(jpKurangPegawai(sample.pegawai[0], conf), null, 'PPPK bawaan tanpa batas JP = null');
  assert.equal(jpKurangPegawai(sample.pegawai[1], conf), 8, 'PNS jpLalu 12 -> kurang 8 JP');
  assert.equal(jpKurangPegawai(sample.pegawai[9], conf), 0, 'PNS jpLalu 20 -> kurang 0 JP');

  assert.equal(slugKeb('Analisis kebutuhan pelatihan (2027)!'), 'analisis-kebutuhan-pelatihan-2027');

  console.log('2. Menguji Tabel F3 sesuai contoh hitung Dokumen 02...');
  const f3 = computeF3(sample.profil, sample.opd, [], conf);
  assert.equal(f3.totalOpd, 8);
  assert.equal(Number(f3.rataSemua.toFixed(2)), 1.98, 'rataSemua harus 1,98');

  const expectedF3: Array<{
    kebutuhan: string;
    jOpd: number;
    n: number;
    avg: number;
    kat: string;
    saran: string;
  }> = [
    {
      kebutuhan: 'Analisis kebutuhan pelatihan',
      jOpd: 6,
      n: 6,
      avg: 2.0,
      kat: 'Sedang',
      saran: 'Tinggi',
    },
    {
      kebutuhan: 'Penyusunan laporan kinerja dan SKP',
      jOpd: 3,
      n: 3,
      avg: 2.5,
      kat: 'Tinggi',
      saran: 'Tinggi',
    },
    {
      kebutuhan: 'Pengelolaan keuangan dan pengadaan',
      jOpd: 5,
      n: 5,
      avg: 2.0,
      kat: 'Sedang',
      saran: 'Tinggi',
    },
    {
      kebutuhan: 'Pelayanan publik yang responsif',
      jOpd: 3,
      n: 3,
      avg: 2.0,
      kat: 'Sedang',
      saran: 'Tinggi',
    },
    {
      kebutuhan: 'Kepemimpinan dan pengelolaan tim',
      jOpd: 5,
      n: 5,
      avg: 1.9,
      kat: 'Sedang',
      saran: 'Sedang',
    },
    {
      kebutuhan: 'Perencanaan dan penganggaran berbasis kinerja',
      jOpd: 2,
      n: 2,
      avg: 1.5,
      kat: 'Sedang',
      saran: 'Sedang',
    },
  ];

  assert.equal(f3.rows.length, expectedF3.length);
  for (const exp of expectedF3) {
    const found = f3.rows.find((r) => r.kebutuhan === exp.kebutuhan);
    assert.ok(found, `Kebutuhan "${exp.kebutuhan}" harus ada pada hasil F3`);
    assert.equal(found.jOpd, exp.jOpd);
    assert.equal(found.n, exp.n);
    assert.equal(found.avg, exp.avg);
    assert.equal(found.kat, exp.kat);
    assert.equal(found.saran, exp.saran);
  }
  const akpRow = f3.rows.find((r) => r.kebutuhan === 'Analisis kebutuhan pelatihan')!;
  assert.equal(akpRow.porsi, 0.75);

  // Uji override prioritas final (kebprio) dan urutan prioritas efektif
  const overrides: KebPrioItem[] = [
    {
      id: slugKeb('Perencanaan dan penganggaran berbasis kinerja'),
      kebutuhan: 'Perencanaan dan penganggaran berbasis kinerja',
      final: 'Tinggi',
      level: 'Strategis',
    },
    {
      id: slugKeb('Penyusunan laporan kinerja dan SKP'),
      kebutuhan: 'Penyusunan laporan kinerja dan SKP',
      final: 'Rendah',
      level: '',
    },
  ];
  const f3WithOverride = computeF3(sample.profil, sample.opd, overrides, conf);
  assert.equal(
    f3WithOverride.rows[0].kebutuhan,
    'Analisis kebutuhan pelatihan',
    'Baris teratas setelah override harus berprioritas efektif Tinggi dengan avg tertinggi'
  );
  assert.equal(
    f3WithOverride.rows[f3WithOverride.rows.length - 1].kebutuhan,
    'Penyusunan laporan kinerja dan SKP',
    'Prioritas efektif Rendah dari kebprio harus turun ke urutan paling bawah'
  );

  console.log('3. Menguji perhitungan Program Ditetapkan & Anggaran...');
  const ditetapkan = sample.program.filter((p) => p.statusTetap === 'Ditetapkan');
  assert.deepEqual(
    ditetapkan.map((p) => p.id),
    ['r1', 'r2', 'r3']
  );
  const totalPeserta = ditetapkan.reduce((acc, p) => acc + progTotalPeserta(p), 0);
  const totalAnggaran = ditetapkan.reduce((acc, p) => acc + progTotalAnggaran(p), 0);
  assert.equal(totalPeserta, 46, 'Total peserta program ditetapkan harus 46');
  assert.equal(progTotalAnggaran(ditetapkan[0]), 12_800_000, 'Anggaran r1 harus Rp12.800.000');
  assert.equal(progTotalAnggaran(ditetapkan[1]), 10_800_000, 'Anggaran r2 harus Rp10.800.000');
  assert.equal(progTotalAnggaran(ditetapkan[2]), 42_000_000, 'Anggaran r3 harus Rp42.000.000');
  assert.equal(totalAnggaran, 65_600_000, 'Total anggaran program ditetapkan harus Rp65.600.000');

  console.log('4. Menguji Evaluasi F7, F8, F9 sesuai contoh hitung Dokumen 02...');
  const f7r1 = computeF7(sample.program[0], conf)!;
  const f7r2 = computeF7(sample.program[1], conf)!;
  const f7r3 = computeF7(sample.program[2], conf)!;
  assert.equal(f7r1.status, 'Sesuai');
  assert.equal(fmtPct(f7r1.rasioPeserta, 1), '100%');
  assert.equal(fmtPct(f7r1.rasioJp, 1), '100%');
  assert.equal(fmtPct(f7r1.rasioAnggaran, 1), '94%');

  assert.equal(f7r2.status, 'Sesuai');
  assert.equal(fmtPct(f7r2.rasioPeserta, 1), '100%');
  assert.equal(fmtPct(f7r2.rasioJp, 1), '92%');
  assert.equal(fmtPct(f7r2.rasioAnggaran, 1), '97%');

  assert.equal(f7r3.status, 'Sebagian');
  assert.equal(fmtPct(f7r3.rasioPeserta, 1), '75%');
  assert.equal(fmtPct(f7r3.rasioJp, 1), '75%');
  assert.equal(fmtPct(f7r3.rasioAnggaran, 1), '64%');

  assert.equal(computeF7(sample.program[3], conf), null, 'Program tanpa realPeserta menghasilkan null');
  // Edge case F7 Tidak sesuai (< 0.5) & fallback angRencana ke biaya * p1
  const f7Tidak = computeF7(
    {
      ...sample.program[0],
      p1: 10,
      biaya: 1_000_000,
      realPeserta: 4,
      jpRencana: 20,
      jpReal: 20,
      angRencana: '',
      angReal: 4_000_000,
      waktuOk: 'Ya',
      metodeOk: 'Ya',
    },
    conf
  )!;
  assert.equal(f7Tidak.status, 'Tidak sesuai');
  assert.equal(f7Tidak.rasioAnggaran, 0.4);

  const f8Avgs = sample.f8.map((r) => computeF8Avg(r).toFixed(2));
  assert.deepEqual(f8Avgs, ['2.83', '2.83', '3.33', '2.67', '3.50']);

  const f9Avgs = sample.f9.map((r) => computeF9Avg(r).toFixed(2));
  assert.deepEqual(f9Avgs, ['3.00', '2.75', '2.75', '3.25']);

  console.log('5. Menguji Jadwal Kerja Mundur (target 14 Mei 2027, tanpa libur)...');
  const jadwal = computeJadwalMundur(sample.tugas, conf, new Date(2026, 10, 1));
  const expectedDates: Array<[number, string, string]> = [
    [1, '2026-12-15', '2027-01-04'],
    [2, '2027-01-05', '2027-01-07'],
    [3, '2027-01-08', '2027-01-28'],
    [4, '2027-01-29', '2027-02-09'],
    [5, '2027-02-10', '2027-02-23'],
    [6, '2027-02-24', '2027-03-04'],
    [7, '2027-03-05', '2027-03-11'],
    [8, '2027-03-12', '2027-04-01'],
    [9, '2027-04-02', '2027-04-06'],
    [10, '2027-04-07', '2027-04-27'],
    [11, '2027-04-28', '2027-04-30'],
    [12, '2027-05-03', '2027-05-14'],
  ];
  assert.equal(jadwal.rows.length, 12);
  for (let i = 0; i < expectedDates.length; i++) {
    const [urut, mulIso, selIso] = expectedDates[i];
    assert.equal(jadwal.rows[i].urut, urut);
    assert.equal(toIsoDate(jadwal.rows[i].mul!), mulIso, `Mulai tahapan ${urut} harus ${mulIso}`);
    assert.equal(toIsoDate(jadwal.rows[i].sel!), selIso, `Selesai tahapan ${urut} harus ${selIso}`);
  }
  assert.equal(toIsoDate(jadwal.firstStart!), '2026-12-15');

  // Uji mundur melewati hari libur nasional & akhir pekan
  const holidays = new Set(['2027-05-14']);
  assert.equal(isWorkDay(new Date(2027, 4, 14), holidays), false);
  assert.equal(toIsoDate(stepWorkDaysBack(new Date(2027, 4, 14), 1, holidays)), '2027-05-13');
  const jadwalWithHoliday = computeJadwalMundur(
    [{ id: 't1', urut: 1, nama: 'Uji', pic: '', durasi: 2, status: 'Belum mulai', keluaran: '' }],
    { ...conf, libur: '2027-05-14' },
    new Date(2027, 5, 1) // setelah target -> terlambat
  );
  assert.equal(toIsoDate(jadwalWithHoliday.rows[0].sel!), '2027-05-13');
  assert.equal(toIsoDate(jadwalWithHoliday.rows[0].mul!), '2027-05-12');
  assert.equal(jadwalWithHoliday.overdueCount, 1);

  console.log('6. Menguji Rekap Dasbor, IDP, dan Status Tujuh Langkah...');
  const agg = computeDashboardAggregate({
    opd: sample.opd,
    pegawai: sample.pegawai,
    profil: sample.profil,
    kebprio: [],
    program: sample.program,
    idp: sample.idp,
    f8: sample.f8,
    f9: sample.f9,
    tugas: sample.tugas,
    klar: sample.klar,
    conf,
  });
  assert.equal(agg.opdTotal, 8);
  assert.equal(agg.opdLengkap, 5);
  assert.equal(agg.idpTotal, 15);
  assert.equal(agg.idpDisetujui, 13);
  assert.equal(agg.idpJpRencana, 304);
  assert.equal(agg.idpJpRealisasi, 229);
  assert.equal(fmtPct(agg.idpJpRealisasi, agg.idpJpRencana), '75%');
  assert.equal(agg.totalPesertaDitetapkan, 46);
  assert.equal(agg.totalAnggaranDitetapkan, 65_600_000);

  const tujuh = computeTujuhLangkah({
    tim: sample.tim,
    opd: sample.opd,
    pegawai: sample.pegawai,
    profil: sample.profil,
    program: sample.program,
    dok: sample.dok,
    idp: sample.idp,
    f8: sample.f8,
    f9: sample.f9,
    conf,
  });
  assert.equal(tujuh.steps[0].status, 'Selesai', 'Langkah 1-2 Selesai karena ada tim');
  assert.equal(tujuh.steps[1].status, 'Berjalan', 'Langkah 3 Berjalan karena 5/8 OPD lengkap');
  assert.equal(tujuh.skSequenceWarning, false, 'SK Penetapan HCDP masih Belum sehingga tidak ada peringatan');

  const tujuhWarning = computeTujuhLangkah({
    tim: sample.tim,
    opd: sample.opd,
    pegawai: sample.pegawai,
    profil: sample.profil,
    program: sample.program,
    dok: [
      { id: 'd2', nama: 'SK Struktur ASN Corpu', jenis: 'SK', status: 'Diajukan' },
      { id: 'd8', nama: 'SK Penetapan HCDP', jenis: 'SK', status: 'Diajukan' },
    ],
    idp: sample.idp,
    f8: sample.f8,
    f9: sample.f9,
    conf,
  });
  assert.equal(
    tujuhWarning.skSequenceWarning,
    true,
    'Peringatan urutan SK wajib aktif bila SK HCDP diajukan sebelum SK Struktur ASN Corpu Terbit'
  );

  console.log('\nSEMUA UJI PERHITUNGAN DOKUMEN 02 LULUS!');
}

main();
