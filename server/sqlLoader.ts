import fs from 'fs';
import path from 'path';

const DB_DIR = path.resolve(process.cwd(), 'db');
const QUERIES_DIR = path.join(DB_DIR, 'queries');
const sqlCache = new Map<string, string>();

function ensureSafePath(baseDir: string, relativePath: string): string {
  const resolved = path.resolve(baseDir, relativePath);
  if (!resolved.startsWith(baseDir + path.sep)) {
    throw new Error(`Akses berkas SQL di luar direktori yang diizinkan ditolak: ${relativePath}`);
  }
  if (!fs.existsSync(resolved)) {
    throw new Error(`Berkas SQL tidak ditemukan: ${relativePath}`);
  }
  return resolved;
}

export function loadQuerySql(fileName: string): string {
  const cached = sqlCache.get(fileName);
  if (cached) return cached;
  const fullPath = ensureSafePath(QUERIES_DIR, fileName);
  const content = fs.readFileSync(fullPath, 'utf-8');
  sqlCache.set(fileName, content);
  return content;
}

export function loadDbScriptSql(relativeFromDbDir: string): string {
  const fullPath = ensureSafePath(DB_DIR, relativeFromDbDir);
  return fs.readFileSync(fullPath, 'utf-8');
}
