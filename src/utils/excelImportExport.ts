import * as XLSX from 'xlsx';
import type { AkunItem, OpdItem, PegawaiItem, UserRole } from '../types/simKompetensi.js';

const HEADER_ALIASES: Record<string, string[]> = {
  nama: ['nama', 'nama pegawai', 'nama lengkap'],
  nip: ['nip', 'nip / nippppk', 'nip/nippppk', 'nippppk', 'nip pns', 'nip/nipppk', 'nip / nipppk', 'nipppk'],
  opd: ['opd', 'unit kerja', 'perangkat daerah', 'skpd'],
  status: ['status', 'status asn', 'status kepegawaian'],
  jabatan: ['jabatan'],
  pendidikan: ['pendidikan', 'pendidikan terakhir'],
  jp: ['jp tahun ini', 'jp', 'jp yang sudah diikuti tahun ini', 'jp yang sudah diikuti'],
};

export function normHeader(v: unknown): string {
  return String(v ?? '')
    .toLowerCase()
    .replace(/[*]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export interface ParsedImportRow {
  existingId: string | null;
  data: {
    nama: string;
    nip: string;
    opd: string;
    status: 'PNS' | 'PPPK';
    jabatan?: string;
    pendidikan?: string;
    jpLalu?: number;
  };
}

export interface ImportPreviewResult {
  rows: ParsedImportRow[];
  errs: string[];
  warns: string[];
  newOpds: string[];
  nBaru: number;
  nUpd: number;
}

export function triggerBlobDownload(filename: string, blob: Blob): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function exportCsvFile(filename: string, headers: string[], rows: Array<Array<unknown>>): void {
  const quote = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csvBody = '\uFEFF' + [headers, ...rows].map((r) => r.map(quote).join(',')).join('\r\n');
  triggerBlobDownload(filename, new Blob([csvBody], { type: 'text/csv;charset=utf-8' }));
}

export function exportXlsxFile(
  filename: string,
  sheetName: string,
  headers: string[],
  rows: Array<Array<unknown>>
): void {
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
  ws['!cols'] = headers.map((h) => ({ wch: Math.max(16, Math.min(40, h.length + 6)) }));
  XLSX.utils.book_append_sheet(wb, ws, sheetName.slice(0, 31));
  const out = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  triggerBlobDownload(
    filename,
    new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
  );
}

export function downloadPegawaiTemplateXlsx(opdList: string[]): void {
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet([
    ['Nama', 'NIP', 'OPD', 'Status', 'Jabatan', 'Pendidikan', 'JP tahun ini'],
    ['Contoh Nama Pegawai', '199001012015011001', opdList[0] || 'OPD-01 (contoh)', 'PNS', 'Analis SDMA', 'S1', 12],
    ['Contoh Pegawai PPPK', '199505052021212002', opdList[0] || 'OPD-01 (contoh)', 'PPPK', 'Pengelola Data', 'D3', ''],
  ]);

  // Format kolom NIP dan sel data sebagai teks (@) hingga baris 3001
  for (let r = 1; r <= 3000; r++) {
    for (let c = 0; c < 7; c++) {
      const addr = XLSX.utils.encode_cell({ r, c });
      if (!ws[addr]) {
        ws[addr] = { t: 's', v: '', z: '@' };
      } else if (c === 1) {
        ws[addr].t = 's';
        ws[addr].z = '@';
      }
    }
  }
  ws['!ref'] = 'A1:G3001';
  ws['!cols'] = [
    { wch: 30 },
    { wch: 24 },
    { wch: 34 },
    { wch: 12 },
    { wch: 30 },
    { wch: 18 },
    { wch: 14 },
  ];
  XLSX.utils.book_append_sheet(wb, ws, 'Data Pegawai');

  const wsOpd = XLSX.utils.aoa_to_sheet([
    ['Daftar OPD (salin persis ke kolom OPD)'],
    ...opdList.map((nama) => [nama]),
  ]);
  wsOpd['!cols'] = [{ wch: 48 }];
  XLSX.utils.book_append_sheet(wb, wsOpd, 'Daftar OPD');

  const wsGuide = XLSX.utils.aoa_to_sheet([
    ['Petunjuk Pengisian Template Impor Pegawai SIBAKO Dairi'],
    ['1. Isi data pada lembar "Data Pegawai", satu pegawai per baris mulai baris 2. Hapus dua baris contoh sebelum mengimpor data nyata.'],
    ['2. Nama dan NIP wajib diisi. NIP 18 digit harus berformat teks (kolom sudah diformat @). Jangan memakai rumus atau angka ilmiah.'],
    ['3. Kolom OPD harus sama persis dengan daftar pada lembar "Daftar OPD".'],
    ['4. Status: PNS atau PPPK (CPNS otomatis dianggap PNS; P3K/NIPPPK otomatis dianggap PPPK; kosong dianggap PNS).'],
    ['5. JP tahun ini: jumlah jam pelajaran yang sudah diikuti tahun berjalan (boleh kosong, koma desimal diterima).'],
    ['6. NIP yang sudah ada di sistem akan diperbarui; kolom yang dikosongkan tidak menimpa data lama.'],
    ['7. Maksimum 3.000 baris per sekali impor.'],
  ]);
  wsGuide['!cols'] = [{ wch: 110 }];
  XLSX.utils.book_append_sheet(wb, wsGuide, 'Petunjuk');

  const buf = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  triggerBlobDownload(
    'template-impor-pegawai.xlsx',
    new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
  );
}

export async function parsePegawaiImportBuffer(params: {
  buffer: ArrayBuffer;
  existingPegawai: PegawaiItem[];
  existingOpds: OpdItem[];
  role: UserRole;
  ownOpd: string;
}): Promise<ImportPreviewResult> {
  const { buffer, existingPegawai, existingOpds, role, ownOpd } = params;
  const wb = XLSX.read(buffer, { type: 'array' });
  const sheetName =
    wb.SheetNames.find((n) => normHeader(n) === 'data pegawai') || wb.SheetNames[0];
  if (!sheetName) {
    throw new Error('Berkas tidak memiliki lembar kerja yang dapat dibaca.');
  }

  const aoa = XLSX.utils.sheet_to_json<Array<unknown>>(wb.Sheets[sheetName], {
    header: 1,
    raw: false,
    defval: '',
  });

  let headerIdx = -1;
  let colMap: Record<string, number> = {};

  for (let i = 0; i < Math.min(aoa.length, 10); i++) {
    const candidate: Record<string, number> = {};
    const row = aoa[i] || [];
    row.forEach((cell, colIdx) => {
      const normalized = normHeader(cell);
      for (const [key, aliases] of Object.entries(HEADER_ALIASES)) {
        if (candidate[key] === undefined && aliases.includes(normalized)) {
          candidate[key] = colIdx;
        }
      }
    });
    if (candidate.nama !== undefined && candidate.nip !== undefined) {
      headerIdx = i;
      colMap = candidate;
      break;
    }
  }

  if (headerIdx < 0) {
    throw new Error('Judul kolom Nama dan NIP tidak ditemukan pada 10 baris pertama. Gunakan template.');
  }

  const opdNormMap = new Map<string, string>();
  for (const o of existingOpds) {
    opdNormMap.set(normHeader(o.nama), o.nama);
  }

  const pegawaiByNip = new Map<string, PegawaiItem>();
  for (const p of existingPegawai) {
    pegawaiByNip.set(String(p.nip).trim(), p);
  }

  const seenNipLine = new Map<string, number>();
  const rows: ParsedImportRow[] = [];
  const errs: string[] = [];
  const warns: string[] = [];
  const newOpdsSet = new Set<string>();
  let nBaru = 0;
  let nUpd = 0;
  let totalProcessed = 0;

  const getCell = (row: Array<unknown>, key: string): string => {
    const idx = colMap[key];
    if (idx === undefined) return '';
    return String(row[idx] ?? '').trim();
  };

  for (let i = headerIdx + 1; i < aoa.length; i++) {
    const row = aoa[i] || [];
    if (!row.some((c) => String(c ?? '').trim() !== '')) {
      continue; // lewati baris kosong
    }

    totalProcessed += 1;
    if (totalProcessed > 3000) {
      errs.push('Maksimum 3.000 baris per impor; baris selebihnya diabaikan.');
      break;
    }

    const lineNum = i + 1;
    const nama = getCell(row, 'nama');
    const nip = getCell(row, 'nip').replace(/[\s']/g, '');

    if (!nama) {
      errs.push(`Baris ${lineNum}: Nama kosong.`);
      continue;
    }
    if (!nip) {
      errs.push(`Baris ${lineNum}: NIP kosong.`);
      continue;
    }
    if (/e\+/i.test(nip) || /^\d+[.,]\d+$/.test(nip)) {
      errs.push(`Baris ${lineNum}: NIP terbaca sebagai angka (${nip}). Format kolom NIP sebagai teks.`);
      continue;
    }
    if (seenNipLine.has(nip)) {
      errs.push(`Baris ${lineNum}: NIP ${nip} ganda dengan baris ${seenNipLine.get(nip)}.`);
      continue;
    }
    seenNipLine.set(nip, lineNum);

    if (!/^\d{18}$/.test(nip)) {
      warns.push(`Baris ${lineNum}: NIP (${nip}) bukan 18 digit angka.`);
    }

    let opd = getCell(row, 'opd');
    if (role === 'opd') {
      if (!opd) {
        opd = ownOpd;
      } else if (normHeader(opd) !== normHeader(ownOpd)) {
        errs.push(`Baris ${lineNum}: OPD "${opd}" bukan OPD Anda (${ownOpd}).`);
        continue;
      } else {
        opd = ownOpd;
      }
    } else {
      if (!opd) {
        errs.push(`Baris ${lineNum}: Kolom OPD kosong.`);
        continue;
      }
      const matchedOpd = opdNormMap.get(normHeader(opd));
      if (matchedOpd) {
        opd = matchedOpd;
      } else {
        newOpdsSet.add(opd);
      }
    }

    let stRaw = getCell(row, 'status').toUpperCase().replace(/\s+/g, '');
    if (!stRaw || stRaw === 'CPNS') stRaw = 'PNS';
    else if (/^(PPPK|P3K|PPPK\/P3K|NIPPPK)$/.test(stRaw)) stRaw = 'PPPK';

    if (stRaw !== 'PNS' && stRaw !== 'PPPK') {
      errs.push(`Baris ${lineNum}: Status "${getCell(row, 'status')}" tidak dikenal (gunakan PNS atau PPPK).`);
      continue;
    }

    const jpStr = getCell(row, 'jp').replace(',', '.');
    let jpVal: number | undefined;
    if (jpStr !== '') {
      const parsedJp = parseFloat(jpStr);
      if (Number.isNaN(parsedJp) || parsedJp < 0) {
        errs.push(`Baris ${lineNum}: JP tahun ini tidak valid ("${jpStr}").`);
        continue;
      }
      jpVal = parsedJp;
    }

    const existing = pegawaiByNip.get(nip);
    if (existing && role === 'opd' && existing.opd !== ownOpd) {
      errs.push(`Baris ${lineNum}: NIP ${nip} sudah terdaftar di OPD lain.`);
      continue;
    }

    const jabatan = getCell(row, 'jabatan');
    const pendidikan = getCell(row, 'pendidikan');
    const data: ParsedImportRow['data'] = {
      nama,
      nip,
      opd,
      status: stRaw as 'PNS' | 'PPPK',
      ...(jabatan ? { jabatan } : {}),
      ...(pendidikan ? { pendidikan } : {}),
      ...(jpVal !== undefined ? { jpLalu: jpVal } : {}),
    };

    if (existing) {
      nUpd += 1;
      rows.push({ existingId: existing.id, data });
    } else {
      nBaru += 1;
      rows.push({ existingId: null, data });
    }
  }

  return {
    rows,
    errs,
    warns,
    newOpds: Array.from(newOpdsSet),
    nBaru,
    nUpd,
  };
}

// --- IMPOR AKUN PEGAWAI ASN (.XLSX BERDASARKAN NIP) ---

export interface ParsedAkunAsnRow {
  nip: string;
  email: string;
  nama: string;
  opd: string;
}

export interface AkunAsnPreviewResult {
  rows: ParsedAkunAsnRow[];
  errs: string[];
  warns: string[];
}

export function downloadAkunAsnTemplateXlsx(pegawaiList: PegawaiItem[]): void {
  const wb = XLSX.utils.book_new();
  const samplePeg = pegawaiList[0];
  const ws = XLSX.utils.aoa_to_sheet([
    ['NIP', 'Email', 'Nama (Opsional)'],
    [
      samplePeg?.nip || '199001012015011001',
      'pegawai.contoh@dairikab.go.id',
      samplePeg?.nama || 'Contoh Pegawai ASN',
    ],
  ]);

  for (let r = 1; r <= 3000; r++) {
    for (let c = 0; c < 3; c++) {
      const addr = XLSX.utils.encode_cell({ r, c });
      if (!ws[addr]) {
        ws[addr] = { t: 's', v: '', z: c === 0 ? '@' : 'General' };
      } else if (c === 0) {
        ws[addr].t = 's';
        ws[addr].z = '@';
      }
    }
  }
  ws['!ref'] = 'A1:C3001';
  ws['!cols'] = [{ wch: 24 }, { wch: 36 }, { wch: 30 }];
  XLSX.utils.book_append_sheet(wb, ws, 'Akun ASN');

  const wsRef = XLSX.utils.aoa_to_sheet([
    ['NIP', 'Nama Pegawai', 'OPD'],
    ...pegawaiList.slice(0, 3000).map((p) => [p.nip, p.nama, p.opd]),
  ]);
  for (let r = 1; r <= pegawaiList.length; r++) {
    const addr = XLSX.utils.encode_cell({ r, c: 0 });
    if (wsRef[addr]) {
      wsRef[addr].t = 's';
      wsRef[addr].z = '@';
    }
  }
  wsRef['!cols'] = [{ wch: 24 }, { wch: 32 }, { wch: 36 }];
  XLSX.utils.book_append_sheet(wb, wsRef, 'Referensi Pegawai');

  const buf = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  triggerBlobDownload(
    'template-impor-akun-asn.xlsx',
    new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
  );
}

export function parseAkunAsnImportBuffer(params: {
  buffer: ArrayBuffer;
  existingPegawai: PegawaiItem[];
  existingAkun: AkunItem[];
}): AkunAsnPreviewResult {
  const { buffer, existingPegawai, existingAkun } = params;
  const wb = XLSX.read(buffer, { type: 'array' });
  const sheetName =
    wb.SheetNames.find((n) => normHeader(n) === 'akun asn') || wb.SheetNames[0];
  if (!sheetName) {
    throw new Error('Berkas tidak memiliki lembar kerja yang dapat dibaca.');
  }
  const aoa = XLSX.utils.sheet_to_json<Array<unknown>>(wb.Sheets[sheetName], {
    header: 1,
    raw: false,
    defval: '',
  });

  let headerIdx = -1;
  let nipCol = -1;
  let emailCol = -1;
  let namaCol = -1;

  for (let i = 0; i < Math.min(aoa.length, 10); i++) {
    const row = aoa[i] || [];
    row.forEach((cell, idx) => {
      const h = normHeader(cell);
      if (nipCol < 0 && HEADER_ALIASES.nip.includes(h)) nipCol = idx;
      if (emailCol < 0 && (h === 'email' || h === 'alamat email' || h === 'pos-el')) emailCol = idx;
      if (namaCol < 0 && (h === 'nama' || h === 'nama (opsional)' || h === 'nama pegawai')) namaCol = idx;
    });
    if (nipCol >= 0 && emailCol >= 0) {
      headerIdx = i;
      break;
    }
    nipCol = -1;
    emailCol = -1;
    namaCol = -1;
  }

  if (headerIdx < 0) {
    throw new Error('Judul kolom NIP dan Email tidak ditemukan pada 10 baris pertama. Gunakan template.');
  }

  const pegawaiByNip = new Map<string, PegawaiItem>();
  for (const p of existingPegawai) {
    if (p.nip) pegawaiByNip.set(String(p.nip).trim(), p);
  }
  const existingEmailSet = new Set(existingAkun.map((a) => a.email.toLowerCase()));
  const existingAsnNipSet = new Set(
    existingAkun.filter((a) => a.role === 'asn' && a.nip).map((a) => String(a.nip).trim())
  );

  const seenFileNip = new Set<string>();
  const seenFileEmail = new Set<string>();
  const rows: ParsedAkunAsnRow[] = [];
  const errs: string[] = [];
  const warns: string[] = [];

  for (let i = headerIdx + 1; i < aoa.length; i++) {
    const row = aoa[i] || [];
    if (!row.some((c) => String(c ?? '').trim() !== '')) continue;
    const lineNum = i + 1;
    const nip = String(row[nipCol] ?? '').trim().replace(/[\s']/g, '');
    const email = String(row[emailCol] ?? '').trim().toLowerCase();
    const rawNama = namaCol >= 0 ? String(row[namaCol] ?? '').trim() : '';

    if (!nip || !email) {
      errs.push(`Baris ${lineNum}: NIP atau Email kosong.`);
      continue;
    }
    if (/e\+/i.test(nip) || /^\d+[.,]\d+$/.test(nip)) {
      errs.push(`Baris ${lineNum}: NIP terbaca sebagai angka ilmiah (${nip}). Format kolom NIP sebagai teks.`);
      continue;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errs.push(`Baris ${lineNum}: Format email "${email}" tidak valid.`);
      continue;
    }
    if (seenFileNip.has(nip)) {
      errs.push(`Baris ${lineNum}: NIP ${nip} ganda di dalam berkas.`);
      continue;
    }
    if (seenFileEmail.has(email)) {
      errs.push(`Baris ${lineNum}: Email ${email} ganda di dalam berkas.`);
      continue;
    }

    const peg = pegawaiByNip.get(nip);
    if (!peg) {
      errs.push(`Baris ${lineNum}: NIP ${nip} tidak terdaftar pada data Pegawai.`);
      continue;
    }
    if (existingEmailSet.has(email)) {
      errs.push(`Baris ${lineNum}: Email ${email} sudah digunakan akun lain.`);
      continue;
    }
    if (existingAsnNipSet.has(nip)) {
      warns.push(`Baris ${lineNum}: Pegawai ${peg.nama} (${nip}) sudah memiliki akun ASN dan akan dilewati.`);
      continue;
    }

    seenFileNip.add(nip);
    seenFileEmail.add(email);
    rows.push({
      nip: peg.nip,
      email,
      nama: peg.nama || rawNama || peg.nip,
      opd: peg.opd,
    });
  }

  return { rows, errs, warns };
}

export function exportAkunKredensialXlsx(
  createdAccounts: Array<{
    nip: string;
    nama: string;
    opd: string;
    email: string;
    tempPassword: string;
  }>
): void {
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet([
    ['NIP', 'Nama Pegawai', 'OPD', 'Email Masuk', 'Kata Sandi Sementara'],
    ...createdAccounts.map((a) => [a.nip, a.nama, a.opd, a.email, a.tempPassword]),
  ]);
  for (let r = 1; r <= createdAccounts.length; r++) {
    const addr = XLSX.utils.encode_cell({ r, c: 0 });
    if (ws[addr]) {
      ws[addr].t = 's';
      ws[addr].z = '@';
    }
  }
  ws['!cols'] = [{ wch: 22 }, { wch: 30 }, { wch: 32 }, { wch: 32 }, { wch: 22 }];
  XLSX.utils.book_append_sheet(wb, ws, 'Kredensial ASN');
  const buf = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  const dateStr = new Date().toISOString().slice(0, 10);
  triggerBlobDownload(
    `kredensial-akun-asn-${dateStr}.xlsx`,
    new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
  );
}

// --- CADANGAN & PEMULIHAN DATA LENGKAP (.XLSX & .JSON) ---

export const BACKUP_COLLECTION_LABELS: Array<{ key: string; label: string }> = [
  { key: 'opd', label: 'OPD' },
  { key: 'pegawai', label: 'Pegawai' },
  { key: 'profil', label: 'Profil Kesenjangan' },
  { key: 'kebprio', label: 'Prioritas Kebutuhan' },
  { key: 'program', label: 'Program HCDP' },
  { key: 'idp', label: 'IDP Pegawai' },
  { key: 'f8', label: 'Evaluasi F8' },
  { key: 'f9', label: 'Dampak F9' },
  { key: 'tim', label: 'Tim Kerja' },
  { key: 'tugas', label: 'Jadwal Kerja' },
  { key: 'forum', label: 'Forum Pengambilan Keputusan' },
  { key: 'dok', label: 'Pelacak Dokumen & SK' },
  { key: 'klar', label: 'Log Klarifikasi OPD' },
  { key: 'attachments', label: 'Metadata Lampiran' },
];

export function exportFullBackupXlsx(collections: Record<string, unknown[]>, fileName: string): void {
  const wb = XLSX.utils.book_new();
  const summaryRows: Array<[string, string, number]> = [];

  for (const { key, label } of BACKUP_COLLECTION_LABELS) {
    const rows = Array.isArray(collections[key]) ? collections[key] : [];
    summaryRows.push([key, label, rows.length]);
    const cleanRows = rows.map((r) => {
      const obj = (r && typeof r === 'object' ? { ...(r as Record<string, unknown>) } : {}) as Record<string, unknown>;
      if (Array.isArray(obj.attachments)) {
        delete obj.attachments;
      }
      return obj;
    });
    const ws =
      cleanRows.length > 0
        ? XLSX.utils.json_to_sheet(cleanRows)
        : XLSX.utils.aoa_to_sheet([['id']]);
    XLSX.utils.book_append_sheet(wb, ws, key.slice(0, 31));
  }

  const wsSum = XLSX.utils.aoa_to_sheet([
    ['Kode Tabel', 'Nama Koleksi', 'Jumlah Baris'],
    ...summaryRows,
  ]);
  wsSum['!cols'] = [{ wch: 18 }, { wch: 30 }, { wch: 16 }];
  XLSX.utils.book_append_sheet(wb, wsSum, 'Ringkasan');

  const buf = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  triggerBlobDownload(
    fileName,
    new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
  );
}

export async function parseBackupImportFile(file: File): Promise<{
  collections: Record<string, unknown[]>;
  counts: Record<string, number>;
  totalRows: number;
}> {
  const lowerName = file.name.toLowerCase();
  const collections: Record<string, unknown[]> = {};

  if (lowerName.endsWith('.json')) {
    const text = await file.text();
    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch {
      throw new Error('Berkas JSON cadangan tidak dapat dibaca (format JSON tidak valid).');
    }
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('Struktur berkas JSON cadangan tidak valid.');
    }
    const obj = parsed as Record<string, unknown>;
    const src =
      obj.collections && typeof obj.collections === 'object' && !Array.isArray(obj.collections)
        ? (obj.collections as Record<string, unknown>)
        : obj;

    for (const { key } of BACKUP_COLLECTION_LABELS) {
      collections[key] = Array.isArray(src[key]) ? (src[key] as unknown[]) : [];
    }
  } else if (lowerName.endsWith('.xlsx')) {
    const buffer = await file.arrayBuffer();
    const wb = XLSX.read(buffer, { type: 'array' });
    for (const { key } of BACKUP_COLLECTION_LABELS) {
      const sheetName = wb.SheetNames.find((n) => n.toLowerCase() === key.toLowerCase());
      if (!sheetName) {
        collections[key] = [];
        continue;
      }
      const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets[sheetName], {
        defval: '',
      });
      // Abaikan sheet kosong yang hanya berisi header 'id'
      collections[key] = rows.filter((r) => r && typeof r.id === 'string' && r.id.trim() !== '');
    }
  } else {
    throw new Error('Pilih berkas cadangan berformat .json atau .xlsx.');
  }

  const counts: Record<string, number> = {};
  let totalRows = 0;
  for (const { key } of BACKUP_COLLECTION_LABELS) {
    const len = Array.isArray(collections[key]) ? collections[key].length : 0;
    counts[key] = len;
    totalRows += len;
  }
  const hasAnyOperational = BACKUP_COLLECTION_LABELS.some(
    ({ key }) => key !== 'attachments' && (counts[key] || 0) > 0
  );
  if (!hasAnyOperational && totalRows === 0) {
    throw new Error('Berkas cadangan kosong atau tidak berisi tabel data operasional SIBAKO.');
  }

  return { collections, counts, totalRows };
}
