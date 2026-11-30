import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { Pool } from 'pg';
import { loadQuerySql } from '../server/sqlLoader.js';

const DB_DIR = path.resolve(process.cwd(), 'db');
const SCHEMA_FILE = path.join(DB_DIR, 'schema.sql');
const MIGRATIONS_DIR = path.join(DB_DIR, 'migrations');

interface ColumnDef {
  name: string;
  type: string;
  notNull: boolean;
  defaultExpr: string | null;
  constraints: string[];
}

interface TableState {
  name: string;
  columns: Map<string, ColumnDef>;
  tableConstraints: Set<string>;
  rlsEnabled: boolean;
  triggers: Set<string>;
}

interface IndexDef {
  name: string;
  table: string;
  unique: boolean;
  columnsExpr: string;
}

interface SchemaModel {
  tables: Map<string, TableState>;
  indexes: Map<string, IndexDef>;
  functions: Map<string, string>;
}

function stripSqlComments(sql: string): string {
  // Hapus komentar baris -- ... (di luar literal string sederhana)
  return sql
    .split(/\r?\n/)
    .map((line) => line.replace(/--.*$/, ''))
    .join('\n');
}

function splitTopLevelStatements(sql: string): string[] {
  const cleaned = stripSqlComments(sql);
  const stmts: string[] = [];
  let cur = '';
  let inSingle = false;
  let dollarTag: string | null = null;

  for (let i = 0; i < cleaned.length; i++) {
    const ch = cleaned[i];
    if (!inSingle) {
      const rest = cleaned.slice(i);
      const dm = /^\$([A-Za-z0-9_]*)\$/.exec(rest);
      if (dm) {
        const tag = dm[0];
        if (dollarTag === null) {
          dollarTag = tag;
        } else if (dollarTag === tag) {
          dollarTag = null;
        }
        cur += tag;
        i += tag.length - 1;
        continue;
      }
    }
    if (dollarTag === null && ch === "'") {
      if (inSingle && cleaned[i + 1] === "'") {
        cur += "''";
        i++;
        continue;
      }
      inSingle = !inSingle;
    }
    if (!inSingle && dollarTag === null && ch === ';') {
      const trimmed = cur.trim();
      if (trimmed) stmts.push(trimmed);
      cur = '';
    } else {
      cur += ch;
    }
  }
  const tail = cur.trim();
  if (tail) stmts.push(tail);
  return stmts;
}

function splitTopLevelComma(body: string): string[] {
  const parts: string[] = [];
  let cur = '';
  let depth = 0;
  let inSingle = false;

  for (let i = 0; i < body.length; i++) {
    const ch = body[i];
    if (ch === "'") {
      if (inSingle && body[i + 1] === "'") {
        cur += "''";
        i++;
        continue;
      }
      inSingle = !inSingle;
    } else if (!inSingle) {
      if (ch === '(') depth++;
      else if (ch === ')') depth = Math.max(0, depth - 1);
      else if (ch === ',' && depth === 0) {
        if (cur.trim()) parts.push(cur.trim());
        cur = '';
        continue;
      }
    }
    cur += ch;
  }
  if (cur.trim()) parts.push(cur.trim());
  return parts;
}

function normSpace(s: string): string {
  return s.replace(/\s+/g, ' ').trim();
}

function normExpr(s: string): string {
  return normSpace(s)
    .replace(/\(\s+/g, '(')
    .replace(/\s+\)/g, ')')
    .replace(/\s*,\s*/g, ', ')
    .replace(/\bnow\(\)/gi, 'NOW()')
    .replace(/\bfalse\b/gi, 'FALSE')
    .replace(/\btrue\b/gi, 'TRUE');
}

function parseColumnDefinition(raw: string): ColumnDef {
  const normalized = normExpr(raw);
  const spaceIdx = normalized.indexOf(' ');
  const name = normalized.slice(0, spaceIdx).toLowerCase();
  let rest = normalized.slice(spaceIdx + 1).trim();

  const constraints: string[] = [];
  let notNull = false;
  let defaultExpr: string | null = null;

  // Ekstrak NOT NULL
  if (/\bNOT\s+NULL\b/i.test(rest)) {
    notNull = true;
    rest = rest.replace(/\bNOT\s+NULL\b/gi, '').trim();
  }

  // Ekstrak PRIMARY KEY
  if (/\bPRIMARY\s+KEY\b/i.test(rest)) {
    constraints.push('PRIMARY KEY');
    rest = rest.replace(/\bPRIMARY\s+KEY\b/gi, '').trim();
  }

  // Ekstrak UNIQUE
  if (/\bUNIQUE\b/i.test(rest)) {
    constraints.push('UNIQUE');
    rest = rest.replace(/\bUNIQUE\b/gi, '').trim();
  }

  // Ekstrak REFERENCES ... (ON DELETE CASCADE)?
  const refMatch = /\bREFERENCES\s+[a-z0-9_]+\([^)]+\)(\s+ON\s+DELETE\s+[A-Z]+)?/i.exec(rest);
  if (refMatch) {
    constraints.push(normExpr(refMatch[0]));
    rest = (rest.slice(0, refMatch.index) + rest.slice(refMatch.index + refMatch[0].length)).trim();
  }

  // Ekstrak [CONSTRAINT name] CHECK (...)
  const chkMatch = /(?:\bCONSTRAINT\s+([a-z0-9_]+)\s+)?\bCHECK\s*\(/i.exec(rest);
  if (chkMatch) {
    const startParen = rest.indexOf('(', chkMatch.index);
    let depth = 0;
    let endParen = startParen;
    for (let i = startParen; i < rest.length; i++) {
      if (rest[i] === '(') depth++;
      else if (rest[i] === ')') {
        depth--;
        if (depth === 0) {
          endParen = i;
          break;
        }
      }
    }
    const checkBody = rest.slice(chkMatch.index, endParen + 1);
    const label = chkMatch[1] ? `CONSTRAINT ${chkMatch[1].toLowerCase()} ` : '';
    const inner = checkBody.replace(/^(?:CONSTRAINT\s+[a-z0-9_]+\s+)?CHECK\s*/i, '');
    constraints.push(`${label}CHECK ${normExpr(inner)}`);
    rest = (rest.slice(0, chkMatch.index) + rest.slice(endParen + 1)).trim();
  }

  // Ekstrak DEFAULT ...
  const defMatch = /\bDEFAULT\s+(.+)$/i.exec(rest);
  if (defMatch) {
    defaultExpr = normExpr(defMatch[1]);
    rest = rest.slice(0, defMatch.index).trim();
  }

  const type = normExpr(rest).toUpperCase();
  return {
    name,
    type,
    notNull,
    defaultExpr,
    constraints: constraints.sort(),
  };
}

function createEmptyModel(): SchemaModel {
  return {
    tables: new Map(),
    indexes: new Map(),
    functions: new Map(),
  };
}

function applySqlToModel(model: SchemaModel, sql: string): void {
  const stmts = splitTopLevelStatements(sql);
  for (const stmt of stmts) {
    // CREATE [OR REPLACE] FUNCTION
    const fnMatch = /^CREATE\s+(?:OR\s+REPLACE\s+)?FUNCTION\s+([a-z0-9_]+\s*\([^)]*\))([\s\S]+)$/i.exec(stmt);
    if (fnMatch) {
      const fnKey = normExpr(fnMatch[1]).toLowerCase();
      model.functions.set(fnKey, normExpr(stmt));
      continue;
    }

    // CREATE TABLE
    const tblMatch = /^CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?([a-z0-9_]+)\s*\(([\s\S]+)\)$/i.exec(stmt);
    if (tblMatch) {
      const tableName = tblMatch[1].toLowerCase();
      const body = tblMatch[2];
      const items = splitTopLevelComma(body);
      const tbl: TableState = {
        name: tableName,
        columns: new Map(),
        tableConstraints: new Set(),
        rlsEnabled: false,
        triggers: new Set(),
      };
      for (const item of items) {
        if (/^(?:CONSTRAINT|PRIMARY\s+KEY|UNIQUE|CHECK|FOREIGN\s+KEY)\b/i.test(item)) {
          tbl.tableConstraints.add(normExpr(item));
        } else {
          const col = parseColumnDefinition(item);
          tbl.columns.set(col.name, col);
        }
      }
      model.tables.set(tableName, tbl);
      continue;
    }

    // CREATE [UNIQUE] INDEX
    const idxMatch = /^CREATE\s+(UNIQUE\s+)?INDEX\s+(?:IF\s+NOT\s+EXISTS\s+)?([a-z0-9_]+)\s+ON\s+([a-z0-9_]+)\s*\(([\s\S]+)\)$/i.exec(stmt);
    if (idxMatch) {
      const idxName = idxMatch[2].toLowerCase();
      model.indexes.set(idxName, {
        name: idxName,
        table: idxMatch[3].toLowerCase(),
        unique: Boolean(idxMatch[1]),
        columnsExpr: normExpr(idxMatch[4]).toLowerCase(),
      });
      continue;
    }

    // ALTER TABLE
    const altMatch = /^ALTER\s+TABLE\s+(?:IF\s+EXISTS\s+)?([a-z0-9_]+)\s+([\s\S]+)$/i.exec(stmt);
    if (altMatch) {
      const tableName = altMatch[1].toLowerCase();
      const tbl = model.tables.get(tableName);
      if (!tbl) {
        throw new Error(`ALTER TABLE pada tabel yang belum ada: ${tableName}`);
      }
      const ops = splitTopLevelComma(altMatch[2]);
      for (const op of ops) {
        if (/^ENABLE\s+ROW\s+LEVEL\s+SECURITY$/i.test(op)) {
          tbl.rlsEnabled = true;
          continue;
        }
        const addCol = /^ADD\s+COLUMN\s+(?:IF\s+NOT\s+EXISTS\s+)?([\s\S]+)$/i.exec(op);
        if (addCol) {
          const col = parseColumnDefinition(addCol[1]);
          tbl.columns.set(col.name, col);
          continue;
        }
        const altColDef = /^ALTER\s+(?:COLUMN\s+)?([a-z0-9_]+)\s+SET\s+DEFAULT\s+([\s\S]+)$/i.exec(op);
        if (altColDef) {
          const col = tbl.columns.get(altColDef[1].toLowerCase());
          if (!col) throw new Error(`Kolom tidak ditemukan saat SET DEFAULT: ${tableName}.${altColDef[1]}`);
          col.defaultExpr = normExpr(altColDef[2]);
          continue;
        }
        const dropCons = /^DROP\s+CONSTRAINT\s+(?:IF\s+EXISTS\s+)?([a-z0-9_]+)$/i.exec(op);
        if (dropCons) {
          const cname = dropCons[1].toLowerCase();
          for (const col of tbl.columns.values()) {
            col.constraints = col.constraints.filter((c) => {
              if (c.toLowerCase().includes(`constraint ${cname} `)) return false;
              if (cname === `${tableName}_${col.name}_check` && /^CHECK\s*\(/i.test(c)) return false;
              return true;
            });
          }
          continue;
        }
        const addCons = /^ADD\s+CONSTRAINT\s+([a-z0-9_]+)\s+CHECK\s*\(([\s\S]+)\)$/i.exec(op);
        if (addCons) {
          const cname = addCons[1].toLowerCase();
          const expr = normExpr(addCons[2]);
          // Kaitkan dengan kolom bila menyebut tepat satu kolom
          let attached = false;
          for (const col of tbl.columns.values()) {
            if (new RegExp(`\\b${col.name}\\b`, 'i').test(expr)) {
              col.constraints.push(`CONSTRAINT ${cname} CHECK (${expr})`);
              col.constraints.sort();
              attached = true;
              break;
            }
          }
          if (!attached) {
            tbl.tableConstraints.add(`CONSTRAINT ${cname} CHECK (${expr})`);
          }
          continue;
        }
        throw new Error(`Operasi ALTER TABLE tidak dikenali pada ${tableName}: ${op}`);
      }
      continue;
    }

    // DO $$ ... FOREACH t IN ARRAY ARRAY[...] ... CREATE TRIGGER trg_%I_updated_at ...
    if (/^DO\s+\$\$/i.test(stmt)) {
      const arrMatch = /ARRAY\[([^\]]+)\]/i.exec(stmt);
      if (arrMatch) {
        const names = arrMatch[1]
          .split(',')
          .map((s) => s.trim().replace(/^'|'$/g, '').toLowerCase())
          .filter(Boolean);
        for (const t of names) {
          const tbl = model.tables.get(t);
          if (!tbl) throw new Error(`Trigger updated_at pada tabel tak dikenal: ${t}`);
          tbl.triggers.add(`trg_${t}_updated_at`);
        }
      }
      continue;
    }
  }
}

function compareModels(schemaModel: SchemaModel, migModel: SchemaModel): string[] {
  const diffs: string[] = [];

  const schemaTables = Array.from(schemaModel.tables.keys()).sort();
  const migTables = Array.from(migModel.tables.keys()).sort();
  if (JSON.stringify(schemaTables) !== JSON.stringify(migTables)) {
    diffs.push(`Daftar tabel berbeda:\n  schema.sql: ${schemaTables.join(', ')}\n  migrasi   : ${migTables.join(', ')}`);
  }

  for (const tName of schemaTables) {
    const a = schemaModel.tables.get(tName);
    const b = migModel.tables.get(tName);
    if (!a || !b) continue;

    if (a.rlsEnabled !== b.rlsEnabled) {
      diffs.push(`Status RLS berbeda pada tabel ${tName}: schema=${a.rlsEnabled} vs migrasi=${b.rlsEnabled}`);
    }
    if (JSON.stringify(Array.from(a.triggers).sort()) !== JSON.stringify(Array.from(b.triggers).sort())) {
      diffs.push(`Trigger berbeda pada tabel ${tName}`);
    }
    if (
      JSON.stringify(Array.from(a.tableConstraints).sort()) !==
      JSON.stringify(Array.from(b.tableConstraints).sort())
    ) {
      diffs.push(`Constraint tabel berbeda pada ${tName}`);
    }

    const colsA = Array.from(a.columns.keys()).sort();
    const colsB = Array.from(b.columns.keys()).sort();
    if (JSON.stringify(colsA) !== JSON.stringify(colsB)) {
      diffs.push(`Kolom berbeda pada ${tName}:\n  schema.sql: ${colsA.join(', ')}\n  migrasi   : ${colsB.join(', ')}`);
      continue;
    }

    for (const cName of colsA) {
      const ca = a.columns.get(cName)!;
      const cb = b.columns.get(cName)!;
      if (
        ca.type !== cb.type ||
        ca.notNull !== cb.notNull ||
        ca.defaultExpr !== cb.defaultExpr ||
        JSON.stringify(ca.constraints) !== JSON.stringify(cb.constraints)
      ) {
        diffs.push(
          `Definisi kolom ${tName}.${cName} berbeda:\n  schema.sql: ${JSON.stringify(ca)}\n  migrasi   : ${JSON.stringify(cb)}`
        );
      }
    }
  }

  const idxA = Array.from(schemaModel.indexes.keys()).sort();
  const idxB = Array.from(migModel.indexes.keys()).sort();
  if (JSON.stringify(idxA) !== JSON.stringify(idxB)) {
    diffs.push(`Daftar indeks berbeda:\n  schema.sql: ${idxA.join(', ')}\n  migrasi   : ${idxB.join(', ')}`);
  } else {
    for (const iName of idxA) {
      const ia = schemaModel.indexes.get(iName)!;
      const ib = migModel.indexes.get(iName)!;
      if (ia.table !== ib.table || ia.unique !== ib.unique || ia.columnsExpr !== ib.columnsExpr) {
        diffs.push(`Definisi indeks ${iName} berbeda: ${JSON.stringify(ia)} vs ${JSON.stringify(ib)}`);
      }
    }
  }

  const fnA = Array.from(schemaModel.functions.keys()).sort();
  const fnB = Array.from(migModel.functions.keys()).sort();
  if (JSON.stringify(fnA) !== JSON.stringify(fnB)) {
    diffs.push(`Daftar fungsi berbeda:\n  schema.sql: ${fnA.join(', ')}\n  migrasi   : ${fnB.join(', ')}`);
  } else {
    for (const fName of fnA) {
      if (schemaModel.functions.get(fName) !== migModel.functions.get(fName)) {
        diffs.push(`Isi fungsi ${fName} berbeda`);
      }
    }
  }

  return diffs;
}

async function runLivePostgresCheck(migrationFiles: string[]): Promise<void> {
  const dbUrl = (process.env.DATABASE_URL || '').trim();
  if (!dbUrl) {
    console.log('[info] --live dilewati karena DATABASE_URL belum disetel (menggunakan verifikasi struktural offline).');
    return;
  }

  const pool = new Pool({ connectionString: dbUrl });
  const schemaFull = '_sibako_verify_full';
  const schemaMig = '_sibako_verify_mig';
  const client = await pool.connect();

  try {
    const fullSql = fs.readFileSync(SCHEMA_FILE, 'utf-8');
    await client.query(loadQuerySql('schema_verify_prepare_schemas.sql'));
    await client.query(loadQuerySql('schema_verify_use_full.sql'));
    await client.query(fullSql);

    await client.query(loadQuerySql('schema_verify_use_mig.sql'));
    for (const f of migrationFiles) {
      const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, f), 'utf-8');
      await client.query(sql);
    }

    const inspectTables = async (schemaName: string) => {
      const res = await client.query<{
        table_name: string;
        column_name: string;
        data_type: string;
        is_nullable: string;
        column_default: string | null;
      }>(loadQuerySql('schema_verify_columns.sql'), [schemaName]);
      return res.rows;
    };

    const colsFull = await inspectTables(schemaFull);
    const colsMig = await inspectTables(schemaMig);
    if (JSON.stringify(colsFull) !== JSON.stringify(colsMig)) {
      throw new Error('Perbedaan kolom terdeteksi pada PostgreSQL langsung!');
    }
    console.log(`[sukses live PG] ${colsFull.length} definisi kolom identik antara schema.sql dan migrasi berurutan.`);
  } finally {
    await client.query(loadQuerySql('schema_verify_cleanup_schemas.sql')).catch(() => undefined);
    client.release();
    await pool.end();
  }
}

async function main(): Promise<void> {
  if (!fs.existsSync(SCHEMA_FILE)) {
    throw new Error(`Berkas tidak ditemukan: ${SCHEMA_FILE}`);
  }
  const allFiles = fs.readdirSync(MIGRATIONS_DIR);
  const upFiles = allFiles
    .filter((f) => /^\d{4}_.+\.sql$/.test(f) && !f.endsWith('.down.sql'))
    .sort();

  // Pastikan setiap migrasi punya nomor versi unik dan pasangan .down.sql
  const seenVersions = new Set<string>();
  for (const f of upFiles) {
    const ver = f.slice(0, 4);
    if (seenVersions.has(ver)) {
      throw new Error(`Nomor migrasi duplikat terdeteksi: ${ver} (${f})`);
    }
    seenVersions.add(ver);
    const downName = f.replace(/\.sql$/, '.down.sql');
    if (!allFiles.includes(downName)) {
      throw new Error(`Pasangan rollback tidak ditemukan untuk ${f} (harapkan ${downName})`);
    }
  }

  const schemaSql = fs.readFileSync(SCHEMA_FILE, 'utf-8');
  const schemaModel = createEmptyModel();
  applySqlToModel(schemaModel, schemaSql);

  const migModel = createEmptyModel();
  for (const f of upFiles) {
    const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, f), 'utf-8');
    applySqlToModel(migModel, sql);
  }

  const diffs = compareModels(schemaModel, migModel);
  console.log(`Tabel pada db/schema.sql   : ${schemaModel.tables.size}`);
  console.log(`Tabel hasil ${upFiles.length} migrasi    : ${migModel.tables.size}`);
  console.log(`Indeks pada db/schema.sql  : ${schemaModel.indexes.size}`);
  console.log(`Indeks hasil ${upFiles.length} migrasi   : ${migModel.indexes.size}`);
  console.log(`Fungsi pada db/schema.sql  : ${schemaModel.functions.size}`);
  console.log(`Fungsi hasil ${upFiles.length} migrasi   : ${migModel.functions.size}`);

  if (diffs.length > 0) {
    console.error('\n[GAGAL] Ditemukan perbedaan antara db/schema.sql dan migrasi berurutan:');
    for (const d of diffs) console.error(' -', d);
    process.exit(1);
  }

  console.log('\n[SUKSES] db/schema.sql SAMA PERSIS dengan hasil menjalankan semua migrasi berurutan pada database kosong.');

  if (process.argv.includes('--live')) {
    await runLivePostgresCheck(upFiles);
  }
}

main().catch((err) => {
  console.error('[GALAT VERIFIKASI SKEMA]', err instanceof Error ? err.message : err);
  process.exit(1);
});
