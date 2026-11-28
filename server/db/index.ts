import { MemoryDbRepository } from './memoryDriver.js';
import { PostgresDbRepository } from './postgresDriver.js';
import { SupabaseDbRepository } from './supabaseDriver.js';
import type { DbDriverName, DbRepository } from './types.js';

export * from './types.js';
export * from './helpers.js';

export function resolveDbDriver(): DbDriverName {
  const explicit = (process.env.DB_DRIVER || process.env.STORAGE_DRIVER || '').trim().toLowerCase();
  if (explicit === 'supabase') return 'supabase';
  if (explicit === 'postgres' || explicit === 'postgresql') return 'postgres';
  if (explicit === 'memory') return 'memory';

  // Deteksi otomatis hanya jika tidak diatur eksplisit
  if ((process.env.SUPABASE_URL || '').trim() && (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim()) {
    return 'supabase';
  }
  if ((process.env.DATABASE_URL || '').trim()) {
    return 'postgres';
  }
  return 'memory';
}

export function createDbRepository(overrideDriver?: DbDriverName): DbRepository {
  const driver = overrideDriver || resolveDbDriver();

  if (driver === 'supabase') {
    const url = (process.env.SUPABASE_URL || '').trim();
    const key = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
    if (!url || !key) {
      throw new Error(
        '[GALAT KONFIGURASI] DB_DRIVER=supabase dipilih, tetapi SUPABASE_URL atau SUPABASE_SERVICE_ROLE_KEY belum diisi.'
      );
    }
    return new SupabaseDbRepository(url, key);
  }

  if (driver === 'postgres') {
    const databaseUrl = (process.env.DATABASE_URL || '').trim();
    if (!databaseUrl) {
      throw new Error(
        '[GALAT KONFIGURASI] DB_DRIVER=postgres dipilih, tetapi DATABASE_URL belum diisi.'
      );
    }
    return new PostgresDbRepository(databaseUrl, process.env.PGSSLMODE);
  }

  return new MemoryDbRepository();
}
