import crypto from 'crypto';
import type {
  AkunItem,
  AspekPengembangan,
  ConfItem,
  F3Row,
  F3Summary,
  JenisKompetensi,
  LevelKompetensi,
  PrioritasLevel,
} from '../../src/types/simKompetensi.js';
import {
  kategoriSkor,
  metodeSaran,
  num,
  slugKeb,
} from '../../src/utils/calculations.js';
import type { DbSessionContext } from './types.js';

export const DEFAULT_PAGE_SIZE = 50;
export const MAX_PAGE_SIZE = 50;

export function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`;
}

export function safeStr(val: unknown, maxLen = 500): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

export function clampNum(val: unknown, min: number, max: number, fallback = min): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

export function normalizePageParams(page?: number, pageSize?: number): {
  page: number;
  pageSize: number;
  offset: number;
} {
  const safePage = Math.max(1, Math.floor(Number(page) || 1));
  const safeSize = Math.min(MAX_PAGE_SIZE, Math.max(1, Math.floor(Number(pageSize) || DEFAULT_PAGE_SIZE)));
  return {
    page: safePage,
    pageSize: safeSize,
    offset: (safePage - 1) * safeSize,
  };
}

export function sanitizeSearchKeyword(raw: string | undefined): string {
  if (!raw) return '';
  return raw
    .trim()
    .slice(0, 100)
    .replace(/[,()*%\\]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function systemAuthCtx(): DbSessionContext {
  return { id: 'system', role: 'system_auth', opd: '', nip: '' };
}

export function akunToCtx(akun: AkunItem): DbSessionContext {
  return {
    id: akun.id,
    role: akun.role,
    opd: akun.opd || '',
    nip: akun.nip || '',
  };
}

export interface RawF3GroupRow {
  kebutuhan: string;
  jenis: string;
  aspek: string;
  jOpd: number;
  n: number;
  avg: number;
  final?: string;
  level?: string;
}

export function buildF3SummaryFromGroups(
  groups: RawF3GroupRow[],
  opdCount: number,
  conf: ConfItem
): F3Summary {
  const totalOpd = Math.max(1, opdCount);
  const validAvgs = groups.filter((r) => num(r.avg) > 0).map((r) => num(r.avg));
  const rataSemua = validAvgs.length
    ? validAvgs.reduce((a, b) => a + b, 0) / validAvgs.length
    : 0;

  const rows: F3Row[] = groups.map((r) => {
    const avg = Math.round(num(r.avg) * 10) / 10;
    const jOpd = Math.max(0, Number(r.jOpd) || 0);
    const kat = kategoriSkor(avg, conf);
    const porsi = jOpd / totalOpd;
    const saran: PrioritasLevel =
      kat === 'Tinggi' || (porsi >= conf.porsiTinggi && avg >= rataSemua)
        ? 'Tinggi'
        : kat === 'Sedang' || porsi >= conf.porsiSedang
        ? 'Sedang'
        : 'Rendah';

    return {
      kebutuhan: r.kebutuhan,
      jenis: (r.jenis as JenisKompetensi) || 'Teknis',
      aspek: (r.aspek as AspekPengembangan) || 'Pengetahuan',
      jOpd,
      n: Number(r.n) || 0,
      avg,
      kat,
      saran,
      final: (r.final as '' | PrioritasLevel) || '',
      level: (r.level as '' | LevelKompetensi) || '',
      metode: metodeSaran(r.aspek),
      porsi,
    };
  });

  const ord: Record<PrioritasLevel, number> = { Tinggi: 0, Sedang: 1, Rendah: 2 };
  rows.sort(
    (a, b) =>
      ord[a.final || a.saran] - ord[b.final || b.saran] ||
      b.avg - a.avg ||
      a.kebutuhan.localeCompare(b.kebutuhan)
  );

  return { rows, rataSemua, totalOpd };
}

export function toNullableNum(val: unknown): number | null {
  if (val === '' || val === null || val === undefined) return null;
  const n = Number(val);
  return Number.isFinite(n) ? n : null;
}

export function slugKebSafe(text: string): string {
  return slugKeb(text);
}
