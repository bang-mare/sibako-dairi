import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import {
  DatabaseUnavailableError,
  getBlob,
  loadDatabase,
  putBlob,
  removeBlob,
  requestStateMiddleware,
  resetDatabaseToSeed,
  saveDatabase,
} from './store.js';
import { isPostgresConfigured } from './pgRepository.js';
import { hashPassword, verifyPassword, type DatabaseState } from './seed.js';
import type {
  AkunItem,
  AttachmentMeta,
  AuditLogItem,
  AuthPublicConfig,
  CollectionName,
  ConfItem,
  DokItem,
  IdpItem,
  KebPrioItem,
  OpdItem,
  PegawaiItem,
  ProgramItem,
  ScopedDataset,
  UserRole,
} from '../src/types/simKompetensi.js';
import {
  computeDashboardAggregate,
  computeF3,
  DEFAULT_CONF,
  DOK_STANDAR,
  mergeConf,
  slugKeb,
  TUGAS_STANDAR,
} from '../src/utils/calculations.js';

const PORT = Number(process.env.PORT) || 3000;
const SESSION_SECRET = (process.env.SESSION_SECRET || '').trim();

/**
 * Memeriksa konfigurasi wajib. Mengembalikan pesan galat (bukan process.exit) agar di hosting
 * serverless pengguna melihat penyebabnya di layar login, bukan "fungsi crash".
 */
function configProblem(): string | null {
  if (!SESSION_SECRET) {
    return (
      'Konfigurasi server belum lengkap: variabel lingkungan SESSION_SECRET belum diisi ' +
      '(minimal 32 karakter acak). Isi di Vercel > Settings > Environment Variables lalu Redeploy.'
    );
  }
  if (SESSION_SECRET.length < 32) {
    return 'Konfigurasi server tidak aman: SESSION_SECRET minimal 32 karakter.';
  }
  if (process.env.VERCEL && !isPostgresConfigured()) {
    return (
      'Konfigurasi server belum lengkap: DATABASE_URL belum diisi. ' +
      'Isi string koneksi Postgres Supabase di Vercel > Settings > Environment Variables lalu Redeploy.'
    );
  }
  return null;
}

const ADMIN_PASSCODE = (process.env.ADMIN_PASSCODE || '').trim();
const PRIVATE_REF_DIR = path.resolve(process.cwd(), 'private_assets', 'aistudio');

const LOGIN_MAX_ATTEMPTS = 5;
const LOGIN_WINDOW_MS = 15 * 60 * 1000; // 15 menit
const MIN_PASSWORD_LENGTH = 10;

const ALLOWED_COLS: CollectionName[] = [
  'opd',
  'pegawai',
  'profil',
  'kebprio',
  'program',
  'idp',
  'f8',
  'f9',
  'tim',
  'tugas',
  'forum',
  'dok',
  'klar',
  'akun',
  'conf',
];

const MAX_UPLOAD_MB = process.env.VERCEL ? 3 : 5;
const MAX_UPLOAD_BYTES = MAX_UPLOAD_MB * 1024 * 1024;
const ALLOWED_MIME_EXT: Record<string, string[]> = {
  'application/pdf': ['.pdf'],
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/png': ['.png'],
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
};

interface VerifiedTokenPayload {
  uid: string;
  jti: string;
  exp: number;
}

interface AuthedRequest extends Request {
  akun?: AkunItem;
  tokenInfo?: VerifiedTokenPayload;
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`;
}

function safeStr(val: unknown, maxLen = 500): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function clampNum(val: unknown, min: number, max: number, fallback = min): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function safeEqualSecret(a: string, b: string): boolean {
  const digestA = crypto.createHash('sha256').update(a).digest();
  const digestB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

function signToken(uid: string): string {
  const exp = Date.now() + 7 * 24 * 60 * 60 * 1000;
  const jti = crypto.randomBytes(16).toString('hex');
  const payload = Buffer.from(JSON.stringify({ uid, jti, exp })).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyToken(token: string): VerifiedTokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8')) as Partial<VerifiedTokenPayload>;
    if (!data.uid || !data.jti || !data.exp || data.exp < Date.now()) return null;
    return {
      uid: String(data.uid),
      jti: String(data.jti),
      exp: Number(data.exp),
    };
  } catch {
    return null;
  }
}

function pruneRevokedSessions(db: DatabaseState): boolean {
  const now = Date.now();
  const before = db.revokedSessions.length;
  db.revokedSessions = db.revokedSessions.filter((r) => r.exp > now);
  return db.revokedSessions.length !== before;
}

function parseAllowedDomains(raw: string | undefined): string[] {
  if (!raw) return [];
  return Array.from(
    new Set(
      raw
        .split(/[\s,;]+/)
        .map((d) => d.trim().toLowerCase().replace(/^@+/, ''))
        .filter((d) => /^[a-z0-9.-]+\.[a-z]{2,}$/.test(d))
    )
  );
}

function getAllowedRegisterDomains(db: DatabaseState): string[] {
  const confMain = activeConf(db);
  const raw =
    typeof confMain.allowedRegisterDomains === 'string'
      ? confMain.allowedRegisterDomains
      : process.env.ALLOWED_REGISTER_DOMAINS || '';
  return parseAllowedDomains(raw);
}

function buildAllowedCorsOrigins(): Set<string> {
  const origins = new Set<string>([
    `http://localhost:${PORT}`,
    `http://127.0.0.1:${PORT}`,
    `http://0.0.0.0:${PORT}`,
  ]);
  const appUrl = (process.env.APP_URL || '').trim();
  if (appUrl && appUrl !== 'MY_APP_URL') {
    try {
      origins.add(new URL(appUrl).origin);
    } catch {
      // ignore invalid APP_URL
    }
  }
  const extra = (process.env.ALLOWED_CORS_ORIGINS || '').trim();
  if (extra) {
    for (const part of extra.split(',')) {
      const candidate = part.trim();
      if (!candidate || candidate === '*') continue;
      try {
        origins.add(new URL(candidate).origin);
      } catch {
        // ignore invalid origin entry
      }
    }
  }
  return origins;
}

function addAudit(
  db: DatabaseState,
  actor: AkunItem,
  action: AuditLogItem['action'],
  collection: string,
  targetId: string,
  summary: string
): void {
  const entry: AuditLogItem = {
    id: makeId('aud'),
    timestamp: new Date().toISOString(),
    actorId: actor.id,
    actorName: actor.displayName || actor.email,
    actorRole: actor.role,
    action,
    collection,
    targetId,
    summary: summary.slice(0, 300),
  };
  db.auditLogs.unshift(entry);
  if (db.auditLogs.length > 1000) {
    db.auditLogs = db.auditLogs.slice(0, 1000);
  }
}

function activeConf(db: DatabaseState): ConfItem {
  return mergeConf(db.conf.find((c) => c.id === 'main') || DEFAULT_CONF);
}

function canReadColRow(role: UserRole, akun: AkunItem, col: CollectionName, row: Record<string, unknown>): boolean {
  if (role === 'admin') return true;
  if (role === 'pimpinan') {
    return col !== 'akun';
  }
  if (role === 'opd') {
    if (!akun.opd) return false;
    if (col === 'opd') return row.nama === akun.opd;
    if (col === 'pegawai' || col === 'profil' || col === 'klar' || col === 'idp') {
      return row.opd === akun.opd;
    }
    if (['kebprio', 'program', 'f8', 'f9', 'tim', 'tugas', 'forum', 'dok', 'conf'].includes(col)) {
      return true;
    }
    return false;
  }
  if (role === 'asn') {
    if (col === 'tugas' || col === 'conf') return true;
    if (!akun.nip) return false;
    if (col === 'pegawai' || col === 'idp') return row.nip === akun.nip;
    return false;
  }
  return false;
}

function buildScopedDataset(db: DatabaseState, akun: AkunItem): ScopedDataset {
  const confMain = activeConf(db);
  const aggregate = computeDashboardAggregate({
    opd: db.opd,
    pegawai: db.pegawai,
    profil: db.profil,
    kebprio: db.kebprio,
    program: db.program,
    idp: db.idp,
    f8: db.f8,
    f9: db.f9,
    tugas: db.tugas,
    klar: db.klar,
    conf: confMain,
  });

  const role = akun.role;
  if (role === 'belum') {
    return {
      opd: [],
      pegawai: [],
      profil: [],
      kebprio: [],
      program: [],
      idp: [],
      f8: [],
      f9: [],
      tim: [],
      tugas: [],
      forum: [],
      dok: [],
      klar: [],
      akun: [],
      conf: [confMain],
      attachments: [],
      auditLogs: [],
      aggregate,
      me: akun,
    };
  }

  if (role === 'asn') {
    const myPegawai = akun.nip ? db.pegawai.filter((p) => p.nip === akun.nip) : [];
    const myIdp = akun.nip ? db.idp.filter((i) => i.nip === akun.nip) : [];
    const myIdpIds = new Set(myIdp.map((i) => i.id));
    return {
      opd: [],
      pegawai: myPegawai,
      profil: [],
      kebprio: [],
      program: [],
      idp: myIdp,
      f8: [],
      f9: [],
      tim: [],
      tugas: db.tugas,
      forum: [],
      dok: [],
      klar: [],
      akun: [],
      conf: [confMain],
      attachments: db.attachments.filter((a) => a.targetType === 'idp' && myIdpIds.has(a.targetId)),
      auditLogs: [],
      aggregate,
      me: akun,
    };
  }

  if (role === 'opd') {
    const myOpd = akun.opd || '';
    const opdIdps = myOpd ? db.idp.filter((i) => i.opd === myOpd) : [];
    const opdIdpIds = new Set(opdIdps.map((i) => i.id));
    return {
      opd: myOpd ? db.opd.filter((o) => o.nama === myOpd) : [],
      pegawai: myOpd ? db.pegawai.filter((p) => p.opd === myOpd) : [],
      profil: myOpd ? db.profil.filter((p) => p.opd === myOpd) : [],
      kebprio: db.kebprio,
      program: db.program,
      idp: opdIdps,
      f8: db.f8,
      f9: db.f9,
      tim: db.tim,
      tugas: db.tugas,
      forum: db.forum,
      dok: db.dok,
      klar: myOpd ? db.klar.filter((k) => k.opd === myOpd) : [],
      akun: [],
      conf: [confMain],
      attachments: db.attachments.filter(
        (a) => a.targetType === 'dok' || (a.targetType === 'idp' && opdIdpIds.has(a.targetId))
      ),
      auditLogs: [],
      aggregate,
      me: akun,
    };
  }

  if (role === 'pimpinan') {
    return {
      opd: db.opd,
      pegawai: db.pegawai,
      profil: db.profil,
      kebprio: db.kebprio,
      program: db.program,
      idp: db.idp,
      f8: db.f8,
      f9: db.f9,
      tim: db.tim,
      tugas: db.tugas,
      forum: db.forum,
      dok: db.dok,
      klar: db.klar,
      akun: [],
      conf: [confMain],
      attachments: db.attachments,
      auditLogs: [],
      aggregate,
      me: akun,
    };
  }

  // admin
  return {
    opd: db.opd,
    pegawai: db.pegawai,
    profil: db.profil,
    kebprio: db.kebprio,
    program: db.program,
    idp: db.idp,
    f8: db.f8,
    f9: db.f9,
    tim: db.tim,
    tugas: db.tugas,
    forum: db.forum,
    dok: db.dok,
    klar: db.klar,
    akun: db.akun,
    conf: [confMain],
    attachments: db.attachments,
    auditLogs: db.auditLogs,
    aggregate,
    me: akun,
  };
}

function getCollectionArray(db: DatabaseState, col: CollectionName): Array<Record<string, unknown>> {
  return db[col] as unknown as Array<Record<string, unknown>>;
}

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  const allowedCorsOrigins = buildAllowedCorsOrigins();

  app.use(
    helmet({
      crossOriginEmbedderPolicy: false,
      xFrameOptions: false,
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc:
            process.env.NODE_ENV !== 'production'
              ? ["'self'", "'unsafe-inline'", "'unsafe-eval'"]
              : ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
          fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
          imgSrc: ["'self'", 'data:', 'blob:'],
          connectSrc: ["'self'"],
          objectSrc: ["'none'"],
          baseUri: ["'self'"],
          formAction: ["'self'"],
        },
      },
    })
  );

  app.use(
    cors((req, callback) => {
      const originHeader = req.headers.origin;
      if (!originHeader) {
        return callback(null, { origin: false });
      }
      if (allowedCorsOrigins.has(originHeader)) {
        return callback(null, {
          origin: true,
          credentials: true,
          methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
          allowedHeaders: ['Content-Type', 'Authorization'],
        });
      }
      try {
        const parsedOrigin = new URL(originHeader);
        const reqHost = req.headers.host;
        if (
          reqHost &&
          parsedOrigin.host === reqHost &&
          (parsedOrigin.protocol === 'https:' || parsedOrigin.protocol === 'http:')
        ) {
          return callback(null, {
            origin: true,
            credentials: true,
            methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
            allowedHeaders: ['Content-Type', 'Authorization'],
          });
        }
      } catch {
        // invalid Origin URL -> reject below
      }
      return callback(new Error('CORS_ORIGIN_DENIED'));
    })
  );

  app.use(express.json({ limit: '10mb' }));

  // Pemeriksaan konfigurasi + muat status dari Postgres (harus SETELAH express.json agar konteks permintaan terjaga).
  app.use('/api', (_req, res, next) => {
    const problem = configProblem();
    if (problem) {
      return res.status(500).json({ error: problem });
    }
    next();
  });
  app.use('/api', requestStateMiddleware);

  // Diisi ulang pada awal setiap handler (db = loadDatabase()); pada driver Postgres status dimuat per permintaan.
  let db!: DatabaseState;

  // Rate limiting login (maks 5 gagal / 15 menit per email dan per IP)
  const failedLoginsByEmail = new Map<string, number[]>();
  const failedLoginsByIp = new Map<string, number[]>();

  function getClientIp(req: Request): string {
    return safeStr(req.ip || req.socket.remoteAddress || 'unknown', 100) || 'unknown';
  }

  function pruneWindow(timestamps: number[] | undefined, now: number): number[] {
    if (!timestamps || timestamps.length === 0) return [];
    return timestamps.filter((ts) => now - ts < LOGIN_WINDOW_MS);
  }

  function recordFailedLogin(email: string, ip: string, now: number): void {
    if (email) {
      const eList = pruneWindow(failedLoginsByEmail.get(email), now);
      eList.push(now);
      failedLoginsByEmail.set(email, eList);
    }
    const iList = pruneWindow(failedLoginsByIp.get(ip), now);
    iList.push(now);
    failedLoginsByIp.set(ip, iList);
  }

  const requireAuth = (req: AuthedRequest, res: Response, next: NextFunction) => {
    db = loadDatabase();
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!token) {
      return res.status(401).json({ error: 'Sesi tidak ditemukan. Silakan masuk terlebih dahulu.' });
    }
    const tokenInfo = verifyToken(token);
    if (!tokenInfo) {
      return res.status(401).json({ error: 'Sesi kedaluwarsa atau tidak valid. Silakan masuk ulang.' });
    }
    if (pruneRevokedSessions(db)) {
      saveDatabase(db);
    }
    if (db.revokedSessions.some((r) => r.jti === tokenInfo.jti)) {
      return res.status(401).json({ error: 'Sesi telah diakhiri (keluar). Silakan masuk ulang.' });
    }
    const akun = db.akun.find((a) => a.id === tokenInfo.uid);
    if (!akun) {
      return res.status(401).json({ error: 'Akun pengguna tidak terdaftar.' });
    }
    req.akun = akun;
    req.tokenInfo = tokenInfo;
    next();
  };

  // --- AUTH ENDPOINTS ---
  app.get('/api/auth/config', (_req, res) => {
    db = loadDatabase();
    const allowedDomains = getAllowedRegisterDomains(db);
    const payload: AuthPublicConfig = {
      selfRegistrationOpen: allowedDomains.length > 0,
      allowedDomains,
      adminPasscodeEnabled: Boolean(ADMIN_PASSCODE),
    };
    res.json(payload);
  });

  app.post('/api/auth/login', (req, res) => {
    db = loadDatabase();
    const email = safeStr(req.body?.email, 160).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const clientIp = getClientIp(req);
    const now = Date.now();

    const emailFailures = email ? pruneWindow(failedLoginsByEmail.get(email), now) : [];
    const ipFailures = pruneWindow(failedLoginsByIp.get(clientIp), now);
    if (email) {
      if (emailFailures.length > 0) failedLoginsByEmail.set(email, emailFailures);
      else failedLoginsByEmail.delete(email);
    }
    if (ipFailures.length > 0) failedLoginsByIp.set(clientIp, ipFailures);
    else failedLoginsByIp.delete(clientIp);

    if (emailFailures.length >= LOGIN_MAX_ATTEMPTS || ipFailures.length >= LOGIN_MAX_ATTEMPTS) {
      const oldestEmail = emailFailures.length >= LOGIN_MAX_ATTEMPTS ? emailFailures[0] : now;
      const oldestIp = ipFailures.length >= LOGIN_MAX_ATTEMPTS ? ipFailures[0] : now;
      const blockingSince = Math.min(oldestEmail, oldestIp);
      const remainingMs = Math.max(1000, blockingSince + LOGIN_WINDOW_MS - now);
      const waitMinutes = Math.max(1, Math.ceil(remainingMs / 60000));
      res.setHeader('Retry-After', String(Math.ceil(remainingMs / 1000)));
      return res.status(429).json({
        error: `Terlalu banyak percobaan masuk gagal. Silakan coba lagi dalam ${waitMinutes} menit.`,
      });
    }

    if (!email || !password) {
      return res.status(400).json({ error: 'Email dan kata sandi wajib diisi.' });
    }

    const cred = db.credentials.find((c) => c.email.toLowerCase() === email);
    if (!cred || !verifyPassword(password, cred.passwordHash, cred.salt)) {
      recordFailedLogin(email, clientIp, now);
      return res.status(401).json({ error: 'Email atau kata sandi tidak sesuai.' });
    }

    const akun = db.akun.find((a) => a.id === cred.uid);
    if (!akun) {
      recordFailedLogin(email, clientIp, now);
      return res.status(401).json({ error: 'Profil akun tidak ditemukan.' });
    }

    failedLoginsByEmail.delete(email);
    pruneRevokedSessions(db);
    addAudit(db, akun, 'AUTH', 'akun', akun.id, 'Pengguna masuk ke sistem.');
    saveDatabase(db);
    res.json({ token: signToken(akun.id), user: akun });
  });

  app.post('/api/auth/register', (req, res) => {
    db = loadDatabase();
    const allowedDomains = getAllowedRegisterDomains(db);
    if (allowedDomains.length === 0) {
      return res.status(403).json({
        error: 'Pendaftaran mandiri saat ini ditutup. Hubungi Admin BKPSDM untuk pembuatan akun.',
      });
    }

    const email = safeStr(req.body?.email, 160).toLowerCase();
    const displayName = safeStr(req.body?.displayName, 160);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const adminPasscode = typeof req.body?.adminPasscode === 'string' ? req.body.adminPasscode.trim() : '';

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'Masukkan alamat email yang valid.' });
    }

    const domain = email.split('@')[1]?.toLowerCase() || '';
    if (!allowedDomains.includes(domain)) {
      return res.status(403).json({
        error: `Pendaftaran mandiri hanya diizinkan untuk email berdomain: ${allowedDomains.join(', ')}.`,
      });
    }

    if (!displayName) {
      return res.status(400).json({ error: 'Nama tampilan wajib diisi.' });
    }
    if (password.length < MIN_PASSWORD_LENGTH) {
      return res.status(400).json({ error: `Kata sandi minimal ${MIN_PASSWORD_LENGTH} karakter.` });
    }
    if (db.credentials.some((c) => c.email.toLowerCase() === email)) {
      return res.status(409).json({ error: 'Email sudah terdaftar. Silakan masuk.' });
    }

    let role: UserRole = 'belum';
    if (adminPasscode) {
      if (!ADMIN_PASSCODE) {
        return res.status(403).json({
          error: 'Pendaftaran Admin melalui kode aktivasi tidak diaktifkan pada server ini.',
        });
      }
      if (!safeEqualSecret(adminPasscode, ADMIN_PASSCODE)) {
        return res.status(403).json({ error: 'Kode aktivasi Admin tidak sesuai.' });
      }
      role = 'admin';
    }

    const uid = makeId('u');
    const { hash, salt } = hashPassword(password);
    const akun: AkunItem = {
      id: uid,
      email,
      displayName,
      role,
      opd: '',
      nip: '',
      createdAt: new Date().toISOString(),
    };
    db.akun.push(akun);
    db.credentials.push({ uid, email, passwordHash: hash, salt });
    addAudit(db, akun, 'AUTH', 'akun', uid, `Pendaftaran akun baru dengan peran ${role}.`);
    saveDatabase(db);
    res.status(201).json({ token: signToken(uid), user: akun });
  });

  app.post('/api/auth/logout', requireAuth, (req: AuthedRequest, res) => {
    const akun = req.akun!;
    const tokenInfo = req.tokenInfo!;
    pruneRevokedSessions(db);
    if (!db.revokedSessions.some((r) => r.jti === tokenInfo.jti)) {
      db.revokedSessions.push({
        jti: tokenInfo.jti,
        uid: akun.id,
        exp: tokenInfo.exp,
        revokedAt: new Date().toISOString(),
      });
    }
    addAudit(db, akun, 'AUTH', 'akun', akun.id, 'Pengguna keluar dan token sesi dicabut di server.');
    saveDatabase(db);
    res.json({ ok: true });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
    res.json({ user: req.akun });
  });

  // Pembuatan akun baru oleh Admin BKPSDM
  app.post('/api/admin/akun', requireAuth, (req: AuthedRequest, res) => {
    const actor = req.akun!;
    if (actor.role !== 'admin') {
      return res.status(403).json({ error: 'Hanya Admin BKPSDM yang dapat membuat akun pengguna.' });
    }
    const email = safeStr(req.body?.email, 160).toLowerCase();
    const displayName = safeStr(req.body?.displayName, 160);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const validRoles: UserRole[] = ['admin', 'opd', 'asn', 'pimpinan', 'belum'];
    const role: UserRole = validRoles.includes(req.body?.role as UserRole)
      ? (req.body.role as UserRole)
      : 'belum';
    const opd = role === 'opd' ? safeStr(req.body?.opd, 200) : '';
    const nip = role === 'asn' ? safeStr(req.body?.nip, 30).replace(/[\s']/g, '') : '';

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'Masukkan alamat email yang valid.' });
    }
    if (!displayName) {
      return res.status(400).json({ error: 'Nama tampilan wajib diisi.' });
    }
    if (password.length < MIN_PASSWORD_LENGTH) {
      return res.status(400).json({ error: `Kata sandi minimal ${MIN_PASSWORD_LENGTH} karakter.` });
    }
    if (role === 'opd' && !opd) {
      return res.status(400).json({ error: 'OPD wajib dipilih untuk peran Admin OPD.' });
    }
    if (role === 'asn' && !nip) {
      return res.status(400).json({ error: 'NIP wajib diisi untuk peran Pegawai ASN.' });
    }
    if (db.credentials.some((c) => c.email.toLowerCase() === email) || db.akun.some((a) => a.email.toLowerCase() === email)) {
      return res.status(409).json({ error: 'Email tersebut sudah terdaftar.' });
    }

    const uid = makeId('u');
    const { hash, salt } = hashPassword(password);
    const akun: AkunItem = {
      id: uid,
      email,
      displayName,
      role,
      opd,
      nip,
      createdAt: new Date().toISOString(),
    };
    db.akun.push(akun);
    db.credentials.push({ uid, email, passwordHash: hash, salt });
    addAudit(db, actor, 'CREATE', 'akun', uid, `Admin membuat akun ${email} (${role}).`);
    saveDatabase(db);
    res.status(201).json(akun);
  });

  // --- SCOPED DATA BOOTSTRAP ---
  app.get('/api/data', requireAuth, (req: AuthedRequest, res) => {
    res.json(buildScopedDataset(db, req.akun!));
  });

  // --- COLLECTION READ (FOR DIRECT RBAC VERIFICATION & API ACCESS) ---
  app.get('/api/col/:col', requireAuth, (req: AuthedRequest, res) => {
    const col = req.params.col as CollectionName;
    if (!ALLOWED_COLS.includes(col)) {
      return res.status(404).json({ error: 'Koleksi tidak dikenal.' });
    }
    const scoped = buildScopedDataset(db, req.akun!);
    if (req.akun!.role === 'asn' && !['pegawai', 'idp', 'tugas', 'conf'].includes(col)) {
      return res.status(403).json({ error: 'Akses ditolak: Pegawai ASN tidak diizinkan membaca koleksi ini.' });
    }
    if (req.akun!.role !== 'admin' && col === 'akun') {
      return res.status(403).json({ error: 'Akses ditolak: hanya Admin BKPSDM yang dapat melihat daftar akun.' });
    }
    res.json(scoped[col]);
  });

  app.get('/api/col/:col/:id', requireAuth, (req: AuthedRequest, res) => {
    const col = req.params.col as CollectionName;
    if (!ALLOWED_COLS.includes(col)) {
      return res.status(404).json({ error: 'Koleksi tidak dikenal.' });
    }
    const arr = getCollectionArray(db, col);
    const row = arr.find((r) => r.id === req.params.id);
    if (!row) {
      return res.status(404).json({ error: 'Data tidak ditemukan.' });
    }
    if (!canReadColRow(req.akun!.role, req.akun!, col, row)) {
      return res.status(403).json({ error: 'Akses ditolak untuk membaca data ini.' });
    }
    res.json(row);
  });

  // --- COLLECTION CREATE ---
  app.post('/api/col/:col', requireAuth, (req: AuthedRequest, res) => {
    const col = req.params.col as CollectionName;
    if (!ALLOWED_COLS.includes(col)) {
      return res.status(404).json({ error: 'Koleksi tidak dikenal.' });
    }
    const akun = req.akun!;
    const role = akun.role;
    const body = (req.body || {}) as Record<string, unknown>;

    // Matriks hak akses Tambah (T)
    if (role === 'belum') {
      return res.status(403).json({ error: 'Akun Anda belum memiliki peran.' });
    }
    if (role === 'pimpinan' && col !== 'kebprio') {
      return res.status(403).json({ error: 'Pimpinan hanya dapat menambah/menetapkan prioritas kebutuhan (kebprio).' });
    }
    if (role === 'opd' && !['pegawai', 'profil', 'klar'].includes(col)) {
      return res.status(403).json({ error: 'Admin OPD tidak berwenang menambah data pada koleksi ini.' });
    }
    if (role === 'asn' && col !== 'idp') {
      return res.status(403).json({ error: 'Pegawai ASN hanya dapat menambah rencana IDP miliknya sendiri.' });
    }

    const arr = getCollectionArray(db, col);

    if (col === 'opd') {
      const nama = safeStr(body.nama, 200);
      if (!nama) return res.status(400).json({ error: 'Nama OPD wajib diisi.' });
      if (db.opd.some((o) => o.nama.toLowerCase() === nama.toLowerCase())) {
        return res.status(409).json({ error: 'OPD dengan nama tersebut sudah terdaftar.' });
      }
      const row: OpdItem = {
        id: makeId('o'),
        nama,
        kontak: safeStr(body.kontak, 200),
        c1: Boolean(body.c1),
        c2: Boolean(body.c2),
        c3: Boolean(body.c3),
        c4: Boolean(body.c4),
        catatan: safeStr(body.catatan, 600),
      };
      db.opd.push(row);
      addAudit(db, akun, 'CREATE', col, row.id, `Menambah OPD ${row.nama}.`);
      saveDatabase(db);
      return res.status(201).json(row);
    }

    if (col === 'pegawai') {
      const nama = safeStr(body.nama, 200);
      const nip = safeStr(body.nip, 30).replace(/[\s']/g, '');
      let opd = safeStr(body.opd, 200);
      if (role === 'opd') {
        if (!akun.opd) return res.status(403).json({ error: 'OPD pada akun Anda belum diatur.' });
        if (opd && opd !== akun.opd) {
          return res.status(403).json({ error: 'Admin OPD hanya dapat menambah pegawai pada OPD miliknya sendiri.' });
        }
        opd = akun.opd;
      }
      if (!nama || !nip || !opd) {
        return res.status(400).json({ error: 'Nama, NIP, dan OPD wajib diisi.' });
      }
      if (db.pegawai.some((p) => p.nip === nip)) {
        return res.status(409).json({ error: 'Pegawai dengan NIP tersebut sudah terdaftar.' });
      }
      const row: PegawaiItem = {
        id: makeId('g'),
        nama,
        nip,
        opd,
        status: body.status === 'PPPK' ? 'PPPK' : 'PNS',
        jabatan: safeStr(body.jabatan, 160),
        pendidikan: safeStr(body.pendidikan, 80),
        jpLalu: body.jpLalu === '' || body.jpLalu === undefined ? '' : clampNum(body.jpLalu, 0, 1000, 0),
      };
      db.pegawai.push(row);
      addAudit(db, akun, 'CREATE', col, row.id, `Menambah pegawai pada ${row.opd}.`);
      saveDatabase(db);
      return res.status(201).json(row);
    }

    if (col === 'profil') {
      const pegawaiId = safeStr(body.pegawaiId, 60);
      const pg = db.pegawai.find((p) => p.id === pegawaiId);
      if (!pg) return res.status(400).json({ error: 'Pegawai tidak ditemukan.' });
      if (role === 'opd' && pg.opd !== akun.opd) {
        return res.status(403).json({ error: 'Admin OPD tidak dapat mengisi profil untuk pegawai OPD lain.' });
      }
      const kebutuhan = safeStr(body.kebutuhan, 240);
      if (!kebutuhan) return res.status(400).json({ error: 'Kebutuhan kompetensi wajib diisi.' });
      const row = {
        id: makeId('k'),
        pegawaiId: pg.id,
        nama: pg.nama,
        nip: pg.nip,
        opd: pg.opd,
        kebutuhan,
        jenis: (body.jenis as string) || 'Teknis',
        aspek: (body.aspek as string) || 'Pengetahuan',
        skorK: body.skorK ? String(clampNum(body.skorK, 1, 3, 1)) : '',
        skorKinerja: body.skorKinerja ? String(clampNum(body.skorKinerja, 1, 3, 1)) : '',
        level: (body.level as string) || 'Operasional',
        catatan: safeStr(body.catatan, 500),
      };
      db.profil.push(row as unknown as DatabaseState['profil'][number]);
      addAudit(db, akun, 'CREATE', col, row.id, `Menambah profil kebutuhan "${kebutuhan}" (${pg.opd}).`);
      saveDatabase(db);
      return res.status(201).json(row);
    }

    if (col === 'klar') {
      let opd = safeStr(body.opd, 200);
      if (role === 'opd') {
        if (opd && opd !== akun.opd) {
          return res.status(403).json({ error: 'Admin OPD hanya dapat mencatat klarifikasi untuk OPD miliknya.' });
        }
        opd = akun.opd;
      }
      const kebutuhan = safeStr(body.kebutuhan, 240);
      if (!opd || !kebutuhan) {
        return res.status(400).json({ error: 'OPD dan kebutuhan klarifikasi wajib diisi.' });
      }
      const row = {
        id: makeId('c'),
        opd,
        tanggal: safeStr(body.tanggal, 20) || new Date().toISOString().slice(0, 10),
        kebutuhan,
        temuan: safeStr(body.temuan, 800),
        tindak: safeStr(body.tindak, 800),
        status: body.status === 'Selesai' ? 'Selesai' : 'Terbuka',
      };
      db.klar.unshift(row);
      addAudit(db, akun, 'CREATE', col, row.id, `Menambah log klarifikasi untuk ${opd}.`);
      saveDatabase(db);
      return res.status(201).json(row);
    }

    if (col === 'kebprio') {
      const kebutuhan = safeStr(body.kebutuhan, 240);
      if (!kebutuhan) return res.status(400).json({ error: 'Nama kebutuhan wajib diisi.' });
      const id = slugKeb(kebutuhan);
      const item: KebPrioItem = {
        id,
        kebutuhan,
        final: (body.final as KebPrioItem['final']) || '',
        level: (body.level as KebPrioItem['level']) || '',
      };
      const idx = db.kebprio.findIndex((k) => k.id === id);
      if (idx >= 0) db.kebprio[idx] = item;
      else db.kebprio.push(item);
      addAudit(db, akun, 'UPDATE', col, id, `Menetapkan prioritas final "${kebutuhan}" -> ${item.final || 'Saran'}.`);
      saveDatabase(db);
      return res.status(201).json(item);
    }

    if (col === 'idp') {
      let pg: PegawaiItem | undefined;
      if (role === 'asn') {
        if (!akun.nip) return res.status(403).json({ error: 'NIP akun Anda belum dikaitkan oleh Admin.' });
        pg = db.pegawai.find((p) => p.nip === akun.nip);
        if (!pg) return res.status(400).json({ error: 'Data pegawai untuk NIP Anda belum ada di sistem.' });
      } else {
        pg = db.pegawai.find((p) => p.id === safeStr(body.pegawaiId, 60));
        if (!pg) return res.status(400).json({ error: 'Pegawai tidak ditemukan.' });
      }
      const kompetensi = safeStr(body.kompetensi, 240);
      if (!kompetensi) return res.status(400).json({ error: 'Kompetensi yang dikembangkan wajib diisi.' });

      const row: IdpItem = {
        id: makeId('i'),
        pegawaiId: pg.id,
        nama: pg.nama,
        nip: pg.nip,
        opd: pg.opd,
        kompetensi,
        bentuk: (body.bentuk as IdpItem['bentuk']) || 'Pengetahuan',
        jp: body.jp === '' || body.jp === undefined ? 0 : clampNum(body.jp, 0, 1000, 0),
        triwulan: (body.triwulan as string) || 'I',
        level: (body.level as IdpItem['level']) || 'Teknis',
        formal: safeStr(body.formal, 300),
        sosial: safeStr(body.sosial, 300),
        pengalaman: safeStr(body.pengalaman, 300),
        kelompok: safeStr(body.kelompok, 160),
        skp: safeStr(body.skp, 300),
        keputusan: role === 'asn' ? 'Belum' : ((body.keputusan as string) || 'Belum'),
        catatanV: role === 'asn' ? '' : safeStr(body.catatanV, 400),
        realJp: body.realJp === '' || body.realJp === undefined ? '' : clampNum(body.realJp, 0, 1000, 0),
        statusReal: safeStr(body.statusReal, 40),
        dampak: safeStr(body.dampak, 400),
      };
      db.idp.unshift(row);
      addAudit(db, akun, 'CREATE', col, row.id, `Menambah rencana IDP "${kompetensi}".`);
      saveDatabase(db);
      return res.status(201).json(row);
    }

    if (col === 'program') {
      const kebutuhan = safeStr(body.kebutuhan, 240);
      if (!kebutuhan) return res.status(400).json({ error: 'Nama program/kebutuhan wajib diisi.' });
      const row: ProgramItem = {
        id: makeId('r'),
        kebutuhan,
        jenis: (body.jenis as ProgramItem['jenis']) || 'Teknis',
        level: (body.level as ProgramItem['level']) || 'Operasional',
        tujuan: safeStr(body.tujuan, 500),
        sasaran: safeStr(body.sasaran, 300),
        metode: safeStr(body.metode, 80) || 'Pengalaman',
        jalur: safeStr(body.jalur, 120) || 'Pelatihan Nonklasikal',
        penyelenggara: safeStr(body.penyelenggara, 200) || 'BKPSDM',
        p1: clampNum(body.p1, 0, 10000, 0),
        p2: clampNum(body.p2, 0, 10000, 0),
        p3: clampNum(body.p3, 0, 10000, 0),
        p4: clampNum(body.p4, 0, 10000, 0),
        p5: clampNum(body.p5, 0, 10000, 0),
        biaya: clampNum(body.biaya, 0, 10_000_000_000, 0),
        statusCLO: safeStr(body.statusCLO, 60) || 'Belum diperiksa',
        statusTetap: safeStr(body.statusTetap, 60) || 'Belum',
        catatan: safeStr(body.catatan, 500),
      };
      db.program.push(row);
      addAudit(db, akun, 'CREATE', col, row.id, `Menambah program HCDP "${kebutuhan}".`);
      saveDatabase(db);
      return res.status(201).json(row);
    }

    if (col === 'f9') {
      const pg = db.pegawai.find((p) => p.id === safeStr(body.pegawaiId, 60));
      if (!pg) return res.status(400).json({ error: 'Pegawai tidak ditemukan.' });
      const row = {
        id: makeId('d'),
        pegawaiId: pg.id,
        nama: pg.nama,
        nip: pg.nip,
        opd: pg.opd,
        program: safeStr(body.program, 240),
        model: safeStr(body.model, 60) || 'Kirkpatrick',
        l1: String(clampNum(body.l1, 1, 4, 3)),
        l2: String(clampNum(body.l2, 1, 4, 3)),
        l3: String(clampNum(body.l3, 1, 4, 3)),
        l4: String(clampNum(body.l4, 1, 4, 3)),
        bukti: safeStr(body.bukti, 500),
        persepsi: safeStr(body.persepsi, 40) || 'Meningkat',
        tindak: safeStr(body.tindak, 500),
      };
      db.f9.unshift(row);
      addAudit(db, akun, 'CREATE', col, row.id, `Menambah evaluasi dampak F9 pada program "${row.program}".`);
      saveDatabase(db);
      return res.status(201).json(row);
    }

    if (col === 'akun') {
      return res.status(400).json({ error: 'Gunakan /api/admin/akun untuk membuat akun baru oleh Admin.' });
    }

    const id = safeStr(body.id, 80) || makeId(col.slice(0, 2));
    const newRow = { ...body, id };
    arr.push(newRow);
    addAudit(db, akun, 'CREATE', col, id, `Menambah data pada koleksi ${col}.`);
    saveDatabase(db);
    res.status(201).json(newRow);
  });

  // --- COLLECTION UPDATE ---
  app.put('/api/col/:col/:id', requireAuth, (req: AuthedRequest, res) => {
    const col = req.params.col as CollectionName;
    if (!ALLOWED_COLS.includes(col)) {
      return res.status(404).json({ error: 'Koleksi tidak dikenal.' });
    }
    const akun = req.akun!;
    const role = akun.role;
    const body = (req.body || {}) as Record<string, unknown>;
    const id = req.params.id;

    if (role === 'belum') {
      return res.status(403).json({ error: 'Akun Anda belum memiliki peran.' });
    }

    if (col === 'conf') {
      if (role !== 'admin') {
        return res.status(403).json({ error: 'Hanya Admin BKPSDM yang dapat mengubah pengaturan sistem.' });
      }
      const nextConf = mergeConf({ ...activeConf(db), ...body });
      if (typeof nextConf.allowedRegisterDomains === 'string') {
        nextConf.allowedRegisterDomains = parseAllowedDomains(nextConf.allowedRegisterDomains).join(', ');
      }
      db.conf = [nextConf];
      addAudit(db, akun, 'UPDATE', 'conf', 'main', 'Memperbarui pengaturan dan parameter aturan hitung.');
      saveDatabase(db);
      return res.json(nextConf);
    }

    if (col === 'kebprio') {
      if (role !== 'admin' && role !== 'pimpinan') {
        return res.status(403).json({ error: 'Hanya Admin BKPSDM atau Pimpinan yang dapat menetapkan prioritas.' });
      }
      const kebutuhan = safeStr(body.kebutuhan, 240);
      const slug = id || slugKeb(kebutuhan);
      const idx = db.kebprio.findIndex((k) => k.id === slug);
      const updated: KebPrioItem = {
        id: slug,
        kebutuhan: kebutuhan || db.kebprio[idx]?.kebutuhan || slug,
        final: (body.final as KebPrioItem['final']) ?? db.kebprio[idx]?.final ?? '',
        level: (body.level as KebPrioItem['level']) ?? db.kebprio[idx]?.level ?? '',
      };
      if (idx >= 0) db.kebprio[idx] = updated;
      else db.kebprio.push(updated);
      addAudit(db, akun, 'UPDATE', 'kebprio', slug, `Memperbarui prioritas final "${updated.kebutuhan}".`);
      saveDatabase(db);
      return res.json(updated);
    }

    const arr = getCollectionArray(db, col);
    const idx = arr.findIndex((r) => r.id === id);
    if (idx === -1) {
      return res.status(404).json({ error: 'Data tidak ditemukan.' });
    }
    const existing = arr[idx];

    if (role === 'opd') {
      if (col === 'opd') {
        if (existing.nama !== akun.opd) {
          return res.status(403).json({ error: 'Admin OPD tidak dapat mengubah data OPD lain.' });
        }
        const updated = {
          ...existing,
          kontak: body.kontak !== undefined ? safeStr(body.kontak, 200) : existing.kontak,
          c1: body.c1 !== undefined ? Boolean(body.c1) : existing.c1,
          c2: body.c2 !== undefined ? Boolean(body.c2) : existing.c2,
          c3: body.c3 !== undefined ? Boolean(body.c3) : existing.c3,
          c4: body.c4 !== undefined ? Boolean(body.c4) : existing.c4,
          catatan: body.catatan !== undefined ? safeStr(body.catatan, 600) : existing.catatan,
        };
        arr[idx] = updated;
        addAudit(db, akun, 'UPDATE', col, id, `Memperbarui kelengkapan OPD ${akun.opd}.`);
        saveDatabase(db);
        return res.json(updated);
      }
      if (['pegawai', 'profil', 'klar'].includes(col)) {
        if (existing.opd !== akun.opd) {
          return res.status(403).json({ error: 'Admin OPD tidak dapat mengubah data milik OPD lain.' });
        }
        if (body.opd && body.opd !== akun.opd) {
          return res.status(403).json({ error: 'Admin OPD tidak dapat memindahkan data ke OPD lain.' });
        }
      } else {
        return res.status(403).json({ error: 'Admin OPD tidak berwenang mengubah koleksi ini.' });
      }
    }

    if (role === 'asn') {
      if (col !== 'idp') {
        return res.status(403).json({ error: 'Pegawai ASN hanya dapat mengubah rencana IDP miliknya sendiri.' });
      }
      if (existing.nip !== akun.nip) {
        return res.status(403).json({ error: 'Anda tidak diizinkan mengubah IDP pegawai lain.' });
      }
      if (
        (body.keputusan !== undefined && body.keputusan !== existing.keputusan) ||
        (body.catatanV !== undefined && body.catatanV !== (existing.catatanV || ''))
      ) {
        return res.status(403).json({
          error: 'Pegawai ASN tidak diperbolehkan mengubah hasil verifikasi atau catatan verifikator.',
        });
      }
      const updated = {
        ...existing,
        ...body,
        id: existing.id,
        pegawaiId: existing.pegawaiId,
        nama: existing.nama,
        nip: existing.nip,
        opd: existing.opd,
        keputusan: existing.keputusan,
        catatanV: existing.catatanV,
      };
      arr[idx] = updated;
      addAudit(db, akun, 'UPDATE', 'idp', id, 'Pegawai memperbarui rencana/realisasi IDP miliknya.');
      saveDatabase(db);
      return res.json(updated);
    }

    if (role === 'pimpinan') {
      if (col !== 'program') {
        return res.status(403).json({ error: 'Pimpinan hanya berwenang mengubah status verifikasi/penetapan program.' });
      }
      const updated = {
        ...existing,
        statusCLO: body.statusCLO !== undefined ? safeStr(body.statusCLO, 60) : existing.statusCLO,
        statusTetap: body.statusTetap !== undefined ? safeStr(body.statusTetap, 60) : existing.statusTetap,
        catatan: body.catatan !== undefined ? safeStr(body.catatan, 500) : existing.catatan,
      };
      arr[idx] = updated;
      addAudit(db, akun, 'UPDATE', 'program', id, `Pimpinan memperbarui status program "${existing.kebutuhan}".`);
      saveDatabase(db);
      return res.json(updated);
    }

    let nextRow: Record<string, unknown> = { ...existing, ...body, id: existing.id };
    if (col === 'profil' || col === 'idp' || col === 'f9') {
      const pid = safeStr(nextRow.pegawaiId, 60);
      const pg = db.pegawai.find((p) => p.id === pid);
      if (pg) {
        nextRow = { ...nextRow, nama: pg.nama, nip: pg.nip, opd: pg.opd };
      }
    }
    if (col === 'akun') {
      const validRoles: UserRole[] = ['admin', 'opd', 'asn', 'pimpinan', 'belum'];
      const nextRole = validRoles.includes(body.role as UserRole) ? (body.role as UserRole) : (existing.role as UserRole);
      nextRow = {
        ...existing,
        role: nextRole,
        opd: safeStr(body.opd, 200),
        nip: safeStr(body.nip, 30).replace(/[\s']/g, ''),
        displayName: body.displayName ? safeStr(body.displayName, 160) : existing.displayName,
      };
    }

    arr[idx] = nextRow;
    addAudit(db, akun, 'UPDATE', col, id, `Memperbarui data pada ${col} (${id}).`);
    saveDatabase(db);
    res.json(nextRow);
  });

  // --- COLLECTION DELETE ---
  app.delete('/api/col/:col/:id', requireAuth, (req: AuthedRequest, res) => {
    const col = req.params.col as CollectionName;
    if (!ALLOWED_COLS.includes(col)) {
      return res.status(404).json({ error: 'Koleksi tidak dikenal.' });
    }
    const akun = req.akun!;
    const role = akun.role;
    const id = req.params.id;
    const arr = getCollectionArray(db, col);
    const idx = arr.findIndex((r) => r.id === id);
    if (idx === -1) {
      return res.status(404).json({ error: 'Data tidak ditemukan.' });
    }
    const target = arr[idx];

    if (role === 'belum' || role === 'pimpinan') {
      return res.status(403).json({ error: 'Peran Anda tidak berwenang menghapus data ini.' });
    }
    if (role === 'opd') {
      if (!['pegawai', 'profil', 'klar'].includes(col) || target.opd !== akun.opd) {
        return res.status(403).json({ error: 'Admin OPD hanya dapat menghapus pegawai/profil/klarifikasi OPD sendiri.' });
      }
    }
    if (role === 'asn') {
      if (col !== 'idp' || target.nip !== akun.nip) {
        return res.status(403).json({ error: 'Pegawai ASN hanya dapat menghapus rencana IDP miliknya sendiri.' });
      }
    }
    if (col === 'akun' && id === akun.id) {
      return res.status(400).json({ error: 'Tidak dapat menghapus akun yang sedang aktif dipakai.' });
    }

    arr.splice(idx, 1);
    if (col === 'akun') {
      db.credentials = db.credentials.filter((c) => c.uid !== id);
      db.revokedSessions = db.revokedSessions.filter((r) => r.uid !== id);
    }
    addAudit(db, akun, 'DELETE', col, id, `Menghapus data pada ${col} (${id}).`);
    saveDatabase(db);
    res.json({ ok: true });
  });

  // --- BATCH IMPORT PEGAWAI (.xlsx) ---
  app.post('/api/import/pegawai', requireAuth, (req: AuthedRequest, res) => {
    const akun = req.akun!;
    if (akun.role !== 'admin' && akun.role !== 'opd') {
      return res.status(403).json({ error: 'Hanya Admin BKPSDM atau Admin OPD yang dapat mengimpor pegawai.' });
    }
    const rows = Array.isArray(req.body?.rows) ? (req.body.rows as Array<Record<string, unknown>>) : [];
    const addNewOpds = Boolean(req.body?.addNewOpds) && akun.role === 'admin';
    const newOpds = Array.isArray(req.body?.newOpds) ? (req.body.newOpds as string[]) : [];

    if (rows.length > 3000) {
      return res.status(400).json({ error: 'Maksimum 3.000 baris per impor.' });
    }

    let opdAdded = 0;
    if (addNewOpds) {
      for (const namaOpd of newOpds) {
        const cleanName = safeStr(namaOpd, 200);
        if (cleanName && !db.opd.some((o) => o.nama.toLowerCase() === cleanName.toLowerCase())) {
          db.opd.push({
            id: makeId('o'),
            nama: cleanName,
            kontak: '',
            c1: false,
            c2: false,
            c3: false,
            c4: false,
            catatan: 'Ditambahkan otomatis saat impor pegawai',
          });
          opdAdded += 1;
        }
      }
    }

    const opdSet = new Set(db.opd.map((o) => o.nama));
    let inserted = 0;
    let updated = 0;
    let skipped = 0;
    const errors: string[] = [];

    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      const nama = safeStr(r.nama, 200);
      const nip = safeStr(r.nip, 30).replace(/[\s']/g, '');
      let opd = safeStr(r.opd, 200);

      if (!nama || !nip) {
        skipped += 1;
        errors.push(`Baris impor ke-${i + 1}: Nama atau NIP kosong.`);
        continue;
      }

      if (akun.role === 'opd') {
        if (!akun.opd || (opd && opd !== akun.opd)) {
          skipped += 1;
          errors.push(`Baris impor ke-${i + 1}: OPD tidak sesuai kewenangan Admin OPD.`);
          continue;
        }
        opd = akun.opd;
      } else if (!opdSet.has(opd)) {
        skipped += 1;
        errors.push(`Baris impor ke-${i + 1}: OPD "${opd}" belum terdaftar.`);
        continue;
      }

      const existingIdx = db.pegawai.findIndex((p) => p.nip === nip);
      if (existingIdx >= 0) {
        const cur = db.pegawai[existingIdx];
        if (akun.role === 'opd' && cur.opd !== akun.opd) {
          skipped += 1;
          errors.push(`Baris impor ke-${i + 1}: NIP sudah terdaftar di OPD lain.`);
          continue;
        }
        db.pegawai[existingIdx] = {
          ...cur,
          nama: nama || cur.nama,
          opd: opd || cur.opd,
          status: r.status === 'PPPK' ? 'PPPK' : r.status === 'PNS' ? 'PNS' : cur.status,
          jabatan: safeStr(r.jabatan, 160) || cur.jabatan,
          pendidikan: safeStr(r.pendidikan, 80) || cur.pendidikan,
          jpLalu:
            r.jpLalu !== undefined && r.jpLalu !== ''
              ? clampNum(r.jpLalu, 0, 1000, 0)
              : cur.jpLalu,
        };
        updated += 1;
      } else {
        db.pegawai.push({
          id: makeId('g'),
          nama,
          nip,
          opd,
          status: r.status === 'PPPK' ? 'PPPK' : 'PNS',
          jabatan: safeStr(r.jabatan, 160),
          pendidikan: safeStr(r.pendidikan, 80),
          jpLalu: r.jpLalu !== undefined && r.jpLalu !== '' ? clampNum(r.jpLalu, 0, 1000, 0) : '',
        });
        inserted += 1;
      }
    }

    addAudit(
      db,
      akun,
      'IMPORT',
      'pegawai',
      'batch',
      `Impor pegawai: ${inserted} baru, ${updated} diperbarui, ${skipped} dilewati, ${opdAdded} OPD ditambahkan.`
    );
    saveDatabase(db);
    res.json({ inserted, updated, skipped, opdAdded, errors });
  });

  // --- SPECIAL ADMIN ACTIONS ---
  app.post('/api/actions/generate-programs', requireAuth, (req: AuthedRequest, res) => {
    const akun = req.akun!;
    if (akun.role !== 'admin') {
      return res.status(403).json({ error: 'Hanya Admin BKPSDM yang dapat membuat program otomatis.' });
    }
    const f3 = computeF3(db.profil, db.opd, db.kebprio, activeConf(db));
    const missing = f3.rows.filter(
      (r) => (r.final || r.saran) === 'Tinggi' && !db.program.some((p) => p.kebutuhan === r.kebutuhan)
    );
    for (const r of missing) {
      db.program.push({
        id: makeId('r'),
        kebutuhan: r.kebutuhan,
        jenis: r.jenis,
        level: r.level || 'Operasional',
        tujuan: `Meningkatkan kompetensi ${r.kebutuhan}`,
        sasaran: `${r.n} pegawai dari ${r.jOpd} OPD`,
        metode: r.aspek === 'Pengetahuan' ? 'Formal' : 'Pengalaman',
        jalur: r.aspek === 'Pengetahuan' ? 'Pelatihan Klasikal' : 'Pelatihan Nonklasikal',
        penyelenggara: 'BKPSDM',
        p1: 0,
        p2: 0,
        p3: 0,
        p4: 0,
        p5: 0,
        biaya: 0,
        statusCLO: 'Belum diperiksa',
        statusTetap: 'Belum',
      });
    }
    addAudit(db, akun, 'CREATE', 'program', 'auto-gen', `Membuat ${missing.length} program HCDP otomatis dari prioritas Tinggi.`);
    saveDatabase(db);
    res.json({ created: missing.length });
  });

  app.post('/api/actions/seed-std/:col', requireAuth, (req: AuthedRequest, res) => {
    const akun = req.akun!;
    if (akun.role !== 'admin') {
      return res.status(403).json({ error: 'Hanya Admin BKPSDM yang dapat membuat daftar standar.' });
    }
    const col = req.params.col;
    if (col === 'tugas') {
      for (const item of TUGAS_STANDAR) {
        db.tugas.push({ id: makeId('t'), ...item });
      }
      addAudit(db, akun, 'CREATE', 'tugas', 'std', 'Membuat 12 tahapan jadwal kerja mundur standar.');
      saveDatabase(db);
      return res.json({ created: TUGAS_STANDAR.length });
    }
    if (col === 'dok') {
      for (const item of DOK_STANDAR) {
        db.dok.push({ id: makeId('d'), ...item } as DokItem);
      }
      addAudit(db, akun, 'CREATE', 'dok', 'std', 'Membuat 8 pelacak dokumen standar.');
      saveDatabase(db);
      return res.json({ created: DOK_STANDAR.length });
    }
    res.status(404).json({ error: 'Koleksi standar tidak tersedia.' });
  });

  app.post('/api/actions/clear-demo', requireAuth, (req: AuthedRequest, res) => {
    const akun = req.akun!;
    if (akun.role !== 'admin') {
      return res.status(403).json({ error: 'Hanya Admin BKPSDM yang dapat menghapus data contoh.' });
    }
    const colsToClear: CollectionName[] = [
      'opd',
      'pegawai',
      'profil',
      'kebprio',
      'program',
      'idp',
      'f8',
      'f9',
      'tim',
      'tugas',
      'forum',
      'dok',
      'klar',
    ];
    let removed = 0;
    for (const c of colsToClear) {
      const arr = getCollectionArray(db, c);
      const before = arr.length;
      const kept = arr.filter((item) => !item.demo);
      removed += before - kept.length;
      (db[c] as unknown) = kept;
    }
    addAudit(db, akun, 'CLEAR_DEMO', 'all', 'demo', `Menghapus ${removed} baris data contoh (fiktif).`);
    saveDatabase(db);
    res.json({ removed });
  });

  app.post('/api/actions/reset-demo', requireAuth, (req: AuthedRequest, res) => {
    const akun = req.akun!;
    if (akun.role !== 'admin') {
      return res.status(403).json({ error: 'Hanya Admin BKPSDM yang dapat memuat ulang data contoh.' });
    }
    db = resetDatabaseToSeed();
    addAudit(db, akun, 'CREATE', 'seed', 'demo', 'Memuat ulang data contoh fiktif dan pengaturan awal.');
    saveDatabase(db);
    res.json({ ok: true });
  });

  // --- ATTACHMENTS (UPLOAD & DOWNLOAD) ---
  app.post('/api/attachments/:targetType/:targetId', requireAuth, (req: AuthedRequest, res) => {
    const akun = req.akun!;
    const targetType = req.params.targetType === 'dok' ? 'dok' : req.params.targetType === 'idp' ? 'idp' : null;
    const targetId = safeStr(req.params.targetId, 80);
    if (!targetType || !targetId) {
      return res.status(400).json({ error: 'Target lampiran tidak valid.' });
    }

    if (targetType === 'dok') {
      if (akun.role !== 'admin') {
        return res.status(403).json({ error: 'Hanya Admin BKPSDM yang dapat mengunggah berkas dokumen/SK.' });
      }
      if (!db.dok.some((d) => d.id === targetId)) {
        return res.status(404).json({ error: 'Dokumen tujuan tidak ditemukan.' });
      }
    } else {
      const idpRow = db.idp.find((i) => i.id === targetId);
      if (!idpRow) {
        return res.status(404).json({ error: 'Rencana IDP tujuan tidak ditemukan.' });
      }
      if (akun.role !== 'admin' && !(akun.role === 'asn' && idpRow.nip === akun.nip)) {
        return res.status(403).json({ error: 'Anda tidak berwenang mengunggah bukti pada IDP ini.' });
      }
    }

    const fileName = safeStr(req.body?.fileName, 180).replace(/[/\\:*?"<>|]/g, '_');
    const mimeType = safeStr(req.body?.mimeType, 120);
    const contentBase64 = typeof req.body?.contentBase64 === 'string' ? req.body.contentBase64 : '';

    if (!fileName || !mimeType || !contentBase64) {
      return res.status(400).json({ error: 'Nama berkas, tipe MIME, dan isi berkas wajib dikirim.' });
    }

    const ext = path.extname(fileName).toLowerCase();
    const allowedExts = ALLOWED_MIME_EXT[mimeType];
    if (!allowedExts || !allowedExts.includes(ext)) {
      return res.status(400).json({
        error: 'Jenis berkas tidak didukung. Gunakan PDF, JPG, PNG, DOCX, atau XLSX.',
      });
    }

    const buf = Buffer.from(contentBase64, 'base64');
    if (buf.length === 0 || buf.length > MAX_UPLOAD_BYTES) {
      return res.status(400).json({ error: `Ukuran berkas harus antara 1 byte hingga ${MAX_UPLOAD_MB} MB.` });
    }

    const attId = makeId('att');
    if (!putBlob(attId, fileName, mimeType, buf)) {
      return res.status(400).json({ error: 'Nama berkas tidak valid.' });
    }
    const meta: AttachmentMeta = {
      id: attId,
      targetType,
      targetId,
      fileName,
      mimeType,
      size: buf.length,
      uploadedAt: new Date().toISOString(),
      uploadedBy: akun.displayName || akun.email,
    };
    db.attachments.unshift(meta);
    addAudit(db, akun, 'UPLOAD', targetType, targetId, `Mengunggah berkas "${fileName}" (${buf.length} byte).`);
    saveDatabase(db);
    res.status(201).json(meta);
  });

  app.get('/api/attachments/:id/download', requireAuth, async (req: AuthedRequest, res, next) => {
    try {
    const akun = req.akun!;
    const meta = db.attachments.find((a) => a.id === req.params.id);
    if (!meta) {
      return res.status(404).json({ error: 'Lampiran tidak ditemukan.' });
    }

    if (meta.targetType === 'dok') {
      if (!['admin', 'pimpinan', 'opd'].includes(akun.role)) {
        return res.status(403).json({ error: 'Akses ditolak untuk mengunduh berkas dokumen ini.' });
      }
    } else {
      const idpRow = db.idp.find((i) => i.id === meta.targetId);
      if (
        akun.role !== 'admin' &&
        akun.role !== 'pimpinan' &&
        !(akun.role === 'opd' && idpRow?.opd === akun.opd) &&
        !(akun.role === 'asn' && idpRow?.nip === akun.nip)
      ) {
        return res.status(403).json({ error: 'Akses ditolak untuk mengunduh bukti IDP ini.' });
      }
    }

    const fileBuf = await getBlob(meta.id, meta.fileName);
    if (!fileBuf) {
      return res.status(404).json({ error: 'Berkas fisik tidak ditemukan di penyimpanan.' });
    }

    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Type', meta.mimeType);
    res.setHeader('Content-Length', String(fileBuf.length));
    res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(meta.fileName)}"`);
    res.end(fileBuf);
    } catch (err) {
      next(err);
    }
  });

  app.delete('/api/attachments/:id', requireAuth, (req: AuthedRequest, res) => {
    const akun = req.akun!;
    const idx = db.attachments.findIndex((a) => a.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Lampiran tidak ditemukan.' });
    const meta = db.attachments[idx];

    if (meta.targetType === 'dok' && akun.role !== 'admin') {
      return res.status(403).json({ error: 'Hanya Admin BKPSDM yang dapat menghapus lampiran dokumen.' });
    }
    if (meta.targetType === 'idp') {
      const idpRow = db.idp.find((i) => i.id === meta.targetId);
      if (akun.role !== 'admin' && !(akun.role === 'asn' && idpRow?.nip === akun.nip)) {
        return res.status(403).json({ error: 'Anda tidak berwenang menghapus lampiran IDP ini.' });
      }
    }

    removeBlob(meta.id, meta.fileName);
    db.attachments.splice(idx, 1);
    addAudit(db, akun, 'DELETE', 'attachments', meta.id, `Menghapus lampiran "${meta.fileName}".`);
    saveDatabase(db);
    res.json({ ok: true });
  });

  // --- DOKUMEN REFERENSI INTERNAL (HANYA TERAUTENTIKASI, TIDAK PUBLIK) ---
  app.get('/api/referensi/:fileName', requireAuth, (req: AuthedRequest, res) => {
    const safeName = path.basename(safeStr(req.params.fileName, 200));
    const fullPath = path.resolve(PRIVATE_REF_DIR, safeName);
    if (!safeName || !fullPath.startsWith(PRIVATE_REF_DIR + path.sep) || !fs.existsSync(fullPath)) {
      return res.status(404).json({ error: 'Berkas referensi tidak ditemukan.' });
    }
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(safeName)}"`);
    fs.createReadStream(fullPath).pipe(res);
  });

  // --- AUDIT LOG ---
  app.get('/api/audit', requireAuth, (req: AuthedRequest, res) => {
    if (req.akun!.role !== 'admin') {
      return res.status(403).json({ error: 'Hanya Admin BKPSDM yang dapat mengakses jejak audit.' });
    }
    res.json(db.auditLogs);
  });

  // Pastikan rute /api yang tidak dikenal selalu mengembalikan JSON 404 (tidak jatuh ke SPA HTML)
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Endpoint API tidak ditemukan.' });
  });

  // Handler galat CORS / JSON malformed / basis data
  app.use((err: Error & { status?: number; type?: string }, _req: Request, res: Response, next: NextFunction) => {
    if (err?.message === 'CORS_ORIGIN_DENIED') {
      return res.status(403).json({ error: 'Origin permintaan tidak diizinkan oleh kebijakan CORS.' });
    }
    if (res.headersSent) {
      return next(err);
    }
    if (err instanceof DatabaseUnavailableError) {
      console.error('[DB] Basis data tidak dapat diakses:', err.originalError);
      return res.status(503).json({
        error: 'Basis data tidak dapat dihubungi. Periksa DATABASE_URL dan status proyek Supabase, lalu coba lagi.',
      });
    }
    if (err?.type === 'entity.too.large' || err?.status === 413) {
      return res.status(413).json({ error: 'Ukuran permintaan terlalu besar.' });
    }
    if (err?.type === 'entity.parse.failed' || err?.status === 400) {
      return res.status(400).json({ error: 'Format permintaan tidak valid.' });
    }
    console.error('[SERVER] Galat tak tertangani:', err);
    res.status(500).json({ error: 'Terjadi kesalahan internal pada server.' });
  });

  return app;
}
