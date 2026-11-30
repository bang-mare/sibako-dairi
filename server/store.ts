import fs from 'fs';
import path from 'path';
import { AsyncLocalStorage } from 'node:async_hooks';
import type { NextFunction, Request, Response } from 'express';
import type { PoolClient } from 'pg';
import { bootstrapInitialAdminIfEmpty, createSeedDatabase, type DatabaseState } from './seed.js';
import { getPgPool, isPostgresConfigured } from './pgRepository.js';
import { loadQuerySql } from './sqlLoader.js';

/**
 * Lapisan penyimpanan SIBAKO.
 *
 * Dua driver, antarmuka sama (loadDatabase / saveDatabase / resetDatabaseToSeed / blob):
 *  - Lokal    : berkas JSON di folder `data/` (hanya untuk pengembangan di komputer sendiri).
 *  - Postgres : tabel `app_state` (dokumen JSONB) + `app_blobs` (lampiran). Dipakai otomatis
 *               di Vercel / bila STORAGE_DRIVER=postgres dan DATABASE_URL terisi.
 *
 * Pada driver Postgres, `requestStateMiddleware` memuat status SEKALI per permintaan ke
 * AsyncLocalStorage, sehingga `loadDatabase()` tetap sinkron bagi handler. Perubahan
 * ditulis ke basis data tepat sebelum respons dikirim. Permintaan tulis (POST/PUT/DELETE)
 * berjalan dalam satu transaksi dengan `SELECT ... FOR UPDATE` agar tidak ada
 * penulisan ganda yang saling menimpa.
 */

const STATE_ID = 'main';

// ---------------------------------------------------------------------------
// Normalisasi status
// ---------------------------------------------------------------------------

function normalizeState(parsed: Partial<DatabaseState> | null | undefined): DatabaseState | null {
  if (!parsed || !Array.isArray(parsed.opd) || !Array.isArray(parsed.akun) || !Array.isArray(parsed.credentials)) {
    return null;
  }
  return {
    opd: parsed.opd || [],
    pegawai: parsed.pegawai || [],
    profil: parsed.profil || [],
    kebprio: parsed.kebprio || [],
    program: parsed.program || [],
    idp: parsed.idp || [],
    f8: parsed.f8 || [],
    f9: parsed.f9 || [],
    tim: parsed.tim || [],
    tugas: parsed.tugas || [],
    forum: parsed.forum || [],
    dok: parsed.dok || [],
    klar: parsed.klar || [],
    akun: parsed.akun || [],
    conf: Array.isArray(parsed.conf) && parsed.conf.length > 0 ? parsed.conf : createSeedDatabase().conf,
    attachments: parsed.attachments || [],
    auditLogs: parsed.auditLogs || [],
    credentials: parsed.credentials || [],
    revokedSessions: Array.isArray(parsed.revokedSessions) ? parsed.revokedSessions : [],
    backupHistory: Array.isArray(parsed.backupHistory) ? parsed.backupHistory : [],
    minTokenIat:
      parsed.minTokenIat && typeof parsed.minTokenIat === 'object' && !Array.isArray(parsed.minTokenIat)
        ? (parsed.minTokenIat as Record<string, number>)
        : {},
  };
}

// ---------------------------------------------------------------------------
// Driver lokal (berkas JSON)
// ---------------------------------------------------------------------------

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'sim_kompetensi_db.json');
const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');

function ensureDirs(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
}

function fileLoad(): DatabaseState {
  ensureDirs();
  if (!fs.existsSync(DB_FILE)) {
    const seeded = createSeedDatabase();
    fileSave(seeded);
    return seeded;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    const state = normalizeState(JSON.parse(raw) as Partial<DatabaseState>);
    if (!state) {
      const seeded = createSeedDatabase();
      fileSave(seeded);
      return seeded;
    }
    if (bootstrapInitialAdminIfEmpty(state)) {
      fileSave(state);
    }
    return state;
  } catch {
    const seeded = createSeedDatabase();
    fileSave(seeded);
    return seeded;
  }
}

function fileSave(state: DatabaseState): void {
  ensureDirs();
  const tmpFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(state, null, 2), 'utf-8');
  fs.renameSync(tmpFile, DB_FILE);
}

function fileReset(): DatabaseState {
  const existing = fs.existsSync(DB_FILE) ? fileLoad() : null;
  const seeded = createSeedDatabase();
  if (existing && existing.akun.length > 0) {
    seeded.akun = existing.akun;
    seeded.credentials = existing.credentials;
    seeded.revokedSessions = existing.revokedSessions;
  } else {
    bootstrapInitialAdminIfEmpty(seeded);
  }
  fileSave(seeded);
  return seeded;
}

function fileBlobPath(id: string, fileName: string): string | null {
  const ext = path.extname(fileName).toLowerCase();
  const full = path.resolve(UPLOADS_DIR, `${id}${ext}`);
  return full.startsWith(path.resolve(UPLOADS_DIR) + path.sep) ? full : null;
}

// ---------------------------------------------------------------------------
// Driver Postgres (konteks per permintaan)
// ---------------------------------------------------------------------------

interface PendingBlob {
  mime: string;
  data: Buffer;
}

interface RequestContext {
  state: DatabaseState;
  /** Salinan JSON status pada panggilan saveDatabase terakhir (null = tidak ada perubahan). */
  pending: string | null;
  /** Versi baris saat dimuat (untuk penyimpanan opsional pada permintaan baca). */
  version: number;
  /** Klien dengan transaksi terbuka + kunci baris (hanya untuk permintaan tulis). */
  client: PoolClient | null;
  blobWrites: Map<string, PendingBlob | null>;
}

const als = new AsyncLocalStorage<RequestContext>();

/** Galat khusus agar handler galat dapat memberi pesan yang jelas ketika basis data tak terjangkau. */
export class DatabaseUnavailableError extends Error {
  readonly originalError: unknown;
  constructor(originalError: unknown) {
    super(originalError instanceof Error ? originalError.message : String(originalError));
    this.name = 'DatabaseUnavailableError';
    this.originalError = originalError;
  }
}

function currentCtx(): RequestContext {
  const c = als.getStore();
  if (!c) {
    throw new Error('Akses basis data dilakukan di luar konteks permintaan HTTP.');
  }
  return c;
}

let schemaReady: Promise<void> | null = null;

function ensureSchema(): Promise<void> {
  if (!schemaReady) {
    schemaReady = (async () => {
      const pool = getPgPool();
      const res = await pool.query<{ app_state_ok: boolean; app_blobs_ok: boolean }>(
        loadQuerySql('app_state_table_exists.sql')
      );
      if (res.rows[0]?.app_state_ok && res.rows[0]?.app_blobs_ok) return;
      const client = await pool.connect();
      try {
        await client.query(loadQuerySql('tx_begin.sql'));
        await client.query(loadQuerySql('app_state_advisory_lock.sql'));
        await client.query(loadQuerySql('app_state_ensure_schema.sql'));
        await client.query(loadQuerySql('tx_commit.sql'));
      } catch (err) {
        await client.query(loadQuerySql('tx_rollback.sql')).catch(() => undefined);
        throw err;
      } finally {
        client.release();
      }
    })().catch((err) => {
      schemaReady = null;
      throw err;
    });
  }
  return schemaReady;
}

let initialRowChecked = false;

async function ensureInitialRow(): Promise<void> {
  if (initialRowChecked) return;
  const pool = getPgPool();
  const res = await pool.query(loadQuerySql('app_state_select.sql'), [STATE_ID]);
  if (res.rows.length === 0) {
    const seeded = createSeedDatabase();
    await pool.query(loadQuerySql('app_state_insert_initial.sql'), [STATE_ID, JSON.stringify(seeded)]);
  }
  initialRowChecked = true;
}

async function commitContext(c: RequestContext): Promise<void> {
  try {
    if (c.client) {
      if (c.pending !== null) {
        await c.client.query(loadQuerySql('app_state_update.sql'), [STATE_ID, c.pending]);
      }
      for (const [id, blob] of c.blobWrites) {
        if (blob) {
          await c.client.query(loadQuerySql('app_blob_upsert.sql'), [id, blob.mime, blob.data]);
        } else {
          await c.client.query(loadQuerySql('app_blob_delete.sql'), [id]);
        }
      }
      await c.client.query(loadQuerySql('tx_commit.sql'));
    } else if (c.pending !== null) {
      // Permintaan baca yang hanya melakukan perawatan (mis. membersihkan sesi kedaluwarsa):
      // simpan hanya bila belum ada penulis lain yang mengubah baris.
      await getPgPool().query(loadQuerySql('app_state_update_if_version.sql'), [STATE_ID, c.pending, c.version]);
    }
  } catch (err) {
    if (c.client) await c.client.query(loadQuerySql('tx_rollback.sql')).catch(() => undefined);
    throw err;
  } finally {
    if (c.client) {
      c.client.release();
      c.client = null;
    }
  }
}

async function abortContext(c: RequestContext): Promise<void> {
  if (!c.client) return;
  const client = c.client;
  c.client = null;
  try {
    await client.query(loadQuerySql('tx_rollback.sql'));
  } catch {
    // koneksi mungkin sudah putus
  } finally {
    client.release();
  }
}

async function openPgContext(req: Request, res: Response, next: NextFunction): Promise<void> {
  let client: PoolClient | null = null;
  try {
    await ensureSchema();
    await ensureInitialRow();

    const pool = getPgPool();
    const isWrite = !['GET', 'HEAD', 'OPTIONS'].includes(req.method);
    let row: { data: Partial<DatabaseState>; version: string | number } | undefined;

    if (isWrite) {
      client = await pool.connect();
      await client.query(loadQuerySql('tx_begin.sql'));
      await client.query(loadQuerySql('app_state_set_lock_timeout.sql'));
      row = (await client.query(loadQuerySql('app_state_select_lock.sql'), [STATE_ID])).rows[0];
    } else {
      row = (await pool.query(loadQuerySql('app_state_select.sql'), [STATE_ID])).rows[0];
    }
    if (!row) {
      throw new Error('Baris status aplikasi (app_state.main) tidak ditemukan.');
    }

    // Sengaja TIDAK membuat ulang data bila isi baris rusak: menimpa data produksi jauh lebih buruk daripada galat.
    const state = normalizeState(row.data);
    if (!state) {
      throw new Error('Isi app_state.main tidak valid (struktur dokumen tidak dikenali).');
    }
    const ctx: RequestContext = {
      state,
      pending: null,
      version: Number(row.version),
      client,
      blobWrites: new Map(),
    };
    // Admin awal dibuat dari ADMIN_EMAIL / ADMIN_INITIAL_PASSWORD bila belum ada akun sama sekali.
    if (bootstrapInitialAdminIfEmpty(state)) {
      ctx.pending = JSON.stringify(state);
    }

    let finished = false;
    const originalEnd = res.end.bind(res) as (...args: unknown[]) => Response;
    (res as unknown as { end: (...args: unknown[]) => Response }).end = (...args: unknown[]): Response => {
      if (finished) return originalEnd(...args);
      finished = true;
      commitContext(ctx).then(
        () => {
          originalEnd(...args);
        },
        (err: unknown) => {
          console.error('[PG] Gagal menyimpan perubahan:', err);
          if (!res.headersSent) {
            res.status(500);
            res.removeHeader('Content-Length');
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            originalEnd(JSON.stringify({ error: 'Gagal menyimpan perubahan ke basis data. Silakan coba lagi.' }));
          } else {
            originalEnd();
          }
        }
      );
      return res;
    };
    // Klien memutus koneksi sebelum respons selesai: batalkan transaksi dan lepas kunci.
    res.on('close', () => {
      if (!finished) {
        finished = true;
        void abortContext(ctx);
      }
    });

    als.run(ctx, () => next());
  } catch (err) {
    if (client) {
      await client.query(loadQuerySql('tx_rollback.sql')).catch(() => undefined);
      client.release();
    }
    next(new DatabaseUnavailableError(err));
  }
}

/** Pasang SETELAH express.json() dan SEBELUM rute /api. Tidak berbuat apa pun pada driver lokal. */
export function requestStateMiddleware(req: Request, res: Response, next: NextFunction): void {
  if (!isPostgresConfigured()) {
    next();
    return;
  }
  void openPgContext(req, res, next);
}

// ---------------------------------------------------------------------------
// API publik (dipakai server/app.ts)
// ---------------------------------------------------------------------------

export function loadDatabase(): DatabaseState {
  if (!isPostgresConfigured()) return fileLoad();
  return currentCtx().state;
}

export function saveDatabase(state: DatabaseState): void {
  if (!isPostgresConfigured()) {
    fileSave(state);
    return;
  }
  const c = currentCtx();
  c.state = state;
  c.pending = JSON.stringify(state);
}

export function resetDatabaseToSeed(): DatabaseState {
  if (!isPostgresConfigured()) return fileReset();
  const c = currentCtx();
  const existing = c.state;
  const seeded = createSeedDatabase();
  if (existing.akun.length > 0) {
    seeded.akun = existing.akun;
    seeded.credentials = existing.credentials;
    seeded.revokedSessions = existing.revokedSessions;
  } else {
    bootstrapInitialAdminIfEmpty(seeded);
  }
  // Metadata lampiran ikut direset, maka isi berkasnya dibersihkan agar tidak menjadi yatim.
  for (const att of existing.attachments) {
    c.blobWrites.set(att.id, null);
  }
  c.state = seeded;
  c.pending = JSON.stringify(seeded);
  return seeded;
}

/** Simpan isi lampiran. Pada Postgres, ditulis bersama transaksi permintaan. */
export function putBlob(id: string, fileName: string, mimeType: string, data: Buffer): boolean {
  if (!isPostgresConfigured()) {
    const full = fileBlobPath(id, fileName);
    if (!full) return false;
    ensureDirs();
    fs.writeFileSync(full, data);
    return true;
  }
  currentCtx().blobWrites.set(id, { mime: mimeType, data });
  return true;
}

export function removeBlob(id: string, fileName: string): void {
  if (!isPostgresConfigured()) {
    const full = fileBlobPath(id, fileName);
    if (full && fs.existsSync(full)) fs.unlinkSync(full);
    return;
  }
  currentCtx().blobWrites.set(id, null);
}

export async function getBlob(id: string, fileName: string): Promise<Buffer | null> {
  if (!isPostgresConfigured()) {
    const full = fileBlobPath(id, fileName);
    if (!full || !fs.existsSync(full)) return null;
    return fs.readFileSync(full);
  }
  const c = currentCtx();
  if (c.blobWrites.has(id)) {
    return c.blobWrites.get(id)?.data ?? null;
  }
  const runner = c.client ?? getPgPool();
  const res = await runner.query<{ data: Buffer }>(loadQuerySql('app_blob_get.sql'), [id]);
  return res.rows[0]?.data ?? null;
}
