import fs from 'fs';
import path from 'path';
import { bootstrapInitialAdminIfEmpty, createSeedDatabase, type DatabaseState } from './seed.js';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'sim_kompetensi_db.json');
export const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');

function ensureDirs(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
}

export function loadDatabase(): DatabaseState {
  ensureDirs();
  if (!fs.existsSync(DB_FILE)) {
    const seeded = createSeedDatabase();
    saveDatabase(seeded);
    return seeded;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<DatabaseState>;
    // Ensure required top-level arrays exist if migrating from older store format
    if (!Array.isArray(parsed.opd) || !Array.isArray(parsed.akun) || !Array.isArray(parsed.credentials)) {
      const seeded = createSeedDatabase();
      saveDatabase(seeded);
      return seeded;
    }
    const state: DatabaseState = {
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
    };
    if (bootstrapInitialAdminIfEmpty(state)) {
      saveDatabase(state);
    }
    return state;
  } catch {
    const seeded = createSeedDatabase();
    saveDatabase(seeded);
    return seeded;
  }
}

export function saveDatabase(state: DatabaseState): void {
  ensureDirs();
  const tmpFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(state, null, 2), 'utf-8');
  fs.renameSync(tmpFile, DB_FILE);
}

export function resetDatabaseToSeed(): DatabaseState {
  const existing = fs.existsSync(DB_FILE) ? loadDatabase() : null;
  const seeded = createSeedDatabase();
  if (existing && existing.akun.length > 0) {
    seeded.akun = existing.akun;
    seeded.credentials = existing.credentials;
    seeded.revokedSessions = existing.revokedSessions;
  } else {
    bootstrapInitialAdminIfEmpty(seeded);
  }
  saveDatabase(seeded);
  return seeded;
}
