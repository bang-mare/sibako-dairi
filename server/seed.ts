import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import type {
  AkunItem,
  AttachmentMeta,
  AuditLogItem,
  BackupHistoryItem,
  ConfItem,
  DokItem,
  F8Item,
  F9Item,
  ForumItem,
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
import { DEFAULT_CONF } from '../src/utils/calculations.js';

export interface AuthCredential {
  uid: string;
  email: string;
  passwordHash: string;
  salt: string;
}

export interface RevokedSession {
  jti: string;
  uid: string;
  exp: number;
  revokedAt: string;
}

export interface DatabaseState {
  opd: OpdItem[];
  pegawai: PegawaiItem[];
  profil: ProfilItem[];
  kebprio: KebPrioItem[];
  program: ProgramItem[];
  idp: IdpItem[];
  f8: F8Item[];
  f9: F9Item[];
  tim: TimItem[];
  tugas: TugasItem[];
  forum: ForumItem[];
  dok: DokItem[];
  klar: KlarItem[];
  akun: AkunItem[];
  conf: ConfItem[];
  attachments: AttachmentMeta[];
  auditLogs: AuditLogItem[];
  credentials: AuthCredential[];
  revokedSessions: RevokedSession[];
  backupHistory: BackupHistoryItem[];
  minTokenIat?: Record<string, number>;
}

export function hashPassword(password: string, existingSalt?: string): { hash: string; salt: string } {
  const salt = existingSalt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { hash: derived, salt };
}

export function verifyPassword(password: string, hash: string, salt: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const target = Buffer.from(hash, 'hex');
  if (derived.length !== target.length) return false;
  return crypto.timingSafeEqual(derived, target);
}

function loadRawSampleJson(): Record<string, unknown[]> {
  const samplePath = path.resolve(
    process.cwd(),
    'private_assets/aistudio/03_Data_Contoh_Fiktif_285a4065.json'
  );
  if (!fs.existsSync(samplePath)) {
    throw new Error('Berkas data contoh 03_Data_Contoh_Fiktif_285a4065.json tidak ditemukan di private_assets/aistudio.');
  }
  const raw = fs.readFileSync(samplePath, 'utf-8');
  return JSON.parse(raw) as Record<string, unknown[]>;
}

function markDemo<T extends object>(items: unknown[] | undefined): Array<T & { demo: boolean }> {
  if (!Array.isArray(items)) return [];
  return items.map((item) => ({
    ...(item as T),
    demo: true,
  }));
}

/**
 * Membuat akun Admin BKPSDM pertama dari variabel lingkungan
 * ADMIN_EMAIL & ADMIN_INITIAL_PASSWORD jika basis data akun masih kosong.
 */
export function bootstrapInitialAdminIfEmpty(db: DatabaseState): boolean {
  if (db.akun.length > 0) return false;

  const adminEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const adminPassword = typeof process.env.ADMIN_INITIAL_PASSWORD === 'string'
    ? process.env.ADMIN_INITIAL_PASSWORD
    : '';

  if (!adminEmail && !adminPassword) {
    return false;
  }

  if (!adminEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(adminEmail)) {
    console.error('[GALAT KONFIGURASI] ADMIN_EMAIL tidak valid untuk membuat akun Admin BKPSDM pertama.');
    return false;
  }

  if (adminPassword.length < 10) {
    console.error('[GALAT KONFIGURASI] ADMIN_INITIAL_PASSWORD wajib minimal 10 karakter.');
    return false;
  }

  const uid = `u-admin-${crypto.randomBytes(4).toString('hex')}`;
  const { hash, salt } = hashPassword(adminPassword);
  const adminAkun: AkunItem = {
    id: uid,
    email: adminEmail,
    displayName: 'Admin BKPSDM',
    role: 'admin',
    opd: '',
    nip: '',
    createdAt: new Date().toISOString(),
  };

  db.akun.push(adminAkun);
  db.credentials.push({
    uid,
    email: adminEmail,
    passwordHash: hash,
    salt,
  });
  db.auditLogs.unshift({
    id: `aud-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`,
    timestamp: new Date().toISOString(),
    actorId: 'system',
    actorName: 'Inisialisasi Sistem',
    actorRole: 'admin',
    action: 'AUTH',
    collection: 'akun',
    targetId: uid,
    summary: 'Akun Admin BKPSDM awal dibuat melalui variabel lingkungan.',
  });
  return true;
}

export function createSeedDatabase(): DatabaseState {
  const sample = loadRawSampleJson();
  const sampleConf = Array.isArray(sample.conf) && sample.conf.length > 0
    ? (sample.conf[0] as Partial<ConfItem>)
    : {};

  const envDomains = (process.env.ALLOWED_REGISTER_DOMAINS || '').trim();
  const confMain: ConfItem = {
    ...DEFAULT_CONF,
    ...sampleConf,
    id: 'main',
    tahunAwal: Number(sampleConf.tahunAwal) || DEFAULT_CONF.tahunAwal,
    targetSK: sampleConf.targetSK || DEFAULT_CONF.targetSK,
    allowedRegisterDomains:
      typeof sampleConf.allowedRegisterDomains === 'string'
        ? sampleConf.allowedRegisterDomains
        : envDomains,
  };

  const state: DatabaseState = {
    opd: markDemo<OpdItem>(sample.opd),
    pegawai: markDemo<PegawaiItem>(sample.pegawai),
    profil: markDemo<ProfilItem>(sample.profil),
    kebprio: [],
    program: markDemo<ProgramItem>(sample.program),
    idp: markDemo<IdpItem>(sample.idp),
    f8: markDemo<F8Item>(sample.f8),
    f9: markDemo<F9Item>(sample.f9),
    tim: markDemo<TimItem>(sample.tim),
    tugas: markDemo<TugasItem>(sample.tugas),
    forum: markDemo<ForumItem>(sample.forum),
    dok: markDemo<DokItem>(sample.dok),
    klar: markDemo<KlarItem>(sample.klar),
    akun: [],
    conf: [confMain],
    attachments: [],
    auditLogs: [
      {
        id: 'aud-init',
        timestamp: new Date().toISOString(),
        actorId: 'system',
        actorName: 'Sistem Awal',
        actorRole: 'admin',
        action: 'CREATE',
        collection: 'seed',
        targetId: 'demo',
        summary: 'Inisialisasi basis data dengan data contoh fiktif (berlabel demo) tanpa akun bawaan.',
      },
    ],
    credentials: [],
    revokedSessions: [],
    backupHistory: [],
    minTokenIat: {},
  };

  bootstrapInitialAdminIfEmpty(state);
  return state;
}
