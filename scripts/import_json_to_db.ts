import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { createDbRepository, systemAuthCtx, type PegawaiImportInputRow } from '../server/db/index.js';
import type { DatabaseState } from '../server/seed.js';
import type { CollectionName, PegawaiItem } from '../src/types/simKompetensi.js';

const DEFAULT_JSON_PATH = path.resolve(process.cwd(), 'data', 'sim_kompetensi_db.json');
const DEFAULT_SQL_OUT = path.resolve(process.cwd(), 'db', 'seed', '0003_import_json_legacy.sql');

function getArgValue(args: string[], flag: string): string | undefined {
  const idx = args.indexOf(flag);
  if (idx === -1) return undefined;
  const val = args[idx + 1];
  if (!val || val.startsWith('--')) return undefined;
  return val;
}

function sqlLit(v: unknown): string {
  if (v === null || v === undefined || v === '') return 'NULL';
  if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';
  if (typeof v === 'number') return Number.isFinite(v) ? String(v) : 'NULL';
  const s = String(v).replace(/'/g, "''");
  return `'${s}'`;
}

function sqlText(v: unknown, fallback = ''): string {
  const s = v === null || v === undefined ? fallback : String(v);
  return `'${s.replace(/'/g, "''")}'`;
}

function sqlNumOrZero(v: unknown): string {
  const n = Number(v);
  return Number.isFinite(n) ? String(n) : '0';
}

function sqlNumOrNull(v: unknown): string {
  if (v === '' || v === null || v === undefined) return 'NULL';
  const n = Number(v);
  return Number.isFinite(n) ? String(n) : 'NULL';
}

function sqlBool(v: unknown): string {
  return v ? 'TRUE' : 'FALSE';
}

function generateSqlFile(state: DatabaseState, outPath: string, skipDemo: boolean): void {
  const lines: string[] = [
    '-- ============================================================================',
    '-- SIBAKO DAIRI — Impor Satu Kali Data Legacy JSON ke PostgreSQL 14+',
    `-- Dihasilkan otomatis pada : ${new Date().toISOString()}`,
    `-- Mode skipDemo          : ${skipDemo ? 'Ya (hanya data non-demo)' : 'Tidak (semua data)'}`,
    '-- Catatan                : Standar PostgreSQL 14+ (idempoten).',
    '-- ============================================================================',
    '',
    'BEGIN;',
    '',
  ];

  const filterDemo = <T extends { demo?: boolean }>(arr: T[] | undefined): T[] => {
    if (!Array.isArray(arr)) return [];
    return skipDemo ? arr.filter((r) => !r.demo) : arr;
  };

  // 1. OPD
  for (const r of filterDemo(state.opd)) {
    lines.push(
      `INSERT INTO opd (id, nama, kontak, c1, c2, c3, c4, catatan, demo) VALUES (` +
        `${sqlText(r.id)}, ${sqlText(r.nama)}, ${sqlText(r.kontak)}, ${sqlBool(r.c1)}, ${sqlBool(r.c2)}, ${sqlBool(r.c3)}, ${sqlBool(r.c4)}, ${sqlText(r.catatan)}, ${sqlBool(r.demo)}) ` +
        `ON CONFLICT (id) DO UPDATE SET nama = EXCLUDED.nama, kontak = EXCLUDED.kontak, c1 = EXCLUDED.c1, c2 = EXCLUDED.c2, c3 = EXCLUDED.c3, c4 = EXCLUDED.c4, catatan = EXCLUDED.catatan, demo = EXCLUDED.demo;`
    );
  }

  // 2. Pegawai (deduplikasi per NIP)
  const seenNip = new Set<string>();
  for (const r of filterDemo(state.pegawai)) {
    const nip = String(r.nip || '').trim();
    if (!nip || seenNip.has(nip)) continue;
    seenNip.add(nip);
    lines.push(
      `INSERT INTO pegawai (id, nama, nip, opd, status, jabatan, pendidikan, jp_lalu, demo) VALUES (` +
        `${sqlText(r.id)}, ${sqlText(r.nama)}, ${sqlText(nip)}, ${sqlText(r.opd)}, ${sqlText(r.status || 'PNS')}, ${sqlText(r.jabatan)}, ${sqlText(r.pendidikan)}, ${sqlNumOrNull(r.jpLalu)}, ${sqlBool(r.demo)}) ` +
        `ON CONFLICT (nip) DO UPDATE SET nama = EXCLUDED.nama, opd = EXCLUDED.opd, status = EXCLUDED.status, jabatan = EXCLUDED.jabatan, pendidikan = EXCLUDED.pendidikan, jp_lalu = EXCLUDED.jp_lalu, demo = EXCLUDED.demo;`
    );
  }

  // 3. Profil
  for (const r of filterDemo(state.profil)) {
    lines.push(
      `INSERT INTO profil (id, pegawai_id, nama, nip, opd, kebutuhan, jenis, aspek, skor_k, skor_kinerja, level, catatan, demo) VALUES (` +
        `${sqlText(r.id)}, ${sqlText(r.pegawaiId)}, ${sqlText(r.nama)}, ${sqlText(r.nip)}, ${sqlText(r.opd)}, ${sqlText(r.kebutuhan)}, ${sqlText(r.jenis)}, ${sqlText(r.aspek)}, ${sqlNumOrZero(r.skorK || 1)}, ${sqlNumOrZero(r.skorKinerja || 1)}, ${sqlText(r.level)}, ${sqlText(r.catatan)}, ${sqlBool(r.demo)}) ` +
        `ON CONFLICT (id) DO UPDATE SET pegawai_id = EXCLUDED.pegawai_id, nama = EXCLUDED.nama, nip = EXCLUDED.nip, opd = EXCLUDED.opd, kebutuhan = EXCLUDED.kebutuhan, jenis = EXCLUDED.jenis, aspek = EXCLUDED.aspek, skor_k = EXCLUDED.skor_k, skor_kinerja = EXCLUDED.skor_kinerja, level = EXCLUDED.level, catatan = EXCLUDED.catatan, demo = EXCLUDED.demo;`
    );
  }

  // 4. Kebprio
  for (const r of filterDemo(state.kebprio)) {
    lines.push(
      `INSERT INTO kebprio (id, kebutuhan, final, level, demo) VALUES (` +
        `${sqlText(r.id)}, ${sqlText(r.kebutuhan)}, ${sqlText(r.final)}, ${sqlText(r.level)}, ${sqlBool(r.demo)}) ` +
        `ON CONFLICT (id) DO UPDATE SET kebutuhan = EXCLUDED.kebutuhan, final = EXCLUDED.final, level = EXCLUDED.level, demo = EXCLUDED.demo;`
    );
  }

  // 5. Program
  for (const r of filterDemo(state.program)) {
    lines.push(
      `INSERT INTO program (id, kebutuhan, jenis, level, tujuan, sasaran, metode, jalur, penyelenggara, p1, p2, p3, p4, p5, biaya, status_clo, status_tetap, catatan, real_peserta, jp_rencana, jp_real, ang_rencana, ang_real, waktu_ok, metode_ok, kendala, rek, demo) VALUES (` +
        `${sqlText(r.id)}, ${sqlText(r.kebutuhan)}, ${sqlText(r.jenis)}, ${sqlText(r.level)}, ${sqlText(r.tujuan)}, ${sqlText(r.sasaran)}, ${sqlText(r.metode)}, ${sqlText(r.jalur)}, ${sqlText(r.penyelenggara)}, ` +
        `${sqlNumOrZero(r.p1)}, ${sqlNumOrZero(r.p2)}, ${sqlNumOrZero(r.p3)}, ${sqlNumOrZero(r.p4)}, ${sqlNumOrZero(r.p5)}, ${sqlNumOrZero(r.biaya)}, ${sqlText(r.statusCLO)}, ${sqlText(r.statusTetap)}, ${sqlText(r.catatan)}, ` +
        `${sqlNumOrNull(r.realPeserta)}, ${sqlNumOrNull(r.jpRencana)}, ${sqlNumOrNull(r.jpReal)}, ${sqlNumOrNull(r.angRencana)}, ${sqlNumOrNull(r.angReal)}, ${sqlText(r.waktuOk)}, ${sqlText(r.metodeOk)}, ${sqlText(r.kendala)}, ${sqlText(r.rek)}, ${sqlBool(r.demo)}) ` +
        `ON CONFLICT (id) DO UPDATE SET kebutuhan = EXCLUDED.kebutuhan, jenis = EXCLUDED.jenis, level = EXCLUDED.level, tujuan = EXCLUDED.tujuan, sasaran = EXCLUDED.sasaran, metode = EXCLUDED.metode, jalur = EXCLUDED.jalur, penyelenggara = EXCLUDED.penyelenggara, p1 = EXCLUDED.p1, p2 = EXCLUDED.p2, p3 = EXCLUDED.p3, p4 = EXCLUDED.p4, p5 = EXCLUDED.p5, biaya = EXCLUDED.biaya, status_clo = EXCLUDED.status_clo, status_tetap = EXCLUDED.status_tetap, catatan = EXCLUDED.catatan, real_peserta = EXCLUDED.real_peserta, jp_rencana = EXCLUDED.jp_rencana, jp_real = EXCLUDED.jp_real, ang_rencana = EXCLUDED.ang_rencana, ang_real = EXCLUDED.ang_real, waktu_ok = EXCLUDED.waktu_ok, metode_ok = EXCLUDED.metode_ok, kendala = EXCLUDED.kendala, rek = EXCLUDED.rek, demo = EXCLUDED.demo;`
    );
  }

  // 6. IDP
  for (const r of filterDemo(state.idp)) {
    lines.push(
      `INSERT INTO idp (id, pegawai_id, nama, nip, opd, kompetensi, bentuk, jp, triwulan, level, formal, sosial, pengalaman, kelompok, skp, keputusan, catatan_v, real_jp, status_real, dampak, tautan_bukti, keterangan_bukti, demo) VALUES (` +
        `${sqlText(r.id)}, ${sqlText(r.pegawaiId)}, ${sqlText(r.nama)}, ${sqlText(r.nip)}, ${sqlText(r.opd)}, ${sqlText(r.kompetensi)}, ${sqlText(r.bentuk)}, ${sqlNumOrZero(r.jp)}, ${sqlText(r.triwulan)}, ${sqlText(r.level)}, ${sqlText(r.formal)}, ${sqlText(r.sosial)}, ${sqlText(r.pengalaman)}, ${sqlText(r.kelompok)}, ${sqlText(r.skp)}, ${sqlText(r.keputusan)}, ${sqlText(r.catatanV)}, ${sqlNumOrNull(r.realJp)}, ${sqlText(r.statusReal)}, ${sqlText(r.dampak)}, ${sqlText(r.tautanBukti)}, ${sqlText(r.keteranganBukti)}, ${sqlBool(r.demo)}) ` +
        `ON CONFLICT (id) DO UPDATE SET pegawai_id = EXCLUDED.pegawai_id, nama = EXCLUDED.nama, nip = EXCLUDED.nip, opd = EXCLUDED.opd, kompetensi = EXCLUDED.kompetensi, bentuk = EXCLUDED.bentuk, jp = EXCLUDED.jp, triwulan = EXCLUDED.triwulan, level = EXCLUDED.level, formal = EXCLUDED.formal, sosial = EXCLUDED.sosial, pengalaman = EXCLUDED.pengalaman, kelompok = EXCLUDED.kelompok, skp = EXCLUDED.skp, keputusan = EXCLUDED.keputusan, catatan_v = EXCLUDED.catatan_v, real_jp = EXCLUDED.real_jp, status_real = EXCLUDED.status_real, dampak = EXCLUDED.dampak, tautan_bukti = EXCLUDED.tautan_bukti, keterangan_bukti = EXCLUDED.keterangan_bukti, demo = EXCLUDED.demo;`
    );
  }

  // 7. F8
  for (const r of filterDemo(state.f8)) {
    lines.push(
      `INSERT INTO f8 (id, program, tanggal, penilai, a1, a2, a3, a4, a5, a6, saran, demo) VALUES (` +
        `${sqlText(r.id)}, ${sqlText(r.program)}, ${sqlText(r.tanggal)}, ${sqlText(r.penilai)}, ${sqlNumOrZero(r.a1 || 1)}, ${sqlNumOrZero(r.a2 || 1)}, ${sqlNumOrZero(r.a3 || 1)}, ${sqlNumOrZero(r.a4 || 1)}, ${sqlNumOrZero(r.a5 || 1)}, ${sqlNumOrZero(r.a6 || 1)}, ${sqlText(r.saran)}, ${sqlBool(r.demo)}) ` +
        `ON CONFLICT (id) DO UPDATE SET program = EXCLUDED.program, tanggal = EXCLUDED.tanggal, penilai = EXCLUDED.penilai, a1 = EXCLUDED.a1, a2 = EXCLUDED.a2, a3 = EXCLUDED.a3, a4 = EXCLUDED.a4, a5 = EXCLUDED.a5, a6 = EXCLUDED.a6, saran = EXCLUDED.saran, demo = EXCLUDED.demo;`
    );
  }

  // 8. F9
  for (const r of filterDemo(state.f9)) {
    lines.push(
      `INSERT INTO f9 (id, pegawai_id, nama, nip, opd, program, model, l1, l2, l3, l4, bukti, persepsi, tindak, demo) VALUES (` +
        `${sqlText(r.id)}, ${sqlText(r.pegawaiId)}, ${sqlText(r.nama)}, ${sqlText(r.nip)}, ${sqlText(r.opd)}, ${sqlText(r.program)}, ${sqlText(r.model)}, ${sqlNumOrZero(r.l1 || 1)}, ${sqlNumOrZero(r.l2 || 1)}, ${sqlNumOrZero(r.l3 || 1)}, ${sqlNumOrZero(r.l4 || 1)}, ${sqlText(r.bukti)}, ${sqlText(r.persepsi)}, ${sqlText(r.tindak)}, ${sqlBool(r.demo)}) ` +
        `ON CONFLICT (id) DO UPDATE SET pegawai_id = EXCLUDED.pegawai_id, nama = EXCLUDED.nama, nip = EXCLUDED.nip, opd = EXCLUDED.opd, program = EXCLUDED.program, model = EXCLUDED.model, l1 = EXCLUDED.l1, l2 = EXCLUDED.l2, l3 = EXCLUDED.l3, l4 = EXCLUDED.l4, bukti = EXCLUDED.bukti, persepsi = EXCLUDED.persepsi, tindak = EXCLUDED.tindak, demo = EXCLUDED.demo;`
    );
  }

  // 9. Tim
  for (const r of filterDemo(state.tim)) {
    lines.push(
      `INSERT INTO tim (id, nama, jabatan, peran, tugas, kontak, demo) VALUES (` +
        `${sqlText(r.id)}, ${sqlText(r.nama)}, ${sqlText(r.jabatan)}, ${sqlText(r.peran)}, ${sqlText(r.tugas)}, ${sqlText(r.kontak)}, ${sqlBool(r.demo)}) ` +
        `ON CONFLICT (id) DO UPDATE SET nama = EXCLUDED.nama, jabatan = EXCLUDED.jabatan, peran = EXCLUDED.peran, tugas = EXCLUDED.tugas, kontak = EXCLUDED.kontak, demo = EXCLUDED.demo;`
    );
  }

  // 10. Tugas
  for (const r of filterDemo(state.tugas)) {
    lines.push(
      `INSERT INTO tugas (id, urut, nama, pic, durasi, status, keluaran, catatan, demo) VALUES (` +
        `${sqlText(r.id)}, ${sqlNumOrZero(r.urut || 1)}, ${sqlText(r.nama)}, ${sqlText(r.pic)}, ${sqlNumOrZero(r.durasi || 1)}, ${sqlText(r.status)}, ${sqlText(r.keluaran)}, ${sqlText(r.catatan)}, ${sqlBool(r.demo)}) ` +
        `ON CONFLICT (id) DO UPDATE SET urut = EXCLUDED.urut, nama = EXCLUDED.nama, pic = EXCLUDED.pic, durasi = EXCLUDED.durasi, status = EXCLUDED.status, keluaran = EXCLUDED.keluaran, catatan = EXCLUDED.catatan, demo = EXCLUDED.demo;`
    );
  }

  // 11. Forum
  for (const r of filterDemo(state.forum)) {
    lines.push(
      `INSERT INTO forum (id, jenis, tanggal, waktu, tempat, agenda, undangan, hadir, keputusan, status, demo) VALUES (` +
        `${sqlText(r.id)}, ${sqlText(r.jenis)}, ${sqlText(r.tanggal)}, ${sqlText(r.waktu)}, ${sqlText(r.tempat)}, ${sqlText(r.agenda)}, ${sqlText(r.undangan)}, ${sqlText(r.hadir)}, ${sqlText(r.keputusan)}, ${sqlText(r.status)}, ${sqlBool(r.demo)}) ` +
        `ON CONFLICT (id) DO UPDATE SET jenis = EXCLUDED.jenis, tanggal = EXCLUDED.tanggal, waktu = EXCLUDED.waktu, tempat = EXCLUDED.tempat, agenda = EXCLUDED.agenda, undangan = EXCLUDED.undangan, hadir = EXCLUDED.hadir, keputusan = EXCLUDED.keputusan, status = EXCLUDED.status, demo = EXCLUDED.demo;`
    );
  }

  // 12. Dok
  for (const r of filterDemo(state.dok)) {
    lines.push(
      `INSERT INTO dok (id, nama, jenis, status, nomor, tanggal, catatan, tautan_bukti, keterangan_bukti, demo) VALUES (` +
        `${sqlText(r.id)}, ${sqlText(r.nama)}, ${sqlText(r.jenis)}, ${sqlText(r.status)}, ${sqlText(r.nomor)}, ${sqlText(r.tanggal)}, ${sqlText(r.catatan)}, ${sqlText(r.tautanBukti)}, ${sqlText(r.keteranganBukti)}, ${sqlBool(r.demo)}) ` +
        `ON CONFLICT (id) DO UPDATE SET nama = EXCLUDED.nama, jenis = EXCLUDED.jenis, status = EXCLUDED.status, nomor = EXCLUDED.nomor, tanggal = EXCLUDED.tanggal, catatan = EXCLUDED.catatan, tautan_bukti = EXCLUDED.tautan_bukti, keterangan_bukti = EXCLUDED.keterangan_bukti, demo = EXCLUDED.demo;`
    );
  }

  // 13. Klar
  for (const r of filterDemo(state.klar)) {
    lines.push(
      `INSERT INTO klar (id, opd, tanggal, kebutuhan, temuan, tindak, status, demo) VALUES (` +
        `${sqlText(r.id)}, ${sqlText(r.opd)}, ${sqlText(r.tanggal)}, ${sqlText(r.kebutuhan)}, ${sqlText(r.temuan)}, ${sqlText(r.tindak)}, ${sqlText(r.status)}, ${sqlBool(r.demo)}) ` +
        `ON CONFLICT (id) DO UPDATE SET opd = EXCLUDED.opd, tanggal = EXCLUDED.tanggal, kebutuhan = EXCLUDED.kebutuhan, temuan = EXCLUDED.temuan, tindak = EXCLUDED.tindak, status = EXCLUDED.status, demo = EXCLUDED.demo;`
    );
  }

  // 14. Conf
  for (const c of state.conf || []) {
    lines.push(
      `INSERT INTO conf (id, tahun_awal, batas, kontak, target_sk, libur, jp_minimum_pns, jp_batas_pppk, ambang_tinggi, ambang_sedang, porsi_tinggi, porsi_sedang, ambang_f7_sesuai, ambang_f7_tidak, batas_anggaran_f7, ambang_f8_baik, ambang_f9_tinggi, ambang_f9_sedang, alur_surat, allowed_register_domains) VALUES (` +
        `${sqlText(c.id || 'main')}, ${sqlNumOrZero(c.tahunAwal || 2027)}, ${sqlText(c.batas)}, ${sqlText(c.kontak)}, ${sqlText(c.targetSK)}, ${sqlText(c.libur)}, ${sqlNumOrZero(c.jpMinimumPns ?? 20)}, ${sqlNumOrNull(c.jpBatasPppk)}, ${sqlNumOrZero(c.ambangTinggi ?? 2.5)}, ${sqlNumOrZero(c.ambangSedang ?? 1.5)}, ${sqlNumOrZero(c.porsiTinggi ?? 0.333333)}, ${sqlNumOrZero(c.porsiSedang ?? 0.166667)}, ${sqlNumOrZero(c.ambangF7Sesuai ?? 0.8)}, ${sqlNumOrZero(c.ambangF7Tidak ?? 0.5)}, ${sqlNumOrZero(c.batasAnggaranF7 ?? 1.05)}, ${sqlNumOrZero(c.ambangF8Baik ?? 3.0)}, ${sqlNumOrZero(c.ambangF9Tinggi ?? 3.5)}, ${sqlNumOrZero(c.ambangF9Sedang ?? 2.5)}, ${sqlText(c.alurSurat || 'Kepala BKPSDM')}, ${sqlText(c.allowedRegisterDomains || '')}) ` +
        `ON CONFLICT (id) DO UPDATE SET tahun_awal = EXCLUDED.tahun_awal, batas = EXCLUDED.batas, kontak = EXCLUDED.kontak, target_sk = EXCLUDED.target_sk, libur = EXCLUDED.libur, jp_minimum_pns = EXCLUDED.jp_minimum_pns, jp_batas_pppk = EXCLUDED.jp_batas_pppk, ambang_tinggi = EXCLUDED.ambang_tinggi, ambang_sedang = EXCLUDED.ambang_sedang, porsi_tinggi = EXCLUDED.porsi_tinggi, porsi_sedang = EXCLUDED.porsi_sedang, ambang_f7_sesuai = EXCLUDED.ambang_f7_sesuai, ambang_f7_tidak = EXCLUDED.ambang_f7_tidak, batas_anggaran_f7 = EXCLUDED.batas_anggaran_f7, ambang_f8_baik = EXCLUDED.ambang_f8_baik, ambang_f9_tinggi = EXCLUDED.ambang_f9_tinggi, ambang_f9_sedang = EXCLUDED.ambang_f9_sedang, alur_surat = EXCLUDED.alur_surat, allowed_register_domains = EXCLUDED.allowed_register_domains;`
    );
  }

  // 15. Akun & Credentials (hanya bila belum ada email yang sama)
  const credMap = new Map((state.credentials || []).map((cr) => [cr.uid, cr]));
  for (const a of state.akun || []) {
    const email = String(a.email || '').trim().toLowerCase();
    if (!email) continue;
    lines.push(
      `INSERT INTO akun (id, email, display_name, role, opd, nip) VALUES (` +
        `${sqlText(a.id)}, ${sqlText(email)}, ${sqlText(a.displayName)}, ${sqlText(a.role || 'belum')}, ${sqlText(a.opd)}, ${sqlText(a.nip)}) ` +
        `ON CONFLICT (email) DO NOTHING;`
    );
    const cred = credMap.get(a.id);
    if (cred) {
      lines.push(
        `INSERT INTO auth_credentials (uid, email, password_hash, salt) VALUES (` +
          `${sqlText(cred.uid)}, ${sqlText(email)}, ${sqlText(cred.passwordHash)}, ${sqlText(cred.salt)}) ` +
          `ON CONFLICT (email) DO NOTHING;`
      );
    }
  }

  // 16. Attachments
  for (const att of state.attachments || []) {
    lines.push(
      `INSERT INTO attachments (id, target_type, target_id, file_name, mime_type, size_bytes, storage_key, tautan_bukti, keterangan, uploaded_at, uploaded_by) VALUES (` +
        `${sqlText(att.id)}, ${sqlText(att.targetType)}, ${sqlText(att.targetId)}, ${sqlText(att.fileName)}, ${sqlText(att.mimeType)}, ${sqlNumOrZero(att.size)}, ${sqlText(att.storageKey)}, ${sqlText(att.tautanBukti)}, ${sqlText(att.keterangan)}, ${sqlLit(att.uploadedAt || new Date().toISOString())}, ${sqlText(att.uploadedBy)}) ` +
        `ON CONFLICT (id) DO NOTHING;`
    );
  }

  lines.push('', 'COMMIT;', '');

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, lines.join('\n'), 'utf-8');
  console.log(`[sukses] Berkas SQL impor legacy dibuat di: ${outPath}`);
}

async function applyToDatabase(state: DatabaseState, skipDemo: boolean): Promise<void> {
  const repo = createDbRepository();
  if (repo.driver === 'memory') {
    throw new Error(
      'Gagal menerapkan impor: DB_DRIVER masih mengarah ke "memory". Setel DB_DRIVER="supabase" atau DB_DRIVER="postgres" pada .env terlebih dahulu.'
    );
  }
  await repo.initialize();
  const ctx = systemAuthCtx();

  const filterDemo = <T extends { demo?: boolean }>(arr: T[] | undefined): T[] => {
    if (!Array.isArray(arr)) return [];
    return skipDemo ? arr.filter((r) => !r.demo) : arr;
  };

  if (state.conf?.[0]) {
    await repo.upsertConf(ctx, state.conf[0]);
  }

  const orderedCols: CollectionName[] = [
    'opd',
    'kebprio',
    'program',
    'tim',
    'tugas',
    'forum',
    'dok',
    'klar',
    'f8',
  ];
  for (const col of orderedCols) {
    const list = filterDemo((state[col] as Array<{ demo?: boolean }>) || []);
    for (const item of list) {
      await repo.upsertItem(ctx, col, item as unknown as Record<string, unknown>);
    }
    console.log(`[impor] ${col}: ${list.length} baris diproses.`);
  }

  // Deduplikasi pegawai berdasarkan NIP
  const pegRows: PegawaiImportInputRow[] = [];
  const seenNip = new Set<string>();
  for (const p of filterDemo(state.pegawai) as PegawaiItem[]) {
    const nip = String(p.nip || '').trim();
    if (!nip || seenNip.has(nip)) continue;
    seenNip.add(nip);
    pegRows.push({
      id: p.id,
      nama: p.nama,
      nip,
      opd: p.opd,
      status: p.status === 'PPPK' ? 'PPPK' : 'PNS',
      jabatan: p.jabatan || '',
      pendidikan: p.pendidikan || '',
      jpLalu: p.jpLalu ?? '',
    });
  }
  const pegRes = await repo.importPegawaiBatch(ctx, pegRows);
  console.log(
    `[impor] pegawai: ${pegRes.inserted} baru, ${pegRes.updated} diperbarui, ${pegRes.skipped} dilewati.`
  );

  // Entitas yang mereferensikan pegawai
  const refCols: CollectionName[] = ['profil', 'idp', 'f9'];
  for (const col of refCols) {
    const list = filterDemo((state[col] as Array<{ demo?: boolean }>) || []);
    for (const item of list) {
      await repo.upsertItem(ctx, col, item as unknown as Record<string, unknown>);
    }
    console.log(`[impor] ${col}: ${list.length} baris diproses.`);
  }

  // Akun (hanya sisipkan bila belum terdaftar)
  const credMap = new Map((state.credentials || []).map((c) => [c.uid, c]));
  let akunInserted = 0;
  for (const a of state.akun || []) {
    const email = String(a.email || '').trim().toLowerCase();
    if (!email) continue;
    const existing = await repo.findCredentialByEmail(email);
    if (existing) continue;
    const cred = credMap.get(a.id);
    if (!cred) continue;
    await repo.createAkunWithCredential(a, cred);
    akunInserted++;
  }
  console.log(`[impor] akun baru disisipkan: ${akunInserted}`);

  // Attachments
  let attCount = 0;
  for (const att of state.attachments || []) {
    const exists = await repo.findAttachmentById(ctx, att.id);
    if (!exists) {
      await repo.insertAttachment(ctx, att);
      attCount++;
    }
  }
  console.log(`[impor] attachments baru disisipkan: ${attCount}`);
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const inputPath = path.resolve(process.cwd(), getArgValue(args, '--input') || DEFAULT_JSON_PATH);
  const writeSqlIdx = args.indexOf('--write-sql');
  const writeSql = writeSqlIdx !== -1;
  const apply = args.includes('--apply');
  const skipDemo = args.includes('--skip-demo');

  if (!writeSql && !apply) {
    console.log(
      'Penggunaan:\n' +
        '  npx tsx scripts/import_json_to_db.ts --write-sql [output.sql] [--input data/sim_kompetensi_db.json] [--skip-demo]\n' +
        '  npx tsx scripts/import_json_to_db.ts --apply [--input data/sim_kompetensi_db.json] [--skip-demo]'
    );
    return;
  }

  if (!fs.existsSync(inputPath)) {
    console.log(`[info] Berkas JSON sumber tidak ditemukan di ${inputPath}. Tidak ada data legacy untuk dimigrasikan.`);
    return;
  }

  const raw = fs.readFileSync(inputPath, 'utf-8');
  const state = JSON.parse(raw) as DatabaseState;

  if (writeSql) {
    const outArg = getArgValue(args, '--write-sql');
    const outPath = path.resolve(process.cwd(), outArg || DEFAULT_SQL_OUT);
    generateSqlFile(state, outPath, skipDemo);
  }

  if (apply) {
    await applyToDatabase(state, skipDemo);
  }
}

main().catch((err) => {
  console.error('[GALAT IMPOR JSON]', err instanceof Error ? err.message : err);
  process.exit(1);
});
