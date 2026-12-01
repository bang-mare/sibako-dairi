import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import os from 'os';
import crypto from 'crypto';
import { pathToFileURL } from 'url';
import {
  akunToCtx,
  clampNum,
  createDbRepository,
  makeId,
  resolveDbDriver,
  safeStr,
  systemAuthCtx,
  type DbRepository,
  type PegawaiImportInputRow,
} from './server/db/index.js';
import { hashPassword, verifyPassword } from './server/seed.js';
import { getEmailConfigStatus, sendAlertSummaryEmail } from './server/emailNotifier.js';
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
  KlarItem,
  OpdItem,
  PegawaiItem,
  ProgramItem,
  TugasItem,
  UserRole,
} from './src/types/simKompetensi.js';
import {
  DOK_STANDAR,
  mergeConf,
  slugKeb,
  TUGAS_STANDAR,
} from './src/utils/calculations.js';

function parseCliPort(): number | null {
  for (let i = 0; i < process.argv.length; i++) {
    const arg = process.argv[i];
    let raw: string | undefined;
    if (arg === '--port' || arg === '-p') {
      raw = process.argv[i + 1];
    } else if (arg.startsWith('--port=')) {
      raw = arg.slice('--port='.length);
    }
    if (raw) {
      const n = Number(raw);
      if (Number.isFinite(n) && n > 0 && n !== 8080) return n;
    }
  }
  return null;
}

const IS_PRODUCTION = process.env.NODE_ENV === 'production';
const IS_HOSTED_PREVIEW = Boolean(process.env.DEFAULT_APP_PORT);
const HAS_PERSISTENT_DB = resolveDbDriver() !== 'memory';
const PORT =
  Number(process.env.DEFAULT_APP_PORT) ||
  parseCliPort() ||
  Number(process.env.PORT) ||
  3000;
const RAW_SESSION_SECRET = (process.env.SESSION_SECRET || '').trim();
if (!RAW_SESSION_SECRET && IS_PRODUCTION && HAS_PERSISTENT_DB && !IS_HOSTED_PREVIEW) {
  console.error(
    '[GALAT KONFIGURASI] Variabel lingkungan SESSION_SECRET wajib diisi dan tidak boleh kosong. ' +
      'Tetapkan SESSION_SECRET (minimal 32 karakter acak) di berkas .env atau Secrets lingkungan sebelum menjalankan server.'
  );
  process.exit(1);
}
if (!RAW_SESSION_SECRET && HAS_PERSISTENT_DB) {
  console.warn(
    '[PERINGATAN KONFIGURASI] SESSION_SECRET belum diisi. ' +
      'Menggunakan kunci acak sementara per proses; wajibkan pengisian SESSION_SECRET di .env untuk produksi.'
  );
}
const SESSION_SECRET = RAW_SESSION_SECRET || crypto.randomBytes(32).toString('hex');

const ADMIN_PASSCODE = (process.env.ADMIN_PASSCODE || '').trim();
const PRIVATE_REF_DIR = path.resolve(process.cwd(), 'private_assets', 'aistudio');
const UPLOADS_DIR = path.resolve(process.cwd(), 'data', 'uploads');

const LOGIN_MAX_ATTEMPTS = 5;
const LOGIN_WINDOW_MS = 15 * 60 * 1000; // 15 menit
const MIN_PASSWORD_LENGTH = 10;
const MAX_UPLOAD_BYTES = 1 * 1024 * 1024; // 1 MB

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

type AsyncRouteHandler = (req: AuthedRequest, res: Response, next: NextFunction) => Promise<unknown>;

function asyncHandler(fn: AsyncRouteHandler) {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req as AuthedRequest, res, next)).catch(next);
  };
}

let activeUploadsDir = UPLOADS_DIR;

function ensureUploadsDir(): string {
  try {
    if (!fs.existsSync(activeUploadsDir)) {
      fs.mkdirSync(activeUploadsDir, { recursive: true });
    }
    fs.accessSync(activeUploadsDir, fs.constants.W_OK);
    return activeUploadsDir;
  } catch {
    const fallbackDir = path.join(os.tmpdir(), 'sibako-uploads');
    if (!fs.existsSync(fallbackDir)) {
      fs.mkdirSync(fallbackDir, { recursive: true });
    }
    activeUploadsDir = fallbackDir;
    return activeUploadsDir;
  }
}

function safeEqualSecret(a: string, b: string): boolean {
  const digestA = crypto.createHash('sha256').update(a).digest();
  const digestB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

function generateTemporaryPassword(length = 12): string {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghjkmnpqrstuvwxyz';
  const digits = '23456789';
  const symbols = '!@#$%&*';
  const all = upper + lower + digits + symbols;
  const pick = (chars: string) => chars[crypto.randomInt(0, chars.length)];
  const chars = [pick(upper), pick(lower), pick(digits), pick(symbols)];
  while (chars.length < Math.max(12, length)) {
    chars.push(pick(all));
  }
  for (let i = chars.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    const tmp = chars[i];
    chars[i] = chars[j];
    chars[j] = tmp;
  }
  return chars.join('');
}

function signToken(uid: string): { token: string; jti: string; expiresAtIso: string } {
  const exp = Date.now() + 7 * 24 * 60 * 60 * 1000;
  const jti = crypto.randomBytes(16).toString('hex');
  const payload = Buffer.from(JSON.stringify({ uid, jti, exp })).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return {
    token: `${payload}.${sig}`,
    jti,
    expiresAtIso: new Date(exp).toISOString(),
  };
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

function getAllowedRegisterDomains(confMain: ConfItem): string[] {
  const raw =
    typeof confMain.allowedRegisterDomains === 'string' && confMain.allowedRegisterDomains.trim() !== ''
      ? confMain.allowedRegisterDomains
      : process.env.ALLOWED_REGISTER_DOMAINS || '';
  return parseAllowedDomains(raw);
}

function sanitizeEvidenceUrl(raw: unknown): { ok: true; url: string } | { ok: false; error: string } {
  const str = typeof raw === 'string' ? raw.trim() : '';
  if (!str) return { ok: true, url: '' };
  if (str.length > 1000) {
    return { ok: false, error: 'Tautan bukti maksimal 1.000 karakter.' };
  }
  try {
    const parsed = new URL(str);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return {
        ok: false,
        error: 'Tautan bukti wajib menggunakan protokol https:// atau http:// yang valid.',
      };
    }
    return { ok: true, url: parsed.toString() };
  } catch {
    return {
      ok: false,
      error: 'Format tautan bukti tidak valid. Masukkan URL lengkap (misalnya https://drive.google.com/...).',
    };
  }
}

function buildAllowedCorsOrigins(port: number): Set<string> {
  const origins = new Set<string>([
    `http://localhost:${port}`,
    `http://127.0.0.1:${port}`,
    `http://0.0.0.0:${port}`,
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

async function recordAudit(
  repo: DbRepository,
  actor: AkunItem,
  action: AuditLogItem['action'],
  collection: string,
  targetId: string,
  summary: string
): Promise<void> {
  await repo.addAudit(akunToCtx(actor), {
    id: makeId('aud'),
    timestamp: new Date().toISOString(),
    actorId: actor.id,
    actorName: actor.displayName || actor.email,
    actorRole: actor.role,
    action,
    collection,
    targetId,
    summary: summary.slice(0, 300),
  });
}

export async function createApp(options?: {
  repo?: DbRepository;
  port?: number;
  withVite?: boolean;
  deferVite?: boolean;
}) {
  let repo: DbRepository;
  if (options?.repo) {
    repo = options.repo;
    await repo.initialize();
  } else if (!IS_PRODUCTION || IS_HOSTED_PREVIEW) {
    try {
      repo = createDbRepository();
      await Promise.race([
        repo.initialize(),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('Batas waktu inisialisasi basis data (5 detik) terlampaui.')), 5000)
        ),
      ]);
    } catch (dbErr) {
      const msg = dbErr instanceof Error ? dbErr.message : String(dbErr);
      console.warn(
        `[PERINGATAN DB] Inisialisasi basis data gagal pada mode pengembangan/pratinjau (${msg}). ` +
          'Beralih ke penyimpanan memory sementara agar aplikasi tetap berjalan.'
      );
      repo = createDbRepository('memory');
      await repo.initialize();
    }
  } else {
    repo = createDbRepository();
    await repo.initialize();
  }
  ensureUploadsDir();

  const effectivePort = options?.port ?? PORT;
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  const allowedCorsOrigins = buildAllowedCorsOrigins(effectivePort);

  const distDir = path.resolve(process.cwd(), 'dist');
  const distIndex = path.resolve(distDir, 'index.html');
  const useVite = options?.withVite ?? (process.env.NODE_ENV !== 'production' || !fs.existsSync(distIndex));
  const isHostedPreview = IS_HOSTED_PREVIEW || process.env.DISABLE_CSP === 'true';
  const relaxFrameHeaders = useVite || isHostedPreview;

  app.use(
    helmet({
      crossOriginEmbedderPolicy: false,
      crossOriginOpenerPolicy: relaxFrameHeaders ? false : { policy: 'same-origin' },
      crossOriginResourcePolicy: relaxFrameHeaders ? false : { policy: 'same-origin' },
      xFrameOptions: false,
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: useVite
            ? ["'self'", "'unsafe-inline'", "'unsafe-eval'"]
            : ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
          fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
          imgSrc: ["'self'", 'data:', 'blob:'],
          connectSrc: useVite ? ["'self'", 'ws:', 'wss:'] : ["'self'"],
          objectSrc: ["'none'"],
          baseUri: ["'self'"],
          formAction: ["'self'"],
          frameAncestors: relaxFrameHeaders ? null : ["'self'"],
          upgradeInsecureRequests: relaxFrameHeaders ? null : [],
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
        const forwardedHost = String(req.headers['x-forwarded-host'] || '').split(',')[0].trim();
        const hostMatches =
          (reqHost && parsedOrigin.host === reqHost) ||
          (forwardedHost && parsedOrigin.host === forwardedHost);
        if (
          hostMatches &&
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

  app.use(express.json({ limit: '4mb' }));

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

  const MUST_CHANGE_PASS_EXEMPT = new Set([
    '/api/auth/me',
    '/api/auth/change-password',
    '/api/auth/logout',
    '/api/auth/config',
    '/api/health',
  ]);

  const requireAuth = asyncHandler(async (req, res, next) => {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!token) {
      return res.status(401).json({ error: 'Sesi tidak ditemukan. Silakan masuk terlebih dahulu.' });
    }
    const tokenInfo = verifyToken(token);
    if (!tokenInfo) {
      return res.status(401).json({ error: 'Sesi kedaluwarsa atau tidak valid. Silakan masuk ulang.' });
    }
    await repo.pruneExpiredSessions();
    if (await repo.isSessionRevoked(tokenInfo.jti)) {
      return res.status(401).json({ error: 'Sesi telah diakhiri (keluar). Silakan masuk ulang.' });
    }
    const akun = await repo.findAkunById(tokenInfo.uid);
    if (!akun) {
      return res.status(401).json({ error: 'Akun pengguna tidak terdaftar.' });
    }
    if (akun.mustChangePassword && !MUST_CHANGE_PASS_EXEMPT.has(req.path)) {
      return res.status(403).json({
        error: 'Anda wajib mengganti kata sandi sementara sebelum mengakses fitur aplikasi.',
        code: 'MUST_CHANGE_PASSWORD',
      });
    }
    req.akun = akun;
    req.tokenInfo = tokenInfo;
    next();
  });

  // --- HEALTH CHECK (KEEP-ALIVE PUBLIK) ---
  app.get(
    '/api/health',
    asyncHandler(async (_req, res) => {
      try {
        const result = await repo.pingHealth();
        res.json({ ok: result.ok, driver: repo.driver, serverTime: result.serverTime });
      } catch (err) {
        console.error('[HEALTH] Pemeriksaan kesehatan basis data gagal:', err);
        res.status(503).json({ ok: false, error: 'Basis data tidak dapat dijangkau.' });
      }
    })
  );

  // --- AUTH ENDPOINTS ---
  app.get(
    '/api/auth/config',
    asyncHandler(async (_req, res) => {
      const confMain = await repo.getConf(systemAuthCtx());
      const allowedDomains = getAllowedRegisterDomains(confMain);
      const payload: AuthPublicConfig = {
        selfRegistrationOpen: allowedDomains.length > 0,
        allowedDomains,
        adminPasscodeEnabled: Boolean(ADMIN_PASSCODE),
      };
      res.json(payload);
    })
  );

  app.post(
    '/api/auth/login',
    asyncHandler(async (req, res) => {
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

      const cred = await repo.findCredentialByEmail(email);
      if (!cred || !verifyPassword(password, cred.passwordHash, cred.salt)) {
        recordFailedLogin(email, clientIp, now);
        return res.status(401).json({ error: 'Email atau kata sandi tidak sesuai.' });
      }

      const akun: AkunItem = {
        id: cred.id,
        email: cred.email,
        displayName: cred.displayName,
        role: cred.role,
        opd: cred.opd,
        nip: cred.nip,
        mustChangePassword: Boolean(cred.mustChangePassword),
        createdAt: cred.createdAt,
      };

      failedLoginsByEmail.delete(email);
      await repo.pruneExpiredSessions();
      const signed = signToken(akun.id);
      await repo.createSession(signed.jti, akun.id, signed.expiresAtIso, clientIp);
      await recordAudit(repo, akun, 'AUTH', 'akun', akun.id, 'Pengguna masuk ke sistem.');
      res.json({ token: signed.token, user: akun });
    })
  );

  app.post(
    '/api/auth/register',
    asyncHandler(async (req, res) => {
      const confMain = await repo.getConf(systemAuthCtx());
      const allowedDomains = getAllowedRegisterDomains(confMain);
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
      if (await repo.findCredentialByEmail(email)) {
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
      const created = await repo.createAkunWithCredential(
        {
          id: uid,
          email,
          displayName,
          role,
          opd: '',
          nip: '',
          createdAt: new Date().toISOString(),
        },
        { uid, email, passwordHash: hash, salt }
      );
      const signed = signToken(uid);
      await repo.createSession(signed.jti, uid, signed.expiresAtIso, getClientIp(req));
      await recordAudit(repo, created, 'AUTH', 'akun', uid, `Pendaftaran akun baru dengan peran ${role}.`);
      res.status(201).json({ token: signed.token, user: created });
    })
  );

  app.post(
    '/api/auth/logout',
    requireAuth,
    asyncHandler(async (req, res) => {
      const akun = req.akun!;
      const tokenInfo = req.tokenInfo!;
      await repo.pruneExpiredSessions();
      await repo.revokeSession(tokenInfo.jti, akun.id, new Date(tokenInfo.exp).toISOString());
      await recordAudit(repo, akun, 'AUTH', 'akun', akun.id, 'Pengguna keluar dan token sesi dicabut di server.');
      res.json({ ok: true });
    })
  );

  app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
    res.json({ user: req.akun });
  });

  app.post(
    '/api/auth/change-password',
    requireAuth,
    asyncHandler(async (req, res) => {
      const akun = req.akun!;
      const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
      const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

      if (!currentPassword || !newPassword) {
        return res.status(400).json({ error: 'Kata sandi saat ini dan kata sandi baru wajib diisi.' });
      }
      if (newPassword.length < MIN_PASSWORD_LENGTH) {
        return res.status(400).json({ error: `Kata sandi baru minimal ${MIN_PASSWORD_LENGTH} karakter.` });
      }
      if (newPassword === currentPassword) {
        return res.status(400).json({ error: 'Kata sandi baru tidak boleh sama dengan kata sandi saat ini.' });
      }

      const cred = await repo.findCredentialByEmail(akun.email);
      if (!cred || !verifyPassword(currentPassword, cred.passwordHash, cred.salt)) {
        return res.status(400).json({ error: 'Kata sandi saat ini tidak sesuai.' });
      }

      const { hash, salt } = hashPassword(newPassword);
      const updated = await repo.updatePassword(akun.id, hash, salt, false);
      await repo.revokeAllUserSessions(akun.id, req.tokenInfo?.jti);
      await recordAudit(repo, akun, 'AUTH', 'akun', akun.id, 'Pengguna mengganti kata sandi akun.');
      res.json({ user: updated || { ...akun, mustChangePassword: false } });
    })
  );

  // Pembuatan akun baru oleh Admin BKPSDM
  app.post(
    '/api/admin/akun',
    requireAuth,
    asyncHandler(async (req, res) => {
      const actor = req.akun!;
      if (actor.role !== 'admin') {
        return res.status(403).json({ error: 'Hanya Admin BKPSDM yang dapat membuat akun pengguna.' });
      }
      const email = safeStr(req.body?.email, 160).toLowerCase();
      const displayName = safeStr(req.body?.displayName, 160);
      const rawPassword = typeof req.body?.password === 'string' ? req.body.password : '';
      const wantsTemp = req.body?.generateTempPassword === true || rawPassword === '';
      const passwordToUse = wantsTemp ? generateTemporaryPassword() : rawPassword;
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
      if (!wantsTemp && passwordToUse.length < MIN_PASSWORD_LENGTH) {
        return res.status(400).json({ error: `Kata sandi minimal ${MIN_PASSWORD_LENGTH} karakter.` });
      }
      if (role === 'opd' && !opd) {
        return res.status(400).json({ error: 'OPD wajib dipilih untuk peran Admin OPD.' });
      }
      if (role === 'asn' && !nip) {
        return res.status(400).json({ error: 'NIP wajib diisi untuk peran Pegawai ASN.' });
      }
      if (await repo.findCredentialByEmail(email)) {
        return res.status(409).json({ error: 'Email tersebut sudah terdaftar.' });
      }

      const uid = makeId('u');
      const { hash, salt } = hashPassword(passwordToUse);
      const akun = await repo.createAkunWithCredential(
        {
          id: uid,
          email,
          displayName,
          role,
          opd,
          nip,
          mustChangePassword: wantsTemp,
          createdAt: new Date().toISOString(),
        },
        { uid, email, passwordHash: hash, salt }
      );
      await recordAudit(repo, actor, 'CREATE', 'akun', uid, `Admin membuat akun ${email} (${role}).`);
      res.status(201).json(wantsTemp ? { ...akun, tempPassword: passwordToUse } : akun);
    })
  );

  // Impor massal akun Pegawai ASN dari .xlsx (dicocokkan berdasarkan NIP)
  app.post(
    '/api/admin/akun/import',
    requireAuth,
    asyncHandler(async (req, res) => {
      const actor = req.akun!;
      if (actor.role !== 'admin') {
        return res.status(403).json({ error: 'Hanya Admin BKPSDM yang dapat mengimpor akun Pegawai ASN.' });
      }
      const rawRows = Array.isArray(req.body?.rows) ? (req.body.rows as Array<Record<string, unknown>>) : [];
      if (rawRows.length === 0) {
        return res.status(400).json({ error: 'Tidak ada baris akun yang dikirim.' });
      }
      if (rawRows.length > 3000) {
        return res.status(400).json({ error: 'Maksimum 3.000 baris per impor akun.' });
      }

      const ctx = akunToCtx(actor);
      const [allPegawai, allAkun] = await Promise.all([
        repo.listCollection(ctx, 'pegawai') as unknown as Promise<PegawaiItem[]>,
        repo.listCollection(ctx, 'akun') as unknown as Promise<AkunItem[]>,
      ]);

      const pegawaiByNip = new Map<string, PegawaiItem>();
      for (const p of allPegawai) {
        if (p.nip) pegawaiByNip.set(String(p.nip).trim(), p);
      }
      const existingEmails = new Set(allAkun.map((a) => a.email.toLowerCase()));
      const existingAsnNips = new Set(
        allAkun.filter((a) => a.role === 'asn' && a.nip).map((a) => String(a.nip).trim())
      );

      let inserted = 0;
      let skipped = 0;
      const errors: string[] = [];
      const createdAccounts: Array<{
        id: string;
        nip: string;
        nama: string;
        email: string;
        opd: string;
        tempPassword: string;
      }> = [];

      for (let i = 0; i < rawRows.length; i++) {
        const row = rawRows[i];
        const nip = safeStr(row?.nip, 30).replace(/[\s']/g, '');
        const email = safeStr(row?.email, 160).toLowerCase();

        if (!nip || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          skipped += 1;
          errors.push(`Baris ${i + 1}: NIP kosong atau format email "${email}" tidak valid.`);
          continue;
        }
        const peg = pegawaiByNip.get(nip);
        if (!peg) {
          skipped += 1;
          errors.push(`Baris ${i + 1}: NIP ${nip} tidak ditemukan di data pegawai.`);
          continue;
        }
        if (existingEmails.has(email)) {
          skipped += 1;
          errors.push(`Baris ${i + 1}: Email ${email} sudah terdaftar.`);
          continue;
        }
        if (existingAsnNips.has(nip)) {
          skipped += 1;
          errors.push(`Baris ${i + 1}: Pegawai NIP ${nip} sudah memiliki akun ASN.`);
          continue;
        }

        const uid = makeId('u');
        const tempPassword = generateTemporaryPassword();
        const { hash, salt } = hashPassword(tempPassword);
        const displayName = peg.nama || safeStr(row?.nama, 160) || nip;
        await repo.createAkunWithCredential(
          {
            id: uid,
            email,
            displayName,
            role: 'asn',
            opd: peg.opd,
            nip: peg.nip,
            mustChangePassword: true,
            createdAt: new Date().toISOString(),
          },
          { uid, email, passwordHash: hash, salt }
        );

        existingEmails.add(email);
        existingAsnNips.add(nip);
        inserted += 1;
        createdAccounts.push({
          id: uid,
          nip: peg.nip,
          nama: displayName,
          email,
          opd: peg.opd,
          tempPassword,
        });
      }

      await recordAudit(
        repo,
        actor,
        'IMPORT',
        'akun',
        'batch',
        `Impor akun ASN: ${inserted} dibuat, ${skipped} dilewati.`
      );
      res.json({ inserted, skipped, errors, createdAccounts });
    })
  );

  // Atur ulang kata sandi pengguna oleh Admin BKPSDM
  app.post(
    '/api/admin/akun/:id/reset-password',
    requireAuth,
    asyncHandler(async (req, res) => {
      const actor = req.akun!;
      if (actor.role !== 'admin') {
        return res.status(403).json({ error: 'Hanya Admin BKPSDM yang dapat mengatur ulang kata sandi.' });
      }
      const targetId = safeStr(req.params.id, 80);
      const target = await repo.findAkunById(targetId);
      if (!target) {
        return res.status(404).json({ error: 'Akun pengguna tidak ditemukan.' });
      }

      const tempPassword = generateTemporaryPassword();
      const { hash, salt } = hashPassword(tempPassword);
      const updated = await repo.updatePassword(targetId, hash, salt, true);
      await repo.revokeAllUserSessions(
        targetId,
        targetId === actor.id ? req.tokenInfo?.jti : undefined
      );
      await recordAudit(
        repo,
        actor,
        'AUTH',
        'akun',
        targetId,
        `Admin mengatur ulang kata sandi sementara untuk ${target.email}.`
      );
      res.json({ user: updated || { ...target, mustChangePassword: true }, tempPassword });
    })
  );

  // --- SCOPED DATA BOOTSTRAP ---
  app.get(
    '/api/data',
    requireAuth,
    asyncHandler(async (req, res) => {
      const scoped = await repo.getScopedDataset(req.akun!);
      res.json(scoped);
    })
  );

  // --- SERVER-SIDE PAGINATION & SEARCH ENDPOINTS ---
  app.get(
    '/api/pegawai/lookup',
    requireAuth,
    asyncHandler(async (req, res) => {
      const akun = req.akun!;
      if (akun.role === 'belum') {
        return res.status(403).json({ error: 'Akun Anda belum memiliki peran.' });
      }
      const ctx = akunToCtx(akun);
      const search = safeStr(String(req.query.search || ''), 100);
      const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 50));
      const opd =
        akun.role === 'opd'
          ? akun.opd || '__none__'
          : akun.role === 'asn'
          ? ''
          : safeStr(String(req.query.opd || ''), 200);
      const nip = akun.role === 'asn' ? akun.nip || '__none__' : '';
      const rows = await repo.lookupPegawai(ctx, { opd, nip, search, limit });
      res.json(rows);
    })
  );

  app.get(
    '/api/pegawai',
    requireAuth,
    asyncHandler(async (req, res) => {
      const akun = req.akun!;
      if (akun.role === 'belum') {
        return res.status(403).json({ error: 'Akun Anda belum memiliki peran.' });
      }
      const ctx = akunToCtx(akun);
      const result = await repo.listPegawaiPaged(ctx, {
        opd:
          akun.role === 'opd'
            ? akun.opd || '__none__'
            : akun.role === 'asn'
            ? ''
            : safeStr(String(req.query.opd || ''), 200),
        nip: akun.role === 'asn' ? akun.nip || '__none__' : safeStr(String(req.query.nip || ''), 30),
        status: safeStr(String(req.query.status || ''), 20),
        search: safeStr(String(req.query.search || ''), 100),
        page: Number(req.query.page) || 1,
        pageSize: Number(req.query.pageSize) || 50,
      });
      res.json(result);
    })
  );

  app.get(
    '/api/profil',
    requireAuth,
    asyncHandler(async (req, res) => {
      const akun = req.akun!;
      if (akun.role === 'belum' || akun.role === 'asn') {
        return res.status(403).json({ error: 'Peran Anda tidak berwenang melihat profil kesenjangan.' });
      }
      const ctx = akunToCtx(akun);
      const result = await repo.listProfilPaged(ctx, {
        opd: akun.role === 'opd' ? akun.opd || '__none__' : safeStr(String(req.query.opd || ''), 200),
        search: safeStr(String(req.query.search || ''), 100),
        page: Number(req.query.page) || 1,
        pageSize: Number(req.query.pageSize) || 50,
      });
      res.json(result);
    })
  );

  app.get(
    '/api/idp',
    requireAuth,
    asyncHandler(async (req, res) => {
      const akun = req.akun!;
      if (akun.role === 'belum') {
        return res.status(403).json({ error: 'Akun Anda belum memiliki peran.' });
      }
      const ctx = akunToCtx(akun);
      const result = await repo.listIdpPaged(ctx, {
        opd:
          akun.role === 'opd'
            ? akun.opd || '__none__'
            : akun.role === 'asn'
            ? ''
            : safeStr(String(req.query.opd || ''), 200),
        nip: akun.role === 'asn' ? akun.nip || '__none__' : '',
        level: safeStr(String(req.query.level || ''), 40),
        search: safeStr(String(req.query.search || ''), 100),
        page: Number(req.query.page) || 1,
        pageSize: Number(req.query.pageSize) || 50,
      });
      res.json(result);
    })
  );

  // --- COLLECTION READ ---
  app.get(
    '/api/col/:col',
    requireAuth,
    asyncHandler(async (req, res) => {
      const col = req.params.col as CollectionName;
      if (!ALLOWED_COLS.includes(col)) {
        return res.status(404).json({ error: 'Koleksi tidak dikenal.' });
      }
      const akun = req.akun!;
      if (akun.role === 'belum') {
        return res.status(403).json({ error: 'Akun Anda belum memiliki peran.' });
      }
      if (akun.role === 'asn' && !['pegawai', 'idp', 'tugas', 'conf'].includes(col)) {
        return res.status(403).json({ error: 'Akses ditolak: Pegawai ASN tidak diizinkan membaca koleksi ini.' });
      }
      if (akun.role !== 'admin' && col === 'akun') {
        return res.status(403).json({ error: 'Akses ditolak: hanya Admin BKPSDM yang dapat melihat daftar akun.' });
      }
      const rows = await repo.listCollection(akunToCtx(akun), col);
      res.json(rows);
    })
  );

  app.get(
    '/api/col/:col/:id',
    requireAuth,
    asyncHandler(async (req, res) => {
      const col = req.params.col as CollectionName;
      if (!ALLOWED_COLS.includes(col)) {
        return res.status(404).json({ error: 'Koleksi tidak dikenal.' });
      }
      const akun = req.akun!;
      const row = await repo.findById(akunToCtx(akun), col, req.params.id);
      if (!row) {
        return res.status(404).json({ error: 'Data tidak ditemukan.' });
      }
      if (!canReadColRow(akun.role, akun, col, row)) {
        return res.status(403).json({ error: 'Akses ditolak untuk membaca data ini.' });
      }
      res.json(row);
    })
  );

  // --- COLLECTION CREATE ---
  app.post(
    '/api/col/:col',
    requireAuth,
    asyncHandler(async (req, res) => {
      const col = req.params.col as CollectionName;
      if (!ALLOWED_COLS.includes(col)) {
        return res.status(404).json({ error: 'Koleksi tidak dikenal.' });
      }
      const akun = req.akun!;
      const role = akun.role;
      const ctx = akunToCtx(akun);
      const body = (req.body || {}) as Record<string, unknown>;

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

      if (col === 'opd') {
        const nama = safeStr(body.nama, 200);
        if (!nama) return res.status(400).json({ error: 'Nama OPD wajib diisi.' });
        const existingOpds = await repo.listCollection(ctx, 'opd');
        if (existingOpds.some((o) => String(o.nama || '').toLowerCase() === nama.toLowerCase())) {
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
          demo: false,
        };
        const saved = await repo.upsertItem(ctx, 'opd', row as unknown as Record<string, unknown>);
        await recordAudit(repo, akun, 'CREATE', col, row.id, `Menambah OPD ${row.nama}.`);
        return res.status(201).json(saved);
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
        const dup = await repo.findPegawaiByNip(ctx, nip);
        if (dup) {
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
          demo: false,
        };
        const saved = await repo.upsertItem(ctx, 'pegawai', row as unknown as Record<string, unknown>);
        await recordAudit(repo, akun, 'CREATE', col, row.id, `Menambah pegawai pada ${row.opd}.`);
        return res.status(201).json(saved);
      }

      if (col === 'profil') {
        const pegawaiId = safeStr(body.pegawaiId, 60);
        const pg = (await repo.findById(ctx, 'pegawai', pegawaiId)) as PegawaiItem | null;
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
          skorK: body.skorK ? clampNum(body.skorK, 1, 3, 1) : '',
          skorKinerja: body.skorKinerja ? clampNum(body.skorKinerja, 1, 3, 1) : '',
          level: (body.level as string) || 'Operasional',
          catatan: safeStr(body.catatan, 500),
          demo: false,
        };
        const saved = await repo.upsertItem(ctx, 'profil', row);
        await recordAudit(repo, akun, 'CREATE', col, row.id, `Menambah profil kebutuhan "${kebutuhan}" (${pg.opd}).`);
        return res.status(201).json(saved);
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
          demo: false,
        };
        const saved = await repo.upsertItem(ctx, 'klar', row);
        await recordAudit(repo, akun, 'CREATE', col, row.id, `Menambah log klarifikasi untuk ${opd}.`);
        return res.status(201).json(saved);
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
          demo: false,
        };
        const saved = await repo.upsertItem(ctx, 'kebprio', item as unknown as Record<string, unknown>);
        await recordAudit(
          repo,
          akun,
          'UPDATE',
          col,
          id,
          `Menetapkan prioritas final "${kebutuhan}" -> ${item.final || 'Saran'}.`
        );
        return res.status(201).json(saved);
      }

      if (col === 'idp') {
        let pg: PegawaiItem | null = null;
        if (role === 'asn') {
          if (!akun.nip) return res.status(403).json({ error: 'NIP akun Anda belum dikaitkan oleh Admin.' });
          pg = await repo.findPegawaiByNip(ctx, akun.nip);
          if (!pg) return res.status(400).json({ error: 'Data pegawai untuk NIP Anda belum ada di sistem.' });
        } else {
          pg = (await repo.findById(ctx, 'pegawai', safeStr(body.pegawaiId, 60))) as PegawaiItem | null;
          if (!pg) return res.status(400).json({ error: 'Pegawai tidak ditemukan.' });
        }
        const kompetensi = safeStr(body.kompetensi, 240);
        if (!kompetensi) return res.status(400).json({ error: 'Kompetensi yang dikembangkan wajib diisi.' });

        const urlCheck = sanitizeEvidenceUrl(body.tautanBukti);
        if (!urlCheck.ok) {
          return res.status(400).json({ error: urlCheck.error });
        }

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
          tautanBukti: urlCheck.url,
          keteranganBukti: safeStr(body.keteranganBukti, 400),
          demo: false,
        };
        const saved = await repo.upsertItem(ctx, 'idp', row as unknown as Record<string, unknown>);
        await recordAudit(repo, akun, 'CREATE', col, row.id, `Menambah rencana IDP "${kompetensi}".`);
        return res.status(201).json(saved);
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
          demo: false,
        };
        const saved = await repo.upsertItem(ctx, 'program', row as unknown as Record<string, unknown>);
        await recordAudit(repo, akun, 'CREATE', col, row.id, `Menambah program HCDP "${kebutuhan}".`);
        return res.status(201).json(saved);
      }

      if (col === 'f9') {
        const pg = (await repo.findById(ctx, 'pegawai', safeStr(body.pegawaiId, 60))) as PegawaiItem | null;
        if (!pg) return res.status(400).json({ error: 'Pegawai tidak ditemukan.' });
        const row = {
          id: makeId('d'),
          pegawaiId: pg.id,
          nama: pg.nama,
          nip: pg.nip,
          opd: pg.opd,
          program: safeStr(body.program, 240),
          model: safeStr(body.model, 60) || 'Kirkpatrick',
          l1: clampNum(body.l1, 1, 4, 3),
          l2: clampNum(body.l2, 1, 4, 3),
          l3: clampNum(body.l3, 1, 4, 3),
          l4: clampNum(body.l4, 1, 4, 3),
          bukti: safeStr(body.bukti, 500),
          persepsi: safeStr(body.persepsi, 40) || 'Meningkat',
          tindak: safeStr(body.tindak, 500),
          demo: false,
        };
        const saved = await repo.upsertItem(ctx, 'f9', row);
        await recordAudit(repo, akun, 'CREATE', col, row.id, `Menambah evaluasi dampak F9 pada program "${row.program}".`);
        return res.status(201).json(saved);
      }

      if (col === 'dok') {
        const nama = safeStr(body.nama, 240);
        if (!nama) return res.status(400).json({ error: 'Nama dokumen wajib diisi.' });
        const urlCheck = sanitizeEvidenceUrl(body.tautanBukti);
        if (!urlCheck.ok) {
          return res.status(400).json({ error: urlCheck.error });
        }
        const row: DokItem = {
          id: makeId('d'),
          nama,
          jenis: safeStr(body.jenis, 60) || 'Dokumen',
          status: safeStr(body.status, 40) || 'Belum',
          nomor: safeStr(body.nomor, 120),
          tanggal: safeStr(body.tanggal, 20),
          catatan: safeStr(body.catatan, 600),
          tautanBukti: urlCheck.url,
          keteranganBukti: safeStr(body.keteranganBukti, 400),
          demo: false,
        };
        const saved = await repo.upsertItem(ctx, 'dok', row as unknown as Record<string, unknown>);
        await recordAudit(repo, akun, 'CREATE', col, row.id, `Menambah dokumen "${nama}".`);
        return res.status(201).json(saved);
      }

      if (col === 'akun') {
        return res.status(400).json({ error: 'Gunakan /api/admin/akun untuk membuat akun baru oleh Admin.' });
      }

      const id = safeStr(body.id, 80) || makeId(col.slice(0, 2));
      const newRow = { ...body, id, demo: false };
      const saved = await repo.upsertItem(ctx, col, newRow);
      await recordAudit(repo, akun, 'CREATE', col, id, `Menambah data pada koleksi ${col}.`);
      res.status(201).json(saved);
    })
  );

  // --- COLLECTION UPDATE ---
  app.put(
    '/api/col/:col/:id',
    requireAuth,
    asyncHandler(async (req, res) => {
      const col = req.params.col as CollectionName;
      if (!ALLOWED_COLS.includes(col)) {
        return res.status(404).json({ error: 'Koleksi tidak dikenal.' });
      }
      const akun = req.akun!;
      const role = akun.role;
      const ctx = akunToCtx(akun);
      const body = (req.body || {}) as Record<string, unknown>;
      const id = req.params.id;

      if (role === 'belum') {
        return res.status(403).json({ error: 'Akun Anda belum memiliki peran.' });
      }

      if (col === 'conf') {
        if (role !== 'admin') {
          return res.status(403).json({ error: 'Hanya Admin BKPSDM yang dapat mengubah pengaturan sistem.' });
        }
        const curConf = await repo.getConf(ctx);
        const nextConf = mergeConf({ ...curConf, ...body });
        if (typeof nextConf.allowedRegisterDomains === 'string') {
          nextConf.allowedRegisterDomains = parseAllowedDomains(nextConf.allowedRegisterDomains).join(', ');
        }
        const saved = await repo.upsertConf(ctx, nextConf);
        await recordAudit(repo, akun, 'UPDATE', 'conf', 'main', 'Memperbarui pengaturan dan parameter aturan hitung.');
        return res.json(saved);
      }

      if (col === 'kebprio') {
        if (role !== 'admin' && role !== 'pimpinan') {
          return res.status(403).json({ error: 'Hanya Admin BKPSDM atau Pimpinan yang dapat menetapkan prioritas.' });
        }
        const kebutuhan = safeStr(body.kebutuhan, 240);
        const slug = id || slugKeb(kebutuhan);
        const existingKp = (await repo.findById(ctx, 'kebprio', slug)) as KebPrioItem | null;
        const updated: KebPrioItem = {
          id: slug,
          kebutuhan: kebutuhan || existingKp?.kebutuhan || slug,
          final: (body.final as KebPrioItem['final']) ?? existingKp?.final ?? '',
          level: (body.level as KebPrioItem['level']) ?? existingKp?.level ?? '',
          demo: existingKp?.demo ?? false,
        };
        const saved = await repo.upsertItem(ctx, 'kebprio', updated as unknown as Record<string, unknown>);
        await recordAudit(repo, akun, 'UPDATE', 'kebprio', slug, `Memperbarui prioritas final "${updated.kebutuhan}".`);
        return res.json(saved);
      }

      const existing = await repo.findById(ctx, col, id);
      if (!existing) {
        return res.status(404).json({ error: 'Data tidak ditemukan.' });
      }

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
          const saved = await repo.upsertItem(ctx, col, updated);
          await recordAudit(repo, akun, 'UPDATE', col, id, `Memperbarui kelengkapan OPD ${akun.opd}.`);
          return res.json(saved);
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
        if (body.tautanBukti !== undefined) {
          const urlCheck = sanitizeEvidenceUrl(body.tautanBukti);
          if (!urlCheck.ok) return res.status(400).json({ error: urlCheck.error });
          body.tautanBukti = urlCheck.url;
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
        const saved = await repo.upsertItem(ctx, 'idp', updated);
        await recordAudit(repo, akun, 'UPDATE', 'idp', id, 'Pegawai memperbarui rencana/realisasi IDP miliknya.');
        return res.json(saved);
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
        const saved = await repo.upsertItem(ctx, 'program', updated);
        await recordAudit(repo, akun, 'UPDATE', 'program', id, `Pimpinan memperbarui status program "${existing.kebutuhan}".`);
        return res.json(saved);
      }

      if ((col === 'idp' || col === 'dok') && body.tautanBukti !== undefined) {
        const urlCheck = sanitizeEvidenceUrl(body.tautanBukti);
        if (!urlCheck.ok) return res.status(400).json({ error: urlCheck.error });
        body.tautanBukti = urlCheck.url;
      }

      let nextRow: Record<string, unknown> = { ...existing, ...body, id: existing.id };
      if (col === 'profil' || col === 'idp' || col === 'f9') {
        const pid = safeStr(nextRow.pegawaiId, 60);
        const pg = (await repo.findById(ctx, 'pegawai', pid)) as PegawaiItem | null;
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

      const saved = await repo.upsertItem(ctx, col, nextRow);
      await recordAudit(repo, akun, 'UPDATE', col, id, `Memperbarui data pada ${col} (${id}).`);
      res.json(saved);
    })
  );

  // --- COLLECTION DELETE ---
  app.delete(
    '/api/col/:col/:id',
    requireAuth,
    asyncHandler(async (req, res) => {
      const col = req.params.col as CollectionName;
      if (!ALLOWED_COLS.includes(col)) {
        return res.status(404).json({ error: 'Koleksi tidak dikenal.' });
      }
      const akun = req.akun!;
      const role = akun.role;
      const ctx = akunToCtx(akun);
      const id = req.params.id;
      const target = await repo.findById(ctx, col, id);
      if (!target) {
        return res.status(404).json({ error: 'Data tidak ditemukan.' });
      }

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

      await repo.deleteItem(ctx, col, id);
      await recordAudit(repo, akun, 'DELETE', col, id, `Menghapus data pada ${col} (${id}).`);
      res.json({ ok: true });
    })
  );

  // --- BATCH IMPORT PEGAWAI (.xlsx) ---
  app.post(
    '/api/import/pegawai',
    requireAuth,
    asyncHandler(async (req, res) => {
      const akun = req.akun!;
      if (akun.role !== 'admin' && akun.role !== 'opd') {
        return res.status(403).json({ error: 'Hanya Admin BKPSDM atau Admin OPD yang dapat mengimpor pegawai.' });
      }
      if (akun.role === 'opd' && !akun.opd) {
        return res.status(403).json({ error: 'OPD pada akun Admin OPD Anda belum diatur.' });
      }
      const rows = Array.isArray(req.body?.rows) ? (req.body.rows as Array<Record<string, unknown>>) : [];
      const addNewOpds = Boolean(req.body?.addNewOpds) && akun.role === 'admin';
      const newOpds = Array.isArray(req.body?.newOpds) ? (req.body.newOpds as string[]) : [];

      if (rows.length > 3000) {
        return res.status(400).json({ error: 'Maksimum 3.000 baris per impor.' });
      }

      const ctx = akunToCtx(akun);
      let opdAdded = 0;
      if (addNewOpds && newOpds.length > 0) {
        const cleanOpds = Array.from(
          new Set(newOpds.map((n) => safeStr(n, 200)).filter(Boolean))
        ).map((nama) => ({
          id: makeId('o'),
          nama,
          catatan: 'Ditambahkan otomatis saat impor pegawai',
        }));
        opdAdded = await repo.ensureOpdBatch(ctx, cleanOpds);
      }

      const preparedRows: PegawaiImportInputRow[] = rows.map((r) => ({
        id: makeId('g'),
        nama: safeStr(r.nama, 200),
        nip: safeStr(r.nip, 30).replace(/[\s']/g, ''),
        opd: safeStr(r.opd, 200),
        status: r.status === 'PPPK' ? 'PPPK' : 'PNS',
        jabatan: safeStr(r.jabatan, 160),
        pendidikan: safeStr(r.pendidikan, 80),
        jpLalu:
          r.jpLalu !== undefined && r.jpLalu !== ''
            ? clampNum(r.jpLalu, 0, 1000, 0)
            : '',
      }));

      const result = await repo.importPegawaiBatch(
        ctx,
        preparedRows,
        akun.role === 'opd' ? akun.opd : undefined
      );

      await recordAudit(
        repo,
        akun,
        'IMPORT',
        'pegawai',
        'batch',
        `Impor pegawai: ${result.inserted} baru, ${result.updated} diperbarui, ${result.skipped} dilewati, ${opdAdded} OPD ditambahkan.`
      );
      res.json({ ...result, opdAdded });
    })
  );

  // --- SPECIAL ADMIN ACTIONS ---
  app.post(
    '/api/actions/generate-programs',
    requireAuth,
    asyncHandler(async (req, res) => {
      const akun = req.akun!;
      if (akun.role !== 'admin') {
        return res.status(403).json({ error: 'Hanya Admin BKPSDM yang dapat membuat program otomatis.' });
      }
      const ctx = akunToCtx(akun);
      const [f3, existingPrograms] = await Promise.all([
        repo.getF3Summary(ctx),
        repo.listCollection(ctx, 'program') as unknown as Promise<ProgramItem[]>,
      ]);
      const missing = f3.rows.filter(
        (r) => (r.final || r.saran) === 'Tinggi' && !existingPrograms.some((p) => p.kebutuhan === r.kebutuhan)
      );
      for (const r of missing) {
        const prog: ProgramItem = {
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
          demo: false,
        };
        await repo.upsertItem(ctx, 'program', prog as unknown as Record<string, unknown>);
      }
      await recordAudit(
        repo,
        akun,
        'CREATE',
        'program',
        'auto-gen',
        `Membuat ${missing.length} program HCDP otomatis dari prioritas Tinggi.`
      );
      res.json({ created: missing.length });
    })
  );

  app.post(
    '/api/actions/seed-std/:col',
    requireAuth,
    asyncHandler(async (req, res) => {
      const akun = req.akun!;
      if (akun.role !== 'admin') {
        return res.status(403).json({ error: 'Hanya Admin BKPSDM yang dapat membuat daftar standar.' });
      }
      const ctx = akunToCtx(akun);
      const col = req.params.col;
      if (col === 'tugas') {
        for (const item of TUGAS_STANDAR) {
          await repo.upsertItem(ctx, 'tugas', { id: makeId('t'), ...item, demo: false });
        }
        await recordAudit(repo, akun, 'CREATE', 'tugas', 'std', 'Membuat 12 tahapan jadwal kerja mundur standar.');
        return res.json({ created: TUGAS_STANDAR.length });
      }
      if (col === 'dok') {
        for (const item of DOK_STANDAR) {
          await repo.upsertItem(ctx, 'dok', { id: makeId('d'), ...item, demo: false });
        }
        await recordAudit(repo, akun, 'CREATE', 'dok', 'std', 'Membuat 8 pelacak dokumen standar.');
        return res.json({ created: DOK_STANDAR.length });
      }
      res.status(404).json({ error: 'Koleksi standar tidak tersedia.' });
    })
  );

  app.post(
    '/api/actions/clear-demo',
    requireAuth,
    asyncHandler(async (req, res) => {
      const akun = req.akun!;
      if (akun.role !== 'admin') {
        return res.status(403).json({ error: 'Hanya Admin BKPSDM yang dapat menghapus data contoh.' });
      }
      const removed = await repo.clearDemoData(akunToCtx(akun));
      await recordAudit(repo, akun, 'CLEAR_DEMO', 'all', 'demo', `Menghapus ${removed} baris data contoh (fiktif).`);
      res.json({ removed });
    })
  );

  app.post(
    '/api/actions/reset-demo',
    requireAuth,
    asyncHandler(async (req, res) => {
      const akun = req.akun!;
      if (akun.role !== 'admin') {
        return res.status(403).json({ error: 'Hanya Admin BKPSDM yang dapat memuat ulang data contoh.' });
      }
      await repo.resetDemoData(akunToCtx(akun));
      await recordAudit(repo, akun, 'CREATE', 'seed', 'demo', 'Memuat ulang data contoh fiktif dan pengaturan awal.');
      res.json({ ok: true });
    })
  );

  // --- ATTACHMENTS: TAUTAN BUKTI GOOGLE DRIVE (UTAMA) & UNGGAHAN BERKAS MAKS 1 MB ---
  app.post(
    '/api/attachments/:targetType/:targetId/link',
    requireAuth,
    asyncHandler(async (req, res) => {
      const akun = req.akun!;
      const ctx = akunToCtx(akun);
      const targetType = req.params.targetType === 'dok' ? 'dok' : req.params.targetType === 'idp' ? 'idp' : null;
      const targetId = safeStr(req.params.targetId, 80);
      if (!targetType || !targetId) {
        return res.status(400).json({ error: 'Target tautan bukti tidak valid.' });
      }

      if (targetType === 'dok') {
        if (akun.role !== 'admin') {
          return res.status(403).json({ error: 'Hanya Admin BKPSDM yang dapat menambahkan tautan dokumen/SK.' });
        }
        const dokRow = await repo.findById(ctx, 'dok', targetId);
        if (!dokRow) return res.status(404).json({ error: 'Dokumen tujuan tidak ditemukan.' });
      } else {
        const idpRow = (await repo.findById(ctx, 'idp', targetId)) as IdpItem | null;
        if (!idpRow) return res.status(404).json({ error: 'Rencana IDP tujuan tidak ditemukan.' });
        if (akun.role !== 'admin' && !(akun.role === 'asn' && idpRow.nip === akun.nip)) {
          return res.status(403).json({ error: 'Anda tidak berwenang menambahkan bukti pada IDP ini.' });
        }
      }

      const urlCheck = sanitizeEvidenceUrl(req.body?.tautanBukti);
      if (!urlCheck.ok || !urlCheck.url) {
        return res.status(400).json({
          error: !urlCheck.ok ? urlCheck.error : 'Tautan bukti Google Drive atau URL resmi wajib diisi.',
        });
      }

      const keterangan = safeStr(req.body?.keterangan, 400);
      const fileName = safeStr(req.body?.fileName, 180) || 'Tautan Bukti (Google Drive)';
      const attId = makeId('lnk');

      const meta = await repo.insertAttachment(ctx, {
        id: attId,
        targetType,
        targetId,
        fileName,
        mimeType: 'text/uri-list',
        size: 0,
        storageKey: '',
        tautanBukti: urlCheck.url,
        keterangan,
        uploadedAt: new Date().toISOString(),
        uploadedBy: akun.displayName || akun.email,
      });

      await recordAudit(repo, akun, 'UPLOAD', targetType, targetId, `Menambahkan tautan bukti "${fileName}".`);
      res.status(201).json(meta);
    })
  );

  app.post(
    '/api/attachments/:targetType/:targetId',
    requireAuth,
    asyncHandler(async (req, res) => {
      const akun = req.akun!;
      const ctx = akunToCtx(akun);
      const targetType = req.params.targetType === 'dok' ? 'dok' : req.params.targetType === 'idp' ? 'idp' : null;
      const targetId = safeStr(req.params.targetId, 80);
      if (!targetType || !targetId) {
        return res.status(400).json({ error: 'Target lampiran tidak valid.' });
      }

      if (targetType === 'dok') {
        if (akun.role !== 'admin') {
          return res.status(403).json({ error: 'Hanya Admin BKPSDM yang dapat mengunggah berkas dokumen/SK.' });
        }
        const dokRow = await repo.findById(ctx, 'dok', targetId);
        if (!dokRow) return res.status(404).json({ error: 'Dokumen tujuan tidak ditemukan.' });
      } else {
        const idpRow = (await repo.findById(ctx, 'idp', targetId)) as IdpItem | null;
        if (!idpRow) return res.status(404).json({ error: 'Rencana IDP tujuan tidak ditemukan.' });
        if (akun.role !== 'admin' && !(akun.role === 'asn' && idpRow.nip === akun.nip)) {
          return res.status(403).json({ error: 'Anda tidak berwenang mengunggah bukti pada IDP ini.' });
        }
      }

      const fileName = safeStr(req.body?.fileName, 180).replace(/[/\\:*?"<>|]/g, '_');
      const mimeType = safeStr(req.body?.mimeType, 120);
      const contentBase64 = typeof req.body?.contentBase64 === 'string' ? req.body.contentBase64 : '';
      const keterangan = safeStr(req.body?.keterangan, 400);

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
        return res.status(400).json({
          error: 'Ukuran berkas harus antara 1 byte hingga 1 MB. Untuk berkas lebih besar, gunakan Tautan Bukti Google Drive.',
        });
      }

      const uploadsDir = ensureUploadsDir();
      const attId = makeId('att');
      const storedName = `${attId}${ext}`;
      const fullPath = path.resolve(uploadsDir, storedName);
      if (!fullPath.startsWith(path.resolve(uploadsDir))) {
        return res.status(400).json({ error: 'Nama berkas tidak valid.' });
      }

      fs.writeFileSync(fullPath, buf);
      const meta = await repo.insertAttachment(ctx, {
        id: attId,
        targetType,
        targetId,
        fileName,
        mimeType,
        size: buf.length,
        storageKey: storedName,
        tautanBukti: '',
        keterangan,
        uploadedAt: new Date().toISOString(),
        uploadedBy: akun.displayName || akun.email,
      });

      await recordAudit(repo, akun, 'UPLOAD', targetType, targetId, `Mengunggah berkas "${fileName}" (${buf.length} byte).`);
      res.status(201).json(meta);
    })
  );

  app.get(
    '/api/attachments/:id/download',
    requireAuth,
    asyncHandler(async (req, res) => {
      const akun = req.akun!;
      const ctx = akunToCtx(akun);
      const meta = await repo.findAttachmentById(ctx, req.params.id);
      if (!meta) {
        return res.status(404).json({ error: 'Lampiran tidak ditemukan.' });
      }

      if (meta.targetType === 'dok') {
        if (!['admin', 'pimpinan', 'opd'].includes(akun.role)) {
          return res.status(403).json({ error: 'Akses ditolak untuk mengunduh berkas dokumen ini.' });
        }
      } else {
        const idpRow = (await repo.findById(ctx, 'idp', meta.targetId)) as IdpItem | null;
        if (
          akun.role !== 'admin' &&
          akun.role !== 'pimpinan' &&
          !(akun.role === 'opd' && idpRow?.opd === akun.opd) &&
          !(akun.role === 'asn' && idpRow?.nip === akun.nip)
        ) {
          return res.status(403).json({ error: 'Akses ditolak untuk mengunduh bukti IDP ini.' });
        }
      }

      if (!meta.storageKey && meta.tautanBukti) {
        return res.status(400).json({ error: 'Lampiran ini berupa tautan Google Drive, buka langsung melalui tautannya.' });
      }

      const uploadsDir = ensureUploadsDir();
      const ext = path.extname(meta.fileName).toLowerCase();
      const key = meta.storageKey || `${meta.id}${ext}`;
      const fullPath = path.resolve(uploadsDir, key);
      if (!fullPath.startsWith(path.resolve(uploadsDir)) || !fs.existsSync(fullPath)) {
        return res.status(404).json({ error: 'Berkas fisik tidak ditemukan di penyimpanan.' });
      }

      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Content-Type', meta.mimeType || 'application/octet-stream');
      res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(meta.fileName)}"`);
      fs.createReadStream(fullPath).pipe(res);
    })
  );

  app.delete(
    '/api/attachments/:id',
    requireAuth,
    asyncHandler(async (req, res) => {
      const akun = req.akun!;
      const ctx = akunToCtx(akun);
      const meta = await repo.findAttachmentById(ctx, req.params.id);
      if (!meta) return res.status(404).json({ error: 'Lampiran tidak ditemukan.' });

      if (meta.targetType === 'dok' && akun.role !== 'admin') {
        return res.status(403).json({ error: 'Hanya Admin BKPSDM yang dapat menghapus lampiran dokumen.' });
      }
      if (meta.targetType === 'idp') {
        const idpRow = (await repo.findById(ctx, 'idp', meta.targetId)) as IdpItem | null;
        if (akun.role !== 'admin' && !(akun.role === 'asn' && idpRow?.nip === akun.nip)) {
          return res.status(403).json({ error: 'Anda tidak berwenang menghapus lampiran IDP ini.' });
        }
      }

      if (meta.storageKey) {
        const uploadsDir = ensureUploadsDir();
        const fullPath = path.resolve(uploadsDir, meta.storageKey);
        if (fullPath.startsWith(path.resolve(uploadsDir)) && fs.existsSync(fullPath)) {
          fs.unlinkSync(fullPath);
        }
      }
      await repo.deleteAttachment(ctx, meta.id);
      await recordAudit(repo, akun, 'DELETE', 'attachments', meta.id, `Menghapus lampiran "${meta.fileName}".`);
      res.json({ ok: true });
    })
  );

  // --- DOKUMEN REFERENSI INTERNAL ---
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
  app.get(
    '/api/audit',
    requireAuth,
    asyncHandler(async (req, res) => {
      if (req.akun!.role !== 'admin') {
        return res.status(403).json({ error: 'Hanya Admin BKPSDM yang dapat mengakses jejak audit.' });
      }
      const logs = await repo.listAudit(akunToCtx(req.akun!));
      res.json(logs);
    })
  );

  // --- CADANGAN & PEMULIHAN DATA (ADMIN SAJA) ---
  app.get(
    '/api/admin/backups',
    requireAuth,
    asyncHandler(async (req, res) => {
      const actor = req.akun!;
      if (actor.role !== 'admin') {
        return res.status(403).json({ error: 'Hanya Admin BKPSDM yang dapat mengelola cadangan data.' });
      }
      const history = await repo.listBackupHistory(akunToCtx(actor));
      res.json({ history });
    })
  );

  app.post(
    '/api/admin/backup/export',
    requireAuth,
    asyncHandler(async (req, res) => {
      const actor = req.akun!;
      if (actor.role !== 'admin') {
        return res.status(403).json({ error: 'Hanya Admin BKPSDM yang dapat mengunduh cadangan data.' });
      }
      const ctx = akunToCtx(actor);
      const format = req.body?.format === 'xlsx' ? 'xlsx' : 'json';
      const defaultName = `sibako-dairi-backup-${new Date().toISOString().slice(0, 10)}.${format}`;
      const fileName = safeStr(req.body?.fileName, 200) || defaultName;
      const payload = await repo.exportBackupPayload(ctx);
      const totalRows = Object.values(payload).reduce(
        (acc, arr) => acc + (Array.isArray(arr) ? arr.length : 0),
        0
      );
      const historyEntry = await repo.recordBackupHistory(ctx, {
        actorId: actor.id,
        actorName: actor.displayName || actor.email,
        format,
        fileName,
        totalRows,
        notes: `Ekspor cadangan lengkap (${format.toUpperCase()})`,
      });
      await recordAudit(
        repo,
        actor,
        'CREATE',
        'riwayat_cadangan',
        historyEntry.id,
        `Mengunduh cadangan data (${format.toUpperCase()}, ${totalRows} baris).`
      );
      res.json({
        meta: {
          app: 'SIBAKO Dairi',
          exportedAt: new Date().toISOString(),
          exportedBy: actor.displayName || actor.email,
          totalRows,
        },
        collections: payload,
        historyEntry,
      });
    })
  );

  app.post(
    '/api/admin/backup/restore',
    requireAuth,
    asyncHandler(async (req, res) => {
      const actor = req.akun!;
      if (actor.role !== 'admin') {
        return res.status(403).json({ error: 'Hanya Admin BKPSDM yang dapat memulihkan cadangan data.' });
      }
      const rawData = req.body?.data as Record<string, unknown> | undefined;
      if (!rawData || typeof rawData !== 'object' || Array.isArray(rawData)) {
        return res.status(400).json({ error: 'Format data cadangan tidak valid.' });
      }
      const collections =
        rawData.collections && typeof rawData.collections === 'object' && !Array.isArray(rawData.collections)
          ? (rawData.collections as Record<string, unknown>)
          : rawData;
      const expectedKeys = [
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
      if (!expectedKeys.some((k) => Array.isArray(collections[k]))) {
        return res.status(400).json({
          error: 'Berkas cadangan tidak memiliki tabel operasional SIBAKO yang dikenali.',
        });
      }

      const ctx = akunToCtx(actor);
      const counts = await repo.restoreBackupPayload(ctx, collections);
      const totalRows = Object.values(counts).reduce((a, b) => a + b, 0);
      const fileName = safeStr(req.body?.fileName, 200) || 'berkas-cadangan';
      const historyEntry = await repo.recordBackupHistory(ctx, {
        actorId: actor.id,
        actorName: actor.displayName || actor.email,
        format: 'restore',
        fileName,
        totalRows,
        notes: `Pemulihan data dari ${fileName}`,
      });
      await recordAudit(
        repo,
        actor,
        'IMPORT',
        'riwayat_cadangan',
        historyEntry.id,
        `Memulihkan ${totalRows} baris data operasional dari ${fileName}.`
      );
      res.json({ counts, totalRows, historyEntry });
    })
  );

  // --- NOTIFIKASI EMAIL OPSIONAL (RESEND / BREVO) ---
  app.get(
    '/api/notifications/email-status',
    requireAuth,
    asyncHandler(async (req, res) => {
      if (req.akun!.role !== 'admin') {
        return res.status(403).json({ error: 'Hanya Admin BKPSDM yang dapat melihat status pengirim email.' });
      }
      const conf = await repo.getConf(akunToCtx(req.akun!));
      res.json(getEmailConfigStatus(conf));
    })
  );

  app.post(
    '/api/notifications/send-email',
    requireAuth,
    asyncHandler(async (req, res) => {
      const actor = req.akun!;
      if (actor.role !== 'admin') {
        return res.status(403).json({ error: 'Hanya Admin BKPSDM yang dapat mengirim ringkasan notifikasi email.' });
      }
      const ctx = akunToCtx(actor);
      const [conf, tugasRows, klarRows] = await Promise.all([
        repo.getConf(ctx),
        repo.listCollection(ctx, 'tugas') as unknown as Promise<TugasItem[]>,
        repo.listCollection(ctx, 'klar') as unknown as Promise<KlarItem[]>,
      ]);
      const result = await sendAlertSummaryEmail({ conf, tugas: tugasRows, klar: klarRows });
      if (result.sent) {
        await recordAudit(
          repo,
          actor,
          'CREATE',
          'notifications',
          'email',
          `Mengirim ringkasan notifikasi email ke ${result.recipients} penerima via ${result.provider}.`
        );
      }
      res.json(result);
    })
  );

  // Pastikan rute /api yang tidak dikenal selalu mengembalikan JSON 404
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Endpoint API tidak ditemukan.' });
  });

  app.use((err: Error, _req: Request, res: Response, next: NextFunction) => {
    if (err?.message === 'CORS_ORIGIN_DENIED') {
      return res.status(403).json({ error: 'Origin permintaan tidak diizinkan oleh kebijakan CORS.' });
    }
    if (res.headersSent) {
      return next(err);
    }
    console.error('[GALAT SERVER]', err?.message || err);
    res.status(500).json({ error: 'Terjadi kesalahan internal pada server.' });
  });

  let viteInitPromise: Promise<void> | null = null;

  if (useVite) {
    type MiddlewareHandler = (req: Request, res: Response, next: NextFunction) => void;
    let readyMiddleware: MiddlewareHandler | null = null;

    viteInitPromise = (async () => {
      const { createServer: createViteServer } = await import('vite');
      let nodeModulesWritable = false;
      try {
        fs.accessSync(path.resolve(process.cwd(), 'node_modules'), fs.constants.W_OK);
        nodeModulesWritable = true;
      } catch {
        nodeModulesWritable = false;
      }

      const vite = nodeModulesWritable
        ? await createViteServer({
            server: { middlewareMode: true },
            appType: 'spa',
          })
        : await (async () => {
            const [{ default: react }, { default: tailwindcss }] = await Promise.all([
              import('@vitejs/plugin-react'),
              import('@tailwindcss/vite'),
            ]);
            return createViteServer({
              configFile: false,
              plugins: [react(), tailwindcss()],
              resolve: {
                alias: {
                  '@': process.cwd(),
                },
              },
              cacheDir: path.join(os.tmpdir(), 'sibako-vite-cache'),
              server: {
                middlewareMode: true,
                hmr: process.env.DISABLE_HMR !== 'true',
                watch: process.env.DISABLE_HMR === 'true' ? null : {},
              },
              appType: 'spa',
            });
          })();

      readyMiddleware = vite.middlewares as unknown as MiddlewareHandler;
    })();

    viteInitPromise.catch((err) => {
      console.error('[GALAT VITE]', err);
    });

    app.use((req, res, next) => {
      if (readyMiddleware) {
        return readyMiddleware(req, res, next);
      }
      viteInitPromise!
        .then(() => {
          if (readyMiddleware) readyMiddleware(req, res, next);
          else next();
        })
        .catch(next);
    });

    if (!options?.deferVite) {
      await viteInitPromise;
    }
  } else if (options?.withVite === undefined) {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(distIndex);
    });
  }

  return { app, repo, viteInitPromise };
}

async function startServer() {
  const { app, repo } = await createApp({ deferVite: true });
  const httpServer = app.listen(PORT, '0.0.0.0', () => {
    console.log(`SIBAKO Dairi berjalan pada http://localhost:${PORT} (driver: ${repo.driver})`);
  });
  httpServer.on('error', (err) => {
    console.error('[GALAT HTTP SERVER]', err);
    process.exit(1);
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  startServer().catch((err) => {
    console.error('[GAGAL MEMULAI SERVER]', err);
    process.exit(1);
  });
}
