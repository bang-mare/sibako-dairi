import { Pool, type PoolClient } from 'pg';
import type { AkunItem, AuditLogItem, ConfItem } from '../src/types/simKompetensi.js';
import { loadQuerySql } from './sqlLoader.js';

let sharedPool: Pool | null = null;

export function isPostgresConfigured(): boolean {
  if (!(process.env.DATABASE_URL || '').trim()) return false;
  const driver = (process.env.STORAGE_DRIVER || '').trim().toLowerCase();
  // Di Vercel filesystem bersifat sementara/hanya-baca, jadi Postgres wajib dipakai.
  return driver === 'postgres' || Boolean(process.env.VERCEL);
}

function resolveSsl(connectionString: string): { rejectUnauthorized: boolean } | undefined {
  const sslMode = (process.env.PGSSLMODE || '').trim().toLowerCase();
  if (sslMode === 'disable') return undefined;
  if (sslMode === 'require' || sslMode === 'verify-full') {
    return { rejectUnauthorized: sslMode === 'verify-full' };
  }
  // Supabase selalu mewajibkan SSL; aktifkan otomatis agar tidak gagal tanpa PGSSLMODE.
  if (/supabase\.(co|com)/i.test(connectionString)) {
    return { rejectUnauthorized: false };
  }
  return undefined;
}

export function getPgPool(): Pool {
  if (sharedPool) return sharedPool;
  const raw = (process.env.DATABASE_URL || '').trim();
  if (!raw) {
    throw new Error('DATABASE_URL belum diatur pada variabel lingkungan.');
  }
  const ssl = resolveSsl(raw);
  // Buang parameter sslmode dari URL agar pengaturan `ssl` di atas yang berlaku.
  const connectionString = ssl ? raw.replace(/([?&])sslmode=[^&]*&?/i, '$1').replace(/[?&]$/, '') : raw;
  sharedPool = new Pool({
    connectionString,
    ssl,
    // Serverless: satu instans fungsi tidak perlu banyak koneksi (gunakan pooler Supabase).
    max: process.env.VERCEL ? 3 : 10,
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 10_000,
  });
  sharedPool.on('error', (err) => {
    console.error('[PG] Galat pada koneksi idle:', err.message);
  });
  return sharedPool;
}

export async function withPgSession<T>(
  akun: Pick<AkunItem, 'id' | 'role' | 'opd' | 'nip'> | null,
  fn: (client: PoolClient) => Promise<T>
): Promise<T> {
  const client = await getPgPool().connect();
  try {
    await client.query(loadQuerySql('tx_begin.sql'));
    await client.query(loadQuerySql('session_set_context.sql'), [
      akun?.id || '',
      akun?.role || 'belum',
      akun?.opd || '',
      akun?.nip || '',
    ]);
    const result = await fn(client);
    await client.query(loadQuerySql('tx_commit.sql'));
    return result;
  } catch (err) {
    await client.query(loadQuerySql('tx_rollback.sql'));
    throw err;
  } finally {
    client.release();
  }
}

export async function pgFindCredentialByEmail(client: PoolClient, email: string) {
  const res = await client.query(loadQuerySql('auth_find_credential_by_email.sql'), [email]);
  return res.rows[0] || null;
}

export async function pgFindAkunById(client: PoolClient, id: string): Promise<AkunItem | null> {
  const res = await client.query<AkunItem>(loadQuerySql('auth_find_akun_by_id.sql'), [id]);
  return res.rows[0] || null;
}

export async function pgGetConf(client: PoolClient): Promise<ConfItem | null> {
  const res = await client.query<ConfItem>(loadQuerySql('conf_get.sql'));
  return res.rows[0] || null;
}

export async function pgInsertAudit(client: PoolClient, entry: AuditLogItem): Promise<void> {
  await client.query(loadQuerySql('audit_insert.sql'), [
    entry.id,
    entry.timestamp,
    entry.actorId,
    entry.actorName,
    entry.actorRole,
    entry.action,
    entry.collection,
    entry.targetId,
    entry.summary,
  ]);
}

export async function pgCountAkun(client: PoolClient): Promise<number> {
  const res = await client.query<{ total: string }>(loadQuerySql('akun_count.sql'));
  return Number(res.rows[0]?.total || 0);
}

export async function pgRevokeToken(
  client: PoolClient,
  jti: string,
  uid: string,
  expiresAtIso: string
): Promise<void> {
  await client.query(loadQuerySql('session_revoke_token.sql'), [jti, uid, expiresAtIso]);
}

export async function pgIsTokenRevoked(client: PoolClient, jti: string): Promise<boolean> {
  const res = await client.query<{ jti: string }>(loadQuerySql('session_is_revoked.sql'), [jti]);
  return res.rows.length > 0;
}

export async function pgPruneRevokedTokens(client: PoolClient): Promise<void> {
  await client.query(loadQuerySql('session_prune_revoked.sql'));
}

