import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { Pool } from 'pg';
import { loadDbScriptSql, loadQuerySql } from '../server/sqlLoader.js';

const MIGRATIONS_DIR = path.resolve(process.cwd(), 'db', 'migrations');

function sha256(content: string): string {
  return crypto.createHash('sha256').update(content, 'utf-8').digest('hex');
}

function getPool(): Pool {
  const connectionString = (process.env.DATABASE_URL || '').trim();
  if (!connectionString) {
    throw new Error(
      'Variabel lingkungan DATABASE_URL belum diatur. Contoh: postgresql://user:pass@host:5432/sibako_dairi'
    );
  }
  const sslMode = (process.env.PGSSLMODE || '').trim().toLowerCase();
  const ssl =
    sslMode === 'require' || sslMode === 'verify-full'
      ? { rejectUnauthorized: sslMode === 'verify-full' }
      : undefined;

  return new Pool({ connectionString, ssl });
}

interface MigrationFile {
  version: string;
  filename: string;
  fullPath: string;
}

function listUpMigrations(): MigrationFile[] {
  if (!fs.existsSync(MIGRATIONS_DIR)) return [];
  return fs
    .readdirSync(MIGRATIONS_DIR)
    .filter((f) => /^\d{4}_.+\.sql$/.test(f) && !f.endsWith('.down.sql'))
    .sort()
    .map((filename) => ({
      version: filename.slice(0, 4),
      filename,
      fullPath: path.join(MIGRATIONS_DIR, filename),
    }));
}

async function runMigrations(pool: Pool): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query(loadQuerySql('migrations_ensure_table.sql'));
    const appliedRes = await client.query<{ version: string; filename: string; checksum: string }>(
      loadQuerySql('migrations_list_applied.sql')
    );
    const appliedMap = new Map(appliedRes.rows.map((r) => [r.version, r]));

    const files = listUpMigrations();
    for (const file of files) {
      const sql = fs.readFileSync(file.fullPath, 'utf-8');
      const checksum = sha256(sql);
      const existing = appliedMap.get(file.version);

      if (existing) {
        if (existing.checksum !== checksum) {
          throw new Error(
            `Checksum migrasi ${file.filename} berubah setelah diterapkan! Buat file migrasi baru alih-alih mengubah yang sudah berjalan.`
          );
        }
        console.log(`[lewati] ${file.filename} (sudah diterapkan)`);
        continue;
      }

      console.log(`[terapkan] ${file.filename} ...`);
      await client.query(loadQuerySql('tx_begin.sql'));
      try {
        await client.query(sql);
        await client.query(loadQuerySql('migrations_insert_applied.sql'), [
          file.version,
          file.filename,
          checksum,
        ]);
        await client.query(loadQuerySql('tx_commit.sql'));
        console.log(`[sukses] ${file.filename}`);
      } catch (err) {
        await client.query(loadQuerySql('tx_rollback.sql'));
        throw err;
      }
    }
  } finally {
    client.release();
  }
}

async function rollbackMigration(pool: Pool, targetVersion: string): Promise<void> {
  const files = fs.readdirSync(MIGRATIONS_DIR);
  const downFile = files.find((f) => f.startsWith(`${targetVersion}_`) && f.endsWith('.down.sql'));
  if (!downFile) {
    throw new Error(`Berkas rollback untuk versi ${targetVersion} (*.down.sql) tidak ditemukan.`);
  }

  const downSql = fs.readFileSync(path.join(MIGRATIONS_DIR, downFile), 'utf-8');
  const client = await pool.connect();
  try {
    await client.query(loadQuerySql('migrations_ensure_table.sql'));
    await client.query(loadQuerySql('tx_begin.sql'));
    try {
      await client.query(downSql);
      await client.query(loadQuerySql('migrations_delete_applied.sql'), [targetVersion]);
      await client.query(loadQuerySql('tx_commit.sql'));
      console.log(`[rollback sukses] ${downFile}`);
    } catch (err) {
      await client.query(loadQuerySql('tx_rollback.sql'));
      throw err;
    }
  } finally {
    client.release();
  }
}

async function runDbScript(pool: Pool, relativePath: string): Promise<void> {
  const sql = loadDbScriptSql(relativePath);
  const client = await pool.connect();
  try {
    console.log(`[jalankan] db/${relativePath} ...`);
    await client.query(loadQuerySql('tx_begin.sql'));
    try {
      const result = await client.query(sql);
      await client.query(loadQuerySql('tx_commit.sql'));
      if (Array.isArray(result)) {
        for (const r of result) {
          if (r.rows?.length) console.table(r.rows);
        }
      } else if (result.rows?.length) {
        console.table(result.rows);
      }
      console.log(`[selesai] db/${relativePath}`);
    } catch (err) {
      await client.query(loadQuerySql('tx_rollback.sql'));
      throw err;
    }
  } finally {
    client.release();
  }
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const downIdx = args.indexOf('--down');
  const pool = getPool();

  try {
    if (downIdx !== -1) {
      const version = args[downIdx + 1];
      if (!version || !/^\d{4}$/.test(version)) {
        throw new Error('Gunakan format: --down 0002');
      }
      await rollbackMigration(pool, version);
      return;
    }

    if (args.includes('--verify')) {
      await runDbScript(pool, 'maintenance/verify.sql');
      return;
    }

    if (args.includes('--clear-demo')) {
      await runDbScript(pool, 'maintenance/clear_demo.sql');
      return;
    }

    await runMigrations(pool);

    if (args.includes('--policies')) {
      await runDbScript(pool, 'policies/0001_rls_policies.sql');
    }
    if (args.includes('--seed-base')) {
      await runDbScript(pool, 'seed/0001_seed_conf_and_roles.sql');
    }
    if (args.includes('--seed-demo')) {
      await runDbScript(pool, 'seed/0002_seed_demo_fiktif.sql');
    }
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error('[GALAT MIGRASI]', err instanceof Error ? err.message : err);
  process.exit(1);
});
