import type {
  AkunItem,
  AttachmentMeta,
  AuditLogItem,
  BackupHistoryItem,
  CollectionName,
  ConfItem,
  F3Summary,
  IdpItem,
  IdpPagedResponse,
  PagedResponse,
  PegawaiItem,
  ProfilItem,
  ScopedDataset,
} from '../../src/types/simKompetensi.js';
import {
  computeDashboardAggregate,
  computeF3,
  DEFAULT_CONF,
  mergeConf,
  num,
  slugKeb,
} from '../../src/utils/calculations.js';
import { bootstrapInitialAdminIfEmpty, createSeedDatabase, type AuthCredential, type DatabaseState } from '../seed.js';
import {
  clampNum,
  makeId,
  normalizePageParams,
  safeStr,
  sanitizeSearchKeyword,
} from './helpers.js';
import type {
  DbRepository,
  DbSessionContext,
  IdpQuery,
  PegawaiImportInputRow,
  PegawaiQuery,
  ProfilQuery,
} from './types.js';

export class MemoryDbRepository implements DbRepository {
  readonly driver = 'memory' as const;
  private state: DatabaseState;
  private activeSessions = new Map<string, { uid: string; exp: number; revokedAt: string | null }>();

  constructor(initialState?: DatabaseState) {
    this.state = initialState || createSeedDatabase();
  }

  async initialize(): Promise<void> {
    bootstrapInitialAdminIfEmpty(this.state);
  }

  async findCredentialByEmail(email: string): Promise<(AuthCredential & AkunItem) | null> {
    const clean = email.trim().toLowerCase();
    const cred = this.state.credentials.find((c) => c.email.toLowerCase() === clean);
    if (!cred) return null;
    const akun = this.state.akun.find((a) => a.id === cred.uid);
    if (!akun) return null;
    return { ...akun, ...cred };
  }

  async findAkunById(id: string): Promise<AkunItem | null> {
    return this.state.akun.find((a) => a.id === id) || null;
  }

  async countAkun(): Promise<number> {
    return this.state.akun.length;
  }

  async createAkunWithCredential(akun: AkunItem, cred: AuthCredential): Promise<AkunItem> {
    const cleanAkun = {
      ...akun,
      email: akun.email.toLowerCase(),
      mustChangePassword: Boolean(akun.mustChangePassword),
    };
    this.state.akun.push(cleanAkun);
    this.state.credentials.push({ ...cred, email: cred.email.toLowerCase() });
    return cleanAkun;
  }

  async updatePassword(
    uid: string,
    passwordHash: string,
    salt: string,
    mustChangePassword: boolean
  ): Promise<AkunItem | null> {
    const credIdx = this.state.credentials.findIndex((c) => c.uid === uid);
    const akunIdx = this.state.akun.findIndex((a) => a.id === uid);
    if (credIdx === -1 || akunIdx === -1) return null;
    this.state.credentials[credIdx] = {
      ...this.state.credentials[credIdx],
      passwordHash,
      salt,
    };
    this.state.akun[akunIdx] = {
      ...this.state.akun[akunIdx],
      mustChangePassword,
    };
    return this.state.akun[akunIdx];
  }

  async createSession(jti: string, uid: string, expiresAtIso: string): Promise<void> {
    this.activeSessions.set(jti, {
      uid,
      exp: new Date(expiresAtIso).getTime(),
      revokedAt: null,
    });
  }

  async revokeSession(jti: string, uid: string, expiresAtIso: string): Promise<void> {
    const exp = new Date(expiresAtIso).getTime();
    const nowIso = new Date().toISOString();
    if (!this.state.revokedSessions.some((r) => r.jti === jti)) {
      this.state.revokedSessions.push({ jti, uid, exp, revokedAt: nowIso });
    }
    const existing = this.activeSessions.get(jti);
    if (existing) {
      existing.revokedAt = nowIso;
    } else {
      this.activeSessions.set(jti, { uid, exp, revokedAt: nowIso });
    }
  }

  async revokeAllUserSessions(uid: string, exceptJti?: string): Promise<void> {
    const nowIso = new Date().toISOString();
    for (const [jti, s] of this.activeSessions.entries()) {
      if (s.uid !== uid || (exceptJti && jti === exceptJti)) continue;
      s.revokedAt = nowIso;
      if (!this.state.revokedSessions.some((r) => r.jti === jti)) {
        this.state.revokedSessions.push({ jti, uid, exp: s.exp, revokedAt: nowIso });
      }
    }
  }

  async isSessionRevoked(jti: string): Promise<boolean> {
    if (this.state.revokedSessions.some((r) => r.jti === jti)) return true;
    const sess = this.activeSessions.get(jti);
    return Boolean(sess?.revokedAt);
  }

  async pruneExpiredSessions(): Promise<void> {
    const now = Date.now();
    this.state.revokedSessions = this.state.revokedSessions.filter((r) => r.exp > now);
    for (const [jti, s] of this.activeSessions.entries()) {
      if (s.exp <= now) this.activeSessions.delete(jti);
    }
  }

  async pingHealth(): Promise<{ ok: boolean; serverTime: string }> {
    return { ok: true, serverTime: new Date().toISOString() };
  }

  async getConf(): Promise<ConfItem> {
    return mergeConf(this.state.conf.find((c) => c.id === 'main') || DEFAULT_CONF);
  }

  async upsertConf(_ctx: DbSessionContext, conf: ConfItem): Promise<ConfItem> {
    const next = mergeConf(conf);
    this.state.conf = [next];
    return next;
  }

  async addAudit(_ctx: DbSessionContext, entry: AuditLogItem): Promise<void> {
    this.state.auditLogs.unshift({
      ...entry,
      summary: entry.summary.slice(0, 300),
    });
    if (this.state.auditLogs.length > 1000) {
      this.state.auditLogs = this.state.auditLogs.slice(0, 1000);
    }
  }

  async listAudit(): Promise<AuditLogItem[]> {
    return this.state.auditLogs.slice(0, 1000);
  }

  private getArr(col: CollectionName): Array<Record<string, unknown>> {
    return this.state[col] as unknown as Array<Record<string, unknown>>;
  }

  async listCollection(ctx: DbSessionContext, col: CollectionName): Promise<Array<Record<string, unknown>>> {
    if (col === 'conf') {
      return [(await this.getConf()) as unknown as Record<string, unknown>];
    }
    const arr = this.getArr(col);
    if (ctx.role === 'opd') {
      if (col === 'opd') return arr.filter((r) => r.nama === ctx.opd);
      if (col === 'pegawai' || col === 'profil' || col === 'idp' || col === 'klar') {
        return arr.filter((r) => r.opd === ctx.opd);
      }
    }
    if (ctx.role === 'asn') {
      if (col === 'pegawai' || col === 'idp') {
        return ctx.nip ? arr.filter((r) => r.nip === ctx.nip) : [];
      }
    }
    return arr;
  }

  async findById(
    _ctx: DbSessionContext,
    col: CollectionName,
    id: string
  ): Promise<Record<string, unknown> | null> {
    return this.getArr(col).find((r) => String(r.id) === id) || null;
  }

  async findPegawaiByNip(_ctx: DbSessionContext, nip: string): Promise<PegawaiItem | null> {
    return this.state.pegawai.find((p) => p.nip === nip) || null;
  }

  async upsertItem(
    ctx: DbSessionContext,
    col: CollectionName,
    item: Record<string, unknown>
  ): Promise<Record<string, unknown>> {
    if (col === 'conf') {
      return (await this.upsertConf(ctx, item as unknown as ConfItem)) as unknown as Record<string, unknown>;
    }
    const arr = this.getArr(col);
    const id = col === 'kebprio' ? String(item.id || slugKeb(String(item.kebutuhan || ''))) : String(item.id);
    const nextItem = { ...item, id };
    const idx = arr.findIndex((r) => String(r.id) === id);
    if (idx >= 0) {
      arr[idx] = nextItem;
    } else if (col === 'idp' || col === 'klar' || col === 'f9') {
      arr.unshift(nextItem);
    } else {
      arr.push(nextItem);
    }
    return nextItem;
  }

  async deleteItem(_ctx: DbSessionContext, col: CollectionName, id: string): Promise<boolean> {
    if (col === 'conf') return false;
    const arr = this.getArr(col);
    const idx = arr.findIndex((r) => String(r.id) === id);
    if (idx === -1) return false;
    arr.splice(idx, 1);
    if (col === 'akun') {
      this.state.credentials = this.state.credentials.filter((c) => c.uid !== id);
      this.state.revokedSessions = this.state.revokedSessions.filter((r) => r.uid !== id);
    }
    return true;
  }

  async listPegawaiPaged(ctx: DbSessionContext, query: PegawaiQuery): Promise<PagedResponse<PegawaiItem>> {
    const { page, pageSize, offset } = normalizePageParams(query.page, query.pageSize);
    const opdFilter = ctx.role === 'opd' ? ctx.opd || '__none__' : safeStr(query.opd, 200);
    const nipFilter = ctx.role === 'asn' ? ctx.nip || '__none__' : safeStr(query.nip, 30);
    const statusFilter = safeStr(query.status, 20);
    const q = sanitizeSearchKeyword(query.search).toLowerCase();

    const filtered = this.state.pegawai
      .filter((p) => {
        if (opdFilter && p.opd !== opdFilter) return false;
        if (nipFilter && p.nip !== nipFilter) return false;
        if (statusFilter && p.status !== statusFilter) return false;
        if (
          q &&
          !`${p.nama} ${p.nip} ${p.jabatan} ${p.opd}`.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => a.opd.localeCompare(b.opd) || a.nama.localeCompare(b.nama));

    return {
      items: filtered.slice(offset, offset + pageSize),
      total: filtered.length,
      page,
      pageSize,
    };
  }

  async lookupPegawai(
    ctx: DbSessionContext,
    params: { opd?: string; nip?: string; search?: string; limit?: number }
  ): Promise<PegawaiItem[]> {
    const opdFilter = ctx.role === 'opd' ? ctx.opd || '__none__' : safeStr(params.opd, 200);
    const nipFilter = ctx.role === 'asn' ? ctx.nip || '__none__' : safeStr(params.nip, 30);
    const q = sanitizeSearchKeyword(params.search).toLowerCase();
    const limit = Math.min(50, Math.max(1, Math.floor(Number(params.limit) || 50)));

    return this.state.pegawai
      .filter((p) => {
        if (opdFilter && p.opd !== opdFilter) return false;
        if (nipFilter && p.nip !== nipFilter) return false;
        if (q && !`${p.nama} ${p.nip} ${p.opd}`.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => a.opd.localeCompare(b.opd) || a.nama.localeCompare(b.nama))
      .slice(0, limit);
  }

  async listProfilPaged(ctx: DbSessionContext, query: ProfilQuery): Promise<PagedResponse<ProfilItem>> {
    const { page, pageSize, offset } = normalizePageParams(query.page, query.pageSize);
    const opdFilter = ctx.role === 'opd' ? ctx.opd || '__none__' : safeStr(query.opd, 200);
    const q = sanitizeSearchKeyword(query.search).toLowerCase();

    const filtered = this.state.profil
      .filter((p) => {
        if (opdFilter && p.opd !== opdFilter) return false;
        if (q && !`${p.nama} ${p.opd} ${p.kebutuhan}`.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => a.opd.localeCompare(b.opd) || a.nama.localeCompare(b.nama) || a.kebutuhan.localeCompare(b.kebutuhan));

    return {
      items: filtered.slice(offset, offset + pageSize),
      total: filtered.length,
      page,
      pageSize,
    };
  }

  async listIdpPaged(ctx: DbSessionContext, query: IdpQuery): Promise<IdpPagedResponse> {
    const { page, pageSize, offset } = normalizePageParams(query.page, query.pageSize);
    const opdFilter = ctx.role === 'opd' ? ctx.opd || '__none__' : safeStr(query.opd, 200);
    const nipFilter = ctx.role === 'asn' ? ctx.nip || '__none__' : safeStr(query.nip, 30);
    const levelFilter = safeStr(query.level, 40);
    const q = sanitizeSearchKeyword(query.search).toLowerCase();

    const filtered = this.state.idp.filter((i) => {
      if (opdFilter && i.opd !== opdFilter) return false;
      if (nipFilter && i.nip !== nipFilter) return false;
      if (levelFilter && i.level !== levelFilter) return false;
      if (q && !`${i.nama} ${i.opd} ${i.kompetensi} ${i.kelompok || ''}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });

    const approvedList = filtered.filter((i) => i.keputusan === 'Disetujui');
    const jpRencana = approvedList.reduce((a, i) => a + num(i.jp), 0);
    const jpReal = approvedList.reduce((a, i) => a + num(i.realJp), 0);

    const byLevel = new Map<string, { count: number; jr: number; jl: number }>();
    const byKel = new Map<string, { count: number; jr: number; jl: number }>();
    for (const i of approvedList) {
      const lv = i.level || '';
      const curLv = byLevel.get(lv) || { count: 0, jr: 0, jl: 0 };
      curLv.count += 1;
      curLv.jr += num(i.jp);
      curLv.jl += num(i.realJp);
      byLevel.set(lv, curLv);

      const kel = (i.kelompok || '').trim() || '(belum diisi)';
      const curKel = byKel.get(kel) || { count: 0, jr: 0, jl: 0 };
      curKel.count += 1;
      curKel.jr += num(i.jp);
      curKel.jl += num(i.realJp);
      byKel.set(kel, curKel);
    }

    return {
      items: filtered.slice(offset, offset + pageSize),
      total: filtered.length,
      page,
      pageSize,
      summary: {
        total: filtered.length,
        approved: approvedList.length,
        jpRencana,
        jpReal,
      },
      recapLevel: Array.from(byLevel.entries()).map(([level, v]) => ({ level, ...v })),
      recapKelompok: Array.from(byKel.entries())
        .map(([kelompok, v]) => ({ kelompok, ...v }))
        .sort((a, b) => b.count - a.count || a.kelompok.localeCompare(b.kelompok)),
    };
  }

  async getF3Summary(ctx: DbSessionContext): Promise<F3Summary> {
    const confMain = await this.getConf();
    if (ctx.role === 'opd') {
      const opdList = ctx.opd ? this.state.opd.filter((o) => o.nama === ctx.opd) : [];
      const profList = ctx.opd ? this.state.profil.filter((p) => p.opd === ctx.opd) : [];
      return computeF3(profList, opdList, this.state.kebprio, confMain);
    }
    return computeF3(this.state.profil, this.state.opd, this.state.kebprio, confMain);
  }

  async getScopedDataset(akun: AkunItem): Promise<ScopedDataset> {
    const confMain = await this.getConf();
    const aggregate = computeDashboardAggregate({
      opd: this.state.opd,
      pegawai: this.state.pegawai,
      profil: this.state.profil,
      kebprio: this.state.kebprio,
      program: this.state.program,
      idp: this.state.idp,
      f8: this.state.f8,
      f9: this.state.f9,
      tugas: this.state.tugas,
      klar: this.state.klar,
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
        pegawaiTotal: 0,
        profilTotal: 0,
        idpTotal: 0,
        pegawaiCountByOpd: {},
        f3Summary: { rows: [], rataSemua: 0, totalOpd: 1 },
      };
    }

    if (role === 'asn') {
      const myPegawai = akun.nip ? this.state.pegawai.filter((p) => p.nip === akun.nip) : [];
      const myIdp = akun.nip ? this.state.idp.filter((i) => i.nip === akun.nip) : [];
      const myIdpIds = new Set(myIdp.map((i) => i.id));
      return {
        opd: [],
        pegawai: myPegawai,
        profil: [],
        kebprio: [],
        program: [],
        idp: myIdp.slice(0, 50),
        f8: [],
        f9: [],
        tim: [],
        tugas: this.state.tugas,
        forum: [],
        dok: [],
        klar: [],
        akun: [],
        conf: [confMain],
        attachments: this.state.attachments.filter((a) => a.targetType === 'idp' && myIdpIds.has(a.targetId)),
        auditLogs: [],
        aggregate,
        me: akun,
        pegawaiTotal: myPegawai.length,
        profilTotal: 0,
        idpTotal: myIdp.length,
        pegawaiCountByOpd: {},
        f3Summary: { rows: [], rataSemua: 0, totalOpd: 1 },
      };
    }

    const opdFilter = role === 'opd' ? akun.opd || '__none__' : '';
    const ctx: DbSessionContext = { id: akun.id, role, opd: akun.opd || '', nip: akun.nip || '' };
    const [pegPaged, profilPaged, idpPaged, f3Summary] = await Promise.all([
      this.listPegawaiPaged(ctx, { opd: opdFilter, page: 1, pageSize: 50 }),
      this.listProfilPaged(ctx, { opd: opdFilter, page: 1, pageSize: 50 }),
      this.listIdpPaged(ctx, { opd: opdFilter, page: 1, pageSize: 50 }),
      this.getF3Summary(ctx),
    ]);

    const scopedPegawaiAll = role === 'opd' ? this.state.pegawai.filter((p) => p.opd === opdFilter) : this.state.pegawai;
    const pegawaiCountByOpd: Record<string, number> = {};
    for (const p of scopedPegawaiAll) {
      pegawaiCountByOpd[p.opd] = (pegawaiCountByOpd[p.opd] || 0) + 1;
    }

    const opdIdps = role === 'opd' ? this.state.idp.filter((i) => i.opd === opdFilter) : this.state.idp;
    const opdIdpIds = new Set(opdIdps.map((i) => i.id));

    return {
      opd: role === 'opd' ? this.state.opd.filter((o) => o.nama === opdFilter) : this.state.opd,
      pegawai: pegPaged.items,
      profil: profilPaged.items,
      kebprio: this.state.kebprio,
      program: this.state.program,
      idp: idpPaged.items,
      f8: this.state.f8,
      f9: this.state.f9,
      tim: this.state.tim,
      tugas: this.state.tugas,
      forum: this.state.forum,
      dok: this.state.dok,
      klar: role === 'opd' ? this.state.klar.filter((k) => k.opd === opdFilter) : this.state.klar,
      akun: role === 'admin' ? this.state.akun : [],
      conf: [confMain],
      attachments:
        role === 'opd'
          ? this.state.attachments.filter((a) => a.targetType === 'dok' || (a.targetType === 'idp' && opdIdpIds.has(a.targetId)))
          : this.state.attachments,
      auditLogs: role === 'admin' ? this.state.auditLogs : [],
      aggregate,
      me: akun,
      pegawaiTotal: pegPaged.total,
      profilTotal: profilPaged.total,
      idpTotal: idpPaged.total,
      pegawaiCountByOpd,
      f3Summary,
    };
  }

  async ensureOpdBatch(
    _ctx: DbSessionContext,
    opds: Array<{ id: string; nama: string; catatan: string }>
  ): Promise<number> {
    let added = 0;
    for (const item of opds) {
      if (!this.state.opd.some((o) => o.nama.toLowerCase() === item.nama.toLowerCase())) {
        this.state.opd.push({
          id: item.id,
          nama: item.nama,
          kontak: '',
          c1: false,
          c2: false,
          c3: false,
          c4: false,
          catatan: item.catatan,
        });
        added += 1;
      }
    }
    return added;
  }

  async importPegawaiBatch(
    _ctx: DbSessionContext,
    rows: PegawaiImportInputRow[],
    roleScopeOpd?: string
  ): Promise<{ inserted: number; updated: number; skipped: number; errors: string[] }> {
    const opdSet = new Set(this.state.opd.map((o) => o.nama));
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
      if (roleScopeOpd) {
        if (opd && opd !== roleScopeOpd) {
          skipped += 1;
          errors.push(`Baris impor ke-${i + 1}: OPD tidak sesuai kewenangan Admin OPD.`);
          continue;
        }
        opd = roleScopeOpd;
      } else if (!opdSet.has(opd)) {
        skipped += 1;
        errors.push(`Baris impor ke-${i + 1}: OPD "${opd}" belum terdaftar.`);
        continue;
      }

      const idx = this.state.pegawai.findIndex((p) => p.nip === nip);
      if (idx >= 0) {
        const cur = this.state.pegawai[idx];
        if (roleScopeOpd && cur.opd !== roleScopeOpd) {
          skipped += 1;
          errors.push(`Baris impor ke-${i + 1}: NIP sudah terdaftar di OPD lain.`);
          continue;
        }
        this.state.pegawai[idx] = {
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
          demo: false,
        };
        updated += 1;
      } else {
        this.state.pegawai.push({
          id: r.id || makeId('g'),
          nama,
          nip,
          opd,
          status: r.status === 'PPPK' ? 'PPPK' : 'PNS',
          jabatan: safeStr(r.jabatan, 160),
          pendidikan: safeStr(r.pendidikan, 80),
          jpLalu: r.jpLalu !== undefined && r.jpLalu !== '' ? clampNum(r.jpLalu, 0, 1000, 0) : '',
          demo: false,
        });
        inserted += 1;
      }
    }

    return { inserted, updated, skipped, errors };
  }

  async clearDemoData(): Promise<number> {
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
      const arr = this.getArr(c);
      const before = arr.length;
      const kept = arr.filter((item) => !item.demo);
      removed += before - kept.length;
      (this.state[c] as unknown) = kept;
    }
    return removed;
  }

  async resetDemoData(): Promise<void> {
    const existingAkun = this.state.akun;
    const existingCreds = this.state.credentials;
    const existingRevoked = this.state.revokedSessions;
    const seeded = createSeedDatabase();
    if (existingAkun.length > 0) {
      seeded.akun = existingAkun;
      seeded.credentials = existingCreds;
      seeded.revokedSessions = existingRevoked;
    }
    this.state = seeded;
  }

  async listAttachments(ctx: DbSessionContext): Promise<AttachmentMeta[]> {
    const all = this.state.attachments;
    if (ctx.role === 'admin' || ctx.role === 'pimpinan') return all;
    if (ctx.role === 'opd') {
      const idSet = new Set(this.state.idp.filter((i) => i.opd === ctx.opd).map((i) => i.id));
      return all.filter((a) => a.targetType === 'dok' || (a.targetType === 'idp' && idSet.has(a.targetId)));
    }
    if (ctx.role === 'asn') {
      const idSet = new Set(this.state.idp.filter((i) => i.nip === ctx.nip).map((i) => i.id));
      return all.filter((a) => a.targetType === 'idp' && idSet.has(a.targetId));
    }
    return [];
  }

  async findAttachmentById(_ctx: DbSessionContext, id: string): Promise<AttachmentMeta | null> {
    return this.state.attachments.find((a) => a.id === id) || null;
  }

  async insertAttachment(_ctx: DbSessionContext, att: AttachmentMeta): Promise<AttachmentMeta> {
    this.state.attachments.unshift(att);
    return att;
  }

  async deleteAttachment(_ctx: DbSessionContext, id: string): Promise<boolean> {
    const idx = this.state.attachments.findIndex((a) => a.id === id);
    if (idx === -1) return false;
    this.state.attachments.splice(idx, 1);
    return true;
  }

  async listBackupHistory(): Promise<BackupHistoryItem[]> {
    return (this.state.backupHistory || []).slice(0, 200);
  }

  async recordBackupHistory(
    _ctx: DbSessionContext,
    entry: Omit<BackupHistoryItem, 'id' | 'createdAt'>
  ): Promise<BackupHistoryItem> {
    const item: BackupHistoryItem = {
      id: makeId('bak'),
      createdAt: new Date().toISOString(),
      ...entry,
    };
    if (!Array.isArray(this.state.backupHistory)) {
      this.state.backupHistory = [];
    }
    this.state.backupHistory.unshift(item);
    return item;
  }

  async exportBackupPayload(): Promise<Record<string, unknown[]>> {
    return {
      opd: structuredClone(this.state.opd),
      pegawai: structuredClone(this.state.pegawai),
      profil: structuredClone(this.state.profil),
      kebprio: structuredClone(this.state.kebprio),
      program: structuredClone(this.state.program),
      idp: structuredClone(this.state.idp),
      f8: structuredClone(this.state.f8),
      f9: structuredClone(this.state.f9),
      tim: structuredClone(this.state.tim),
      tugas: structuredClone(this.state.tugas),
      forum: structuredClone(this.state.forum),
      dok: structuredClone(this.state.dok),
      klar: structuredClone(this.state.klar),
      attachments: structuredClone(this.state.attachments),
    };
  }

  async restoreBackupPayload(
    _ctx: DbSessionContext,
    payload: Record<string, unknown>
  ): Promise<Record<string, number>> {
    const counts: Record<string, number> = {};
    const keys = [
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
      'attachments',
    ] as const;

    for (const k of keys) {
      const rawArr = Array.isArray(payload[k]) ? (payload[k] as Array<Record<string, unknown>>) : [];
      if (k === 'pegawai') {
        const seenNip = new Set<string>();
        const deduped: Array<Record<string, unknown>> = [];
        for (const row of rawArr) {
          const nip = safeStr(row?.nip, 30).replace(/[\s']/g, '');
          if (!nip || seenNip.has(nip)) continue;
          seenNip.add(nip);
          deduped.push({ ...row, nip, id: safeStr(row?.id, 80) || makeId('g') });
        }
        (this.state.pegawai as unknown) = deduped;
        counts[k] = deduped.length;
      } else {
        const cleaned = rawArr.map((row) => ({ ...row, id: safeStr(row?.id, 80) || makeId(k.slice(0, 2)) }));
        (this.state[k] as unknown) = cleaned;
        counts[k] = cleaned.length;
      }
    }
    return counts;
  }
}
