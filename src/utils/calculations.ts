import type {
  AppNotification,
  AspekPengembangan,
  ConfItem,
  DashboardAggregate,
  DokItem,
  F3Row,
  F8Item,
  F9Item,
  IdpItem,
  JadwalRow,
  JenisKompetensi,
  KebPrioItem,
  KlarItem,
  LevelKompetensi,
  OpdItem,
  PegawaiItem,
  PrioritasLevel,
  ProgramItem,
  ProfilItem,
  TimItem,
  TugasItem,
  UserRole,
} from '../types/simKompetensi.js';

export const ROLE_LABELS: Record<UserRole, string> = {
  admin: 'Admin BKPSDM',
  opd: 'Admin OPD',
  asn: 'Pegawai ASN',
  pimpinan: 'Pimpinan / CLO',
  belum: 'Belum diatur',
};

export const LEVELS: LevelKompetensi[] = ['Teknis', 'Operasional', 'Strategis'];
export const JENIS_KOMPETENSI: JenisKompetensi[] = ['Teknis', 'Manajerial', 'Sosial Kultural'];
export const ASPEK_PENGEMBANGAN: AspekPengembangan[] = ['Pengetahuan', 'Keterampilan', 'Perilaku'];

export const DEFAULT_CONF: ConfItem = {
  id: 'main',
  tahunAwal: 2027,
  batas: '[tanggal batas] (contoh)',
  kontak: 'Tim Pengembangan Kompetensi BKPSDM Dairi',
  targetSK: '2027-05-14',
  libur: '',
  jpMinimumPns: 20,
  jpBatasPppk: null,
  ambangTinggi: 2.5,
  ambangSedang: 1.5,
  porsiTinggi: 1 / 3,
  porsiSedang: 1 / 6,
  ambangF7Sesuai: 0.8,
  ambangF7Tidak: 0.5,
  batasAnggaranF7: 1.05,
  ambangF8Baik: 3.0,
  ambangF9Tinggi: 3.5,
  ambangF9Sedang: 2.5,
  alurSurat: 'Kepala BKPSDM',
  allowedRegisterDomains: '',
  notifEmailPenerima: '',
};

export function num(val: unknown): number {
  if (val === '' || val === null || val === undefined) return 0;
  const parsed = typeof val === 'number' ? val : parseFloat(String(val).replace(',', '.'));
  return Number.isFinite(parsed) ? parsed : 0;
}

export function fmtN(n: number | null | undefined, maxDigits = 1): string {
  return new Intl.NumberFormat('id-ID', { maximumFractionDigits: maxDigits }).format(n || 0);
}

export function fmtRp(n: number | null | undefined): string {
  return 'Rp' + new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 }).format(n || 0);
}

export function fmtPct(part: number, total: number): string {
  if (!total) return '–';
  return Math.round((part / total) * 100) + '%';
}

export function slugKeb(text: string): string {
  return (
    String(text || '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 80) || 'x'
  );
}

export function mergeConf(rawConf: Partial<ConfItem> | undefined | null): ConfItem {
  return {
    ...DEFAULT_CONF,
    ...(rawConf || {}),
    id: 'main',
    tahunAwal: num(rawConf?.tahunAwal) || DEFAULT_CONF.tahunAwal,
    targetSK: rawConf?.targetSK || DEFAULT_CONF.targetSK,
    jpMinimumPns: rawConf?.jpMinimumPns !== undefined ? num(rawConf.jpMinimumPns) : DEFAULT_CONF.jpMinimumPns,
    jpBatasPppk:
      rawConf?.jpBatasPppk === null || rawConf?.jpBatasPppk === undefined || String(rawConf.jpBatasPppk) === ''
        ? null
        : num(rawConf.jpBatasPppk),
    ambangTinggi: num(rawConf?.ambangTinggi) || DEFAULT_CONF.ambangTinggi,
    ambangSedang: num(rawConf?.ambangSedang) || DEFAULT_CONF.ambangSedang,
    porsiTinggi: num(rawConf?.porsiTinggi) || DEFAULT_CONF.porsiTinggi,
    porsiSedang: num(rawConf?.porsiSedang) || DEFAULT_CONF.porsiSedang,
    ambangF7Sesuai: num(rawConf?.ambangF7Sesuai) || DEFAULT_CONF.ambangF7Sesuai,
    ambangF7Tidak: num(rawConf?.ambangF7Tidak) || DEFAULT_CONF.ambangF7Tidak,
    batasAnggaranF7: num(rawConf?.batasAnggaranF7) || DEFAULT_CONF.batasAnggaranF7,
    ambangF8Baik: num(rawConf?.ambangF8Baik) || DEFAULT_CONF.ambangF8Baik,
    ambangF9Tinggi: num(rawConf?.ambangF9Tinggi) || DEFAULT_CONF.ambangF9Tinggi,
    ambangF9Sedang: num(rawConf?.ambangF9Sedang) || DEFAULT_CONF.ambangF9Sedang,
    allowedRegisterDomains:
      typeof rawConf?.allowedRegisterDomains === 'string'
        ? rawConf.allowedRegisterDomains
        : DEFAULT_CONF.allowedRegisterDomains || '',
    notifEmailPenerima:
      typeof rawConf?.notifEmailPenerima === 'string'
        ? rawConf.notifEmailPenerima
        : DEFAULT_CONF.notifEmailPenerima || '',
  };
}

// 2.1 Skor gabungan dan kategori
export function skorGabungan(p: Pick<ProfilItem, 'skorK' | 'skorKinerja'>): number {
  const vals = [num(p.skorK), num(p.skorKinerja)].filter((v) => v > 0);
  if (!vals.length) return 0;
  const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
  return Math.round(mean * 10) / 10;
}

export function kategoriSkor(skor: number, conf: ConfItem = DEFAULT_CONF): '' | PrioritasLevel {
  if (!skor) return '';
  if (skor >= conf.ambangTinggi) return 'Tinggi';
  if (skor >= conf.ambangSedang) return 'Sedang';
  return 'Rendah';
}

export function metodeSaran(aspek: string): string {
  if (aspek === 'Pengetahuan') return 'Formal + Sosial';
  if (aspek === 'Keterampilan' || aspek === 'Perilaku') return 'Pengalaman + Sosial';
  return '';
}

export function jpKurangPegawai(pegawai: PegawaiItem, conf: ConfItem = DEFAULT_CONF): number | null {
  if (pegawai.status === 'PNS') {
    return Math.max(0, conf.jpMinimumPns - num(pegawai.jpLalu));
  }
  if (conf.jpBatasPppk !== null && Number.isFinite(conf.jpBatasPppk)) {
    return Math.max(0, conf.jpBatasPppk - num(pegawai.jpLalu));
  }
  return null;
}

// 2.2 Tabel F3 (gabungan per kebutuhan)
export function computeF3(
  profil: ProfilItem[],
  opd: OpdItem[],
  kebprio: KebPrioItem[],
  conf: ConfItem = DEFAULT_CONF
): { rows: F3Row[]; rataSemua: number; totalOpd: number } {
  const groups = new Map<
    string,
    {
      kebutuhan: string;
      jenis: JenisKompetensi;
      aspek: AspekPengembangan;
      opds: Set<string>;
      n: number;
      sum: number;
      sc: number;
    }
  >();

  for (const p of profil) {
    const k = (p.kebutuhan || '').trim();
    if (!k) continue;
    let grp = groups.get(k);
    if (!grp) {
      grp = {
        kebutuhan: k,
        jenis: p.jenis || 'Teknis',
        aspek: p.aspek || 'Pengetahuan',
        opds: new Set<string>(),
        n: 0,
        sum: 0,
        sc: 0,
      };
      groups.set(k, grp);
    }
    if (p.opd) grp.opds.add(p.opd);
    grp.n += 1;
    const s = skorGabungan(p);
    if (s > 0) {
      grp.sum += s;
      grp.sc += 1;
    }
  }

  const kebMap = new Map<string, KebPrioItem>();
  for (const kp of kebprio) {
    kebMap.set(kp.id || slugKeb(kp.kebutuhan), kp);
  }

  const baseRows = Array.from(groups.values()).map((g) => ({
    ...g,
    jOpd: g.opds.size,
    avg: g.sc ? Math.round((g.sum / g.sc) * 10) / 10 : 0,
  }));

  const avgs = baseRows.filter((r) => r.avg > 0).map((r) => r.avg);
  const rataSemua = avgs.length ? avgs.reduce((a, b) => a + b, 0) / avgs.length : 0;
  const totalOpd = Math.max(1, opd.length);

  const rows: F3Row[] = baseRows.map((r) => {
    const kat = kategoriSkor(r.avg, conf);
    const porsi = r.jOpd / totalOpd;
    const saran: PrioritasLevel =
      kat === 'Tinggi' || (porsi >= conf.porsiTinggi && r.avg >= rataSemua)
        ? 'Tinggi'
        : kat === 'Sedang' || porsi >= conf.porsiSedang
        ? 'Sedang'
        : 'Rendah';

    const fp = kebMap.get(slugKeb(r.kebutuhan));
    return {
      kebutuhan: r.kebutuhan,
      jenis: r.jenis,
      aspek: r.aspek,
      jOpd: r.jOpd,
      n: r.n,
      avg: r.avg,
      kat,
      saran,
      final: fp?.final || '',
      level: fp?.level || '',
      metode: metodeSaran(r.aspek),
      porsi,
    };
  });

  const ord: Record<PrioritasLevel, number> = { Tinggi: 0, Sedang: 1, Rendah: 2 };
  rows.sort(
    (a, b) =>
      ord[a.final || a.saran] - ord[b.final || b.saran] ||
      b.avg - a.avg ||
      a.kebutuhan.localeCompare(b.kebutuhan)
  );

  return { rows, rataSemua, totalOpd };
}

// 2.4 Program & anggaran
export function progTotalPeserta(p: ProgramItem): number {
  return num(p.p1) + num(p.p2) + num(p.p3) + num(p.p4) + num(p.p5);
}

export function progTotalAnggaran(p: ProgramItem): number {
  return progTotalPeserta(p) * num(p.biaya);
}

// 2.6 Evaluasi F7, F8, F9
export interface F7Result {
  rasioPeserta: number;
  rasioJp: number;
  rasioAnggaran: number;
  status: 'Sesuai' | 'Sebagian' | 'Tidak sesuai';
}

export function computeF7(p: ProgramItem, conf: ConfItem = DEFAULT_CONF): F7Result | null {
  if (p.realPeserta === '' || p.realPeserta === null || p.realPeserta === undefined) {
    return null;
  }
  const p1 = num(p.p1);
  const realPeserta = num(p.realPeserta);
  const jpRencana = num(p.jpRencana);
  const jpReal = num(p.jpReal);
  const angRencana = num(p.angRencana) || num(p.biaya) * p1;
  const angReal = num(p.angReal);

  const rasioPeserta = p1 > 0 ? realPeserta / p1 : 0;
  const rasioJp = jpRencana > 0 ? jpReal / jpRencana : 0;
  const rasioAnggaran = angRencana > 0 ? angReal / angRencana : 0;

  let status: 'Sesuai' | 'Sebagian' | 'Tidak sesuai' = 'Sebagian';
  if (
    rasioPeserta >= conf.ambangF7Sesuai &&
    rasioJp >= conf.ambangF7Sesuai &&
    rasioAnggaran <= conf.batasAnggaranF7 &&
    p.waktuOk === 'Ya' &&
    p.metodeOk === 'Ya'
  ) {
    status = 'Sesuai';
  } else if (rasioPeserta < conf.ambangF7Tidak || rasioJp < conf.ambangF7Tidak) {
    status = 'Tidak sesuai';
  }

  return { rasioPeserta, rasioJp, rasioAnggaran, status };
}

export function computeF8Avg(r: F8Item): number {
  const vals = [r.a1, r.a2, r.a3, r.a4, r.a5, r.a6].map(num).filter((v) => v > 0);
  if (!vals.length) return 0;
  return vals.reduce((a, b) => a + b, 0) / vals.length;
}

export function computeF9Avg(r: F9Item): number {
  const vals = [r.l1, r.l2, r.l3, r.l4].map(num).filter((v) => v > 0);
  if (!vals.length) return 0;
  return vals.reduce((a, b) => a + b, 0) / vals.length;
}

// 2.7 Jadwal kerja mundur
export function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function parseIsoDate(v: string | undefined): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec((v || '').trim());
  if (!m) return null;
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

export function formatTanggalId(d: Date | null | undefined): string {
  if (!d) return '–';
  return d.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function parseLiburSet(liburStr: string | undefined): Set<string> {
  return new Set(
    String(liburStr || '')
      .split(/[\s,;]+/)
      .map((s) => s.trim())
      .filter((s) => /^\d{4}-\d{2}-\d{2}$/.test(s))
  );
}

export function isWorkDay(d: Date, liburSet: Set<string>): boolean {
  const day = d.getDay();
  return day !== 0 && day !== 6 && !liburSet.has(toIsoDate(d));
}

export function stepWorkDaysBack(d: Date, steps: number, liburSet: Set<string>): Date {
  const cursor = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  let remaining = steps;
  while (remaining > 0) {
    cursor.setDate(cursor.getDate() - 1);
    if (isWorkDay(cursor, liburSet)) {
      remaining -= 1;
    }
  }
  return cursor;
}

export function computeJadwalMundur(
  tugas: TugasItem[],
  conf: ConfItem = DEFAULT_CONF,
  todayRef: Date = new Date()
): {
  rows: JadwalRow[];
  firstStart: Date | null;
  diffDaysFromToday: number | null;
  overdueCount: number;
} {
  const today = new Date(todayRef.getFullYear(), todayRef.getMonth(), todayRef.getDate());
  const liburSet = parseLiburSet(conf.libur);
  const target = parseIsoDate(conf.targetSK || '2027-05-14');
  const sorted = tugas
    .slice()
    .sort((a, b) => num(a.urut) - num(b.urut))
    .map<JadwalRow>((t) => ({ ...t, mul: null, sel: null, terlambat: false }));

  if (!target || !sorted.length) {
    return { rows: sorted, firstStart: null, diffDaysFromToday: null, overdueCount: 0 };
  }

  let endDate = isWorkDay(target, liburSet) ? new Date(target) : stepWorkDaysBack(target, 1, liburSet);
  for (let i = sorted.length - 1; i >= 0; i--) {
    const durasi = Math.max(1, num(sorted[i].durasi));
    const mul = stepWorkDaysBack(endDate, durasi - 1, liburSet);
    sorted[i].sel = new Date(endDate);
    sorted[i].mul = mul;
    sorted[i].terlambat = sorted[i].status !== 'Selesai' && sorted[i].sel! < today;
    endDate = stepWorkDaysBack(mul, 1, liburSet);
  }

  const firstStart = sorted[0]?.mul ?? null;
  const diffDaysFromToday = firstStart ? Math.round((firstStart.getTime() - today.getTime()) / 86_400_000) : null;
  const overdueCount = sorted.filter((r) => r.terlambat).length;

  return { rows: sorted, firstStart, diffDaysFromToday, overdueCount };
}

// 2.8 Status tujuh langkah (otomatis)
export interface StepStatusItem {
  langkah: string;
  kegiatan: string;
  ringkasan: string;
  status: 'Selesai' | 'Berjalan' | 'Belum';
}

export function computeTujuhLangkah(params: {
  tim: TimItem[];
  opd: OpdItem[];
  pegawai: PegawaiItem[];
  profil: ProfilItem[];
  program: ProgramItem[];
  dok: DokItem[];
  idp: IdpItem[];
  f8: F8Item[];
  f9: F9Item[];
  conf: ConfItem;
  pegawaiTotal?: number;
  profilTotal?: number;
  idpTotal?: number;
  idpDisetujui?: number;
}): { steps: StepStatusItem[]; skSequenceWarning: boolean } {
  const {
    tim,
    opd,
    pegawai,
    profil,
    program,
    dok,
    idp,
    f8,
    f9,
    conf,
    pegawaiTotal: optPegawaiTotal,
    profilTotal: optProfilTotal,
    idpTotal: optIdpTotal,
    idpDisetujui: optIdpDisetujui,
  } = params;
  const pegawaiCount = optPegawaiTotal ?? pegawai.length;
  const profilCount = optProfilTotal ?? profil.length;
  const idpCount = optIdpTotal ?? idp.length;
  const idpOk = optIdpDisetujui ?? idp.filter((i) => i.keputusan === 'Disetujui').length;

  const opdLengkap = opd.filter((o) => o.c1 && o.c2 && o.c3 && o.c4).length;
  const ditetapkan = program.filter((p) => p.statusTetap === 'Ditetapkan').length;
  const f7Done = program.map((p) => computeF7(p, conf)).filter(Boolean).length;

  const skCorpu = dok.find((d) => /struktur/i.test(d.nama || ''));
  const skHcdp = dok.find((d) => /penetapan hcdp/i.test(d.nama || ''));
  const skHcdpTerbit = skHcdp?.status === 'Terbit';
  const skSequenceWarning = Boolean(
    skHcdp &&
      ['Diajukan', 'Diparaf', 'Terbit'].includes(skHcdp.status) &&
      skCorpu?.status !== 'Terbit'
  );

  const steps: StepStatusItem[] = [
    {
      langkah: '1–2',
      kegiatan: 'Dasar hukum dan susunan tim',
      ringkasan: `${tim.length} anggota tim`,
      status: tim.length > 0 ? 'Selesai' : 'Belum',
    },
    {
      langkah: '3',
      kegiatan: 'Data dasar dan kesenjangan',
      ringkasan: `${opdLengkap}/${opd.length} OPD lengkap · ${fmtN(pegawaiCount)} pegawai · ${fmtN(profilCount)} profil`,
      status:
        opd.length > 0 && opdLengkap === opd.length && profilCount > 0
          ? 'Selesai'
          : pegawaiCount + profilCount > 0
          ? 'Berjalan'
          : 'Belum',
    },
    {
      langkah: '4',
      kegiatan: 'Desain pembelajaran dan anggaran',
      ringkasan: `${program.length} program`,
      status:
        program.length > 0 && program.every((p) => p.statusCLO === 'Disetujui')
          ? 'Selesai'
          : program.length > 0
          ? 'Berjalan'
          : 'Belum',
    },
    {
      langkah: '5',
      kegiatan: 'Penetapan HCDP',
      ringkasan: `${ditetapkan} program ditetapkan · SK HCDP: ${skHcdp ? skHcdp.status : 'belum dicatat'}`,
      status: skHcdpTerbit ? 'Selesai' : ditetapkan > 0 ? 'Berjalan' : 'Belum',
    },
    {
      langkah: '6',
      kegiatan: 'IDP pegawai',
      ringkasan: `${fmtN(idpCount)} rencana · ${fmtN(idpOk)} disetujui`,
      status: idpCount > 0 && idpOk === idpCount ? 'Selesai' : idpCount > 0 ? 'Berjalan' : 'Belum',
    },
    {
      langkah: '7',
      kegiatan: 'Evaluasi',
      ringkasan: `${f7Done} program dinilai F7 · F8 ${f8.length} · F9 ${f9.length}`,
      status:
        program.length > 0 && f7Done === program.length
          ? 'Selesai'
          : f7Done + f8.length + f9.length > 0
          ? 'Berjalan'
          : 'Belum',
    },
  ];

  return { steps, skSequenceWarning };
}

export function computeDashboardAggregate(params: {
  opd: OpdItem[];
  pegawai: PegawaiItem[];
  profil: ProfilItem[];
  kebprio: KebPrioItem[];
  program: ProgramItem[];
  idp: IdpItem[];
  f8: F8Item[];
  f9: F9Item[];
  tugas: TugasItem[];
  klar: KlarItem[];
  conf: ConfItem;
}): DashboardAggregate {
  const { opd, pegawai, profil, kebprio, program, idp, f8, f9, tugas, klar, conf } = params;
  const opdLengkap = opd.filter((o) => o.c1 && o.c2 && o.c3 && o.c4).length;
  const f3Res = computeF3(profil, opd, kebprio, conf);
  const tinggi = f3Res.rows.filter((r) => (r.final || r.saran) === 'Tinggi').length;

  const ditetapkan = program.filter((p) => p.statusTetap === 'Ditetapkan');
  const totalPesertaDitetapkan = ditetapkan.reduce((acc, p) => acc + progTotalPeserta(p), 0);
  const totalAnggaranDitetapkan = ditetapkan.reduce((acc, p) => acc + progTotalAnggaran(p), 0);

  const idpOk = idp.filter((i) => i.keputusan === 'Disetujui');
  const idpJpRencana = idpOk.reduce((acc, i) => acc + num(i.jp), 0);
  const idpJpRealisasi = idpOk.reduce((acc, i) => acc + num(i.realJp), 0);

  const f7List = program.map((p) => computeF7(p, conf)).filter((x): x is F7Result => x !== null);
  const f7Sesuai = f7List.filter((e) => e.status === 'Sesuai').length;

  const f8Vals = f8.map(computeF8Avg).filter((v) => v > 0);
  const f9Vals = f9.map(computeF9Avg).filter((v) => v > 0);

  const jadwalRes = computeJadwalMundur(tugas, conf);

  const jenisGapAvg = JENIS_KOMPETENSI.map((jenis) => {
    const scores = profil
      .filter((p) => p.jenis === jenis)
      .map(skorGabungan)
      .filter((v) => v > 0);
    const avg = scores.length ? Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10) / 10 : 0;
    return { jenis, avg };
  });

  const anggaranPerTahun = [0, 1, 2, 3, 4].map((idx) => ({
    tahun: conf.tahunAwal + idx,
    anggaran: ditetapkan.reduce((acc, p) => {
      const key = `p${idx + 1}` as 'p1' | 'p2' | 'p3' | 'p4' | 'p5';
      return acc + num(p[key]) * num(p.biaya);
    }, 0),
  }));

  const hasDemoData =
    opd.some((o) => o.demo) ||
    pegawai.some((p) => p.demo) ||
    profil.some((p) => p.demo) ||
    program.some((p) => p.demo) ||
    idp.some((i) => i.demo);

  return {
    opdTotal: opd.length,
    opdLengkap,
    pegawaiTotal: pegawai.length,
    pegawaiPns: pegawai.filter((p) => p.status === 'PNS').length,
    pegawaiPppk: pegawai.filter((p) => p.status === 'PPPK').length,
    kebutuhanTotal: f3Res.rows.length,
    kebutuhanTinggi: tinggi,
    programDitetapkan: ditetapkan.length,
    totalPesertaDitetapkan,
    totalAnggaranDitetapkan,
    idpTotal: idp.length,
    idpDisetujui: idpOk.length,
    idpJpRencana,
    idpJpRealisasi,
    f7Total: f7List.length,
    f7Sesuai,
    f8Rata: f8Vals.length ? f8Vals.reduce((a, b) => a + b, 0) / f8Vals.length : null,
    f9Rata: f9Vals.length ? f9Vals.reduce((a, b) => a + b, 0) / f9Vals.length : null,
    tahapanTerlambat: jadwalRes.overdueCount,
    tahapanTotal: tugas.length,
    klarifikasiTerbuka: klar.filter((k) => k.status !== 'Selesai').length,
    hasDemoData,
    jenisGapAvg,
    anggaranPerTahun,
    topKebutuhan: f3Res.rows.slice(0, 6).map((r) => ({
      kebutuhan: r.kebutuhan,
      jenis: r.jenis,
      jOpd: r.jOpd,
      n: r.n,
      avg: r.avg,
      saran: r.saran,
      final: r.final,
    })),
  };
}

export function buildNotifications(params: {
  role: string;
  tugas: TugasItem[];
  klar: KlarItem[];
  dok: DokItem[];
  conf: ConfItem;
}): AppNotification[] {
  const { role, tugas, klar, dok, conf } = params;
  const list: AppNotification[] = [];
  const jadwal = computeJadwalMundur(tugas, conf);

  if (jadwal.overdueCount > 0) {
    list.push({
      id: 'notif-overdue',
      level: 'bad',
      title: `${jadwal.overdueCount} tahapan jadwal kerja mundur terlambat`,
      detail: 'Terdapat tahapan penyusunan HCDP yang melewati target tanggal selesai dan belum berstatus Selesai.',
      targetView: 'alur',
    });
  }

  if (role !== 'asn' && role !== 'belum') {
    const openKlar = klar.filter((k) => k.status !== 'Selesai');
    if (openKlar.length > 0) {
      list.push({
        id: 'notif-klar',
        level: 'warn',
        title: `${openKlar.length} klarifikasi OPD (3.5) masih Terbuka`,
        detail: `Perlu tindak lanjut dari OPD terkait (${openKlar.map((k) => k.opd).slice(0, 3).join(', ')}).`,
        targetView: 'kesenjangan',
      });
    }

    const skCorpu = dok.find((d) => /struktur/i.test(d.nama || ''));
    const skHcdp = dok.find((d) => /penetapan hcdp/i.test(d.nama || ''));
    if (
      skHcdp &&
      ['Diajukan', 'Diparaf', 'Terbit'].includes(skHcdp.status) &&
      skCorpu?.status !== 'Terbit'
    ) {
      list.push({
        id: 'notif-sk-seq',
        level: 'bad',
        title: 'Urutan SK Penetapan HCDP mendahului SK Struktur ASN Corpu',
        detail: 'SK Penetapan HCDP sudah diajukan/terbit sebelum SK Struktur ASN Corpu berstatus Terbit.',
        targetView: 'forum',
      });
    }
  }

  return list;
}

export const TUGAS_STANDAR: Array<Omit<TugasItem, 'id'>> = [
  { urut: 1, nama: 'Konfirmasi periode RPJMD/HCDP; terbitkan SK struktur ASN Corpu', pic: 'Ketua Tim, Kabid, Bagian Hukum', durasi: 15, keluaran: 'SK struktur Corpu', status: 'Belum mulai' },
  { urut: 2, nama: 'Surat permintaan data dan distribusi instrumen ke OPD', pic: 'Ketua Tim, Sekda/Kepala BKPSDM', durasi: 3, keluaran: 'Surat terkirim', status: 'Belum mulai' },
  { urut: 3, nama: 'OPD mengisi instrumen data dasar (F1–F2, data pegawai)', pic: 'OPD', durasi: 15, keluaran: 'Instrumen terisi', status: 'Belum mulai' },
  { urut: 4, nama: 'Verifikasi dan rekap data (3.3)', pic: 'Tim', durasi: 8, keluaran: 'Rekap kompetensi', status: 'Belum mulai' },
  { urut: 5, nama: 'Analisis kesenjangan (3.4)', pic: 'Tim', durasi: 10, keluaran: 'F3 gabungan', status: 'Belum mulai' },
  { urut: 6, nama: 'Klarifikasi OPD (3.5)', pic: 'Tim, OPD', durasi: 7, keluaran: 'Berita acara klarifikasi', status: 'Belum mulai' },
  { urut: 7, nama: 'Laporan data dasar ke Dewan Pengarah (3.6)', pic: 'Ketua Tim, CLO', durasi: 5, keluaran: 'Laporan dan keputusan arah', status: 'Belum mulai' },
  { urut: 8, nama: 'Desain pembelajaran dan anggaran (F4–F5)', pic: 'Tim, Kelompok Keahlian', durasi: 15, keluaran: 'Desain dan usulan anggaran', status: 'Belum mulai' },
  { urut: 9, nama: 'Forum operasional – verifikasi CLO', pic: 'CLO, Tim', durasi: 3, keluaran: 'Hasil verifikasi', status: 'Belum mulai' },
  { urut: 10, nama: 'Penyusunan dokumen HCDP', pic: 'Tim', durasi: 15, keluaran: 'Draf HCDP', status: 'Belum mulai' },
  { urut: 11, nama: 'Forum strategis – persetujuan PPK', pic: 'Bupati/Dewan Pengarah', durasi: 3, keluaran: 'Persetujuan HCDP', status: 'Belum mulai' },
  { urut: 12, nama: 'Proses penetapan SK Bupati (Bagian Hukum, paraf, tanda tangan)', pic: 'Bagian Hukum, Sekda', durasi: 10, keluaran: 'SK Penetapan HCDP', status: 'Belum mulai' },
];

export const DOK_STANDAR: Array<Omit<DokItem, 'id'>> = [
  { nama: 'Surat permintaan data ke OPD', jenis: 'Surat', status: 'Belum' },
  { nama: 'SK Struktur ASN Corpu', jenis: 'SK', status: 'Belum' },
  { nama: 'Laporan data dasar kepada Dewan Pengarah (3.6)', jenis: 'Laporan', status: 'Belum' },
  { nama: 'Berita acara klarifikasi OPD (3.5)', jenis: 'Berita acara', status: 'Belum' },
  { nama: 'Berita acara Forum Operasional', jenis: 'Berita acara', status: 'Belum' },
  { nama: 'Berita acara Forum Strategis', jenis: 'Berita acara', status: 'Belum' },
  { nama: 'Dokumen HCDP Instansi (final)', jenis: 'Dokumen', status: 'Belum' },
  { nama: 'SK Penetapan HCDP', jenis: 'SK', status: 'Belum' },
];

export const DASAR_HUKUM_LIST: string[] = [
  'UU Nomor 20 Tahun 2023 tentang ASN, Pasal 49 (hak dan kewajiban pengembangan kompetensi).',
  'PP Nomor 11 Tahun 2017 jo. PP Nomor 17 Tahun 2020, Pasal 203 (PNS paling sedikit 20 JP per tahun).',
  'Peraturan LAN Nomor 6 Tahun 2023 tentang Pengembangan Kompetensi ASN melalui ASN Corporate University (strategi 10:20:70 Pasal 18, pendanaan Pasal 26, penyesuaian Pasal 27).',
  'Keputusan Kepala LAN Nomor 306/2024, 604/2025 (Pedoman Penyusunan HCDP), dan 605/2025 (Pedoman IDP).',
  'Batas JP tahunan bagi PPPK: ikuti ketentuan yang berlaku (belum dikonfirmasi secara eksplisit, dapat diatur melalui Pengaturan).',
];
