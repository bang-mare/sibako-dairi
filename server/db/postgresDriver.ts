import crypto from 'crypto';
import { Pool, type PoolClient } from 'pg';
import type {
  AkunItem,
  AttachmentMeta,
  AuditLogItem,
  BackupHistoryItem,
  CollectionName,
  ConfItem,
  DashboardAggregate,
  DokItem,
  F3Summary,
  F8Item,
  F9Item,
  ForumItem,
  IdpItem,
  IdpPagedResponse,
  JenisKompetensi,
  KebPrioItem,
  KlarItem,
  OpdItem,
  PagedResponse,
  PegawaiItem,
  ProfilItem,
  ProgramItem,
  ScopedDataset,
  TimItem,
  TugasItem,
} from '../../src/types/simKompetensi.js';
import {
  computeF7,
  computeJadwalMundur,
  DEFAULT_CONF,
  JENIS_KOMPETENSI,
  mergeConf,
  num,
  slugKeb,
} from '../../src/utils/calculations.js';
import { hashPassword, type AuthCredential } from '../seed.js';
import { loadDbScriptSql, loadQuerySql } from '../sqlLoader.js';
import {
  akunToCtx,
  buildF3SummaryFromGroups,
  clampNum,
  makeId,
  normalizePageParams,
  safeStr,
  sanitizeSearchKeyword,
  systemAuthCtx,
  toNullableNum,
  type RawF3GroupRow,
} from './helpers.js';
import type {
  DbRepository,
  DbSessionContext,
  IdpQuery,
  PegawaiImportInputRow,
  PegawaiQuery,
  ProfilQuery,
} from './types.js';

function normalizePgValue<T extends Record<string, unknown>>(row: T): T {
  return row;
}

function mapPegawaiRow(r: Record<string, unknown>): PegawaiItem {
  return {
    id: String(r.id),
    nama: String(r.nama || ''),
    nip: String(r.nip || ''),
    opd: String(r.opd || ''),
    status: r.status === 'PPPK' ? 'PPPK' : 'PNS',
    jabatan: String(r.jabatan || ''),
    pendidikan: String(r.pendidikan || ''),
    jpLalu: r.jpLalu === null || r.jpLalu === undefined || r.jpLalu === '' ? '' : Number(r.jpLalu),
    demo: Boolean(r.demo),
  };
}

function mapProfilRow(r: Record<string, unknown>): ProfilItem {
  return {
    id: String(r.id),
    pegawaiId: String(r.pegawaiId || ''),
    nama: String(r.nama || ''),
    nip: String(r.nip || ''),
    opd: String(r.opd || ''),
    kebutuhan: String(r.kebutuhan || ''),
    jenis: (r.jenis as ProfilItem['jenis']) || 'Teknis',
    aspek: (r.aspek as ProfilItem['aspek']) || 'Pengetahuan',
    skorK: r.skorK === null || r.skorK === undefined ? '' : Number(r.skorK),
    skorKinerja: r.skorKinerja === null || r.skorKinerja === undefined ? '' : Number(r.skorKinerja),
    level: (r.level as ProfilItem['level']) || 'Operasional',
    catatan: String(r.catatan || ''),
    demo: Boolean(r.demo),
  };
}

function mapProgramRow(r: Record<string, unknown>): ProgramItem {
  return {
    id: String(r.id),
    kebutuhan: String(r.kebutuhan || ''),
    jenis: (r.jenis as ProgramItem['jenis']) || 'Teknis',
    level: (r.level as ProgramItem['level']) || 'Operasional',
    tujuan: String(r.tujuan || ''),
    sasaran: String(r.sasaran || ''),
    metode: String(r.metode || 'Pengalaman'),
    jalur: String(r.jalur || 'Pelatihan Nonklasikal'),
    penyelenggara: String(r.penyelenggara || 'BKPSDM'),
    p1: r.p1 === null || r.p1 === undefined ? '' : Number(r.p1),
    p2: r.p2 === null || r.p2 === undefined ? '' : Number(r.p2),
    p3: r.p3 === null || r.p3 === undefined ? '' : Number(r.p3),
    p4: r.p4 === null || r.p4 === undefined ? '' : Number(r.p4),
    p5: r.p5 === null || r.p5 === undefined ? '' : Number(r.p5),
    biaya: r.biaya === null || r.biaya === undefined ? '' : Number(r.biaya),
    statusCLO: String(r.statusCLO || 'Belum diperiksa'),
    statusTetap: String(r.statusTetap || 'Belum'),
    catatan: String(r.catatan || ''),
    realPeserta: r.realPeserta === null || r.realPeserta === undefined ? '' : Number(r.realPeserta),
    jpRencana: r.jpRencana === null || r.jpRencana === undefined ? '' : Number(r.jpRencana),
    jpReal: r.jpReal === null || r.jpReal === undefined ? '' : Number(r.jpReal),
    angRencana: r.angRencana === null || r.angRencana === undefined ? '' : Number(r.angRencana),
    angReal: r.angReal === null || r.angReal === undefined ? '' : Number(r.angReal),
    waktuOk: (r.waktuOk as ProgramItem['waktuOk']) || '',
    metodeOk: (r.metodeOk as ProgramItem['metodeOk']) || '',
    kendala: String(r.kendala || ''),
    rek: String(r.rek || ''),
    demo: Boolean(r.demo),
  };
}

function mapIdpRow(r: Record<string, unknown>): IdpItem {
  return {
    id: String(r.id),
    pegawaiId: String(r.pegawaiId || ''),
    nama: String(r.nama || ''),
    nip: String(r.nip || ''),
    opd: String(r.opd || ''),
    kompetensi: String(r.kompetensi || ''),
    bentuk: (r.bentuk as IdpItem['bentuk']) || 'Pengetahuan',
    jp: r.jp === null || r.jp === undefined ? '' : Number(r.jp),
    triwulan: String(r.triwulan || 'I'),
    level: (r.level as IdpItem['level']) || 'Teknis',
    formal: String(r.formal || ''),
    sosial: String(r.sosial || ''),
    pengalaman: String(r.pengalaman || ''),
    kelompok: String(r.kelompok || ''),
    skp: String(r.skp || ''),
    keputusan: String(r.keputusan || 'Belum'),
    catatanV: String(r.catatanV || ''),
    realJp: r.realJp === null || r.realJp === undefined ? '' : Number(r.realJp),
    statusReal: String(r.statusReal || ''),
    dampak: String(r.dampak || ''),
    tautanBukti: String(r.tautanBukti || ''),
    keteranganBukti: String(r.keteranganBukti || ''),
    demo: Boolean(r.demo),
  };
}

function mapDokRow(r: Record<string, unknown>): DokItem {
  return {
    id: String(r.id),
    nama: String(r.nama || ''),
    jenis: String(r.jenis || 'Dokumen'),
    status: String(r.status || 'Belum'),
    nomor: String(r.nomor || ''),
    tanggal: String(r.tanggal || ''),
    catatan: String(r.catatan || ''),
    tautanBukti: String(r.tautanBukti || ''),
    keteranganBukti: String(r.keteranganBukti || ''),
    demo: Boolean(r.demo),
  };
}

export class PostgresDbRepository implements DbRepository {
  readonly driver = 'postgres' as const;
  private pool: Pool;

  constructor(connectionString: string, sslMode?: string) {
    const cleanUrl = connectionString.trim();
    if (!cleanUrl) {
      throw new Error('DATABASE_URL belum diatur untuk driver postgres.');
    }
    const mode = (sslMode || '').trim().toLowerCase();
    const ssl =
      mode === 'require' || mode === 'verify-full'
        ? { rejectUnauthorized: mode === 'verify-full' }
        : mode === 'disable'
        ? false
        : cleanUrl.includes('supabase.co') || cleanUrl.includes('pooler.supabase.com')
        ? { rejectUnauthorized: false }
        : undefined;
    this.pool = new Pool({ connectionString: cleanUrl, ssl });
    this.pool.on('error', (err) => {
      console.error('[PG POOL ERROR]', err?.message || err);
    });
  }

  private async withSession<T>(
    ctx: DbSessionContext | null | undefined,
    fn: (client: PoolClient) => Promise<T>
  ): Promise<T> {
    const client = await this.pool.connect();
    try {
      await client.query(loadQuerySql('tx_begin.sql'));
      await client.query(loadQuerySql('session_set_context.sql'), [
        ctx?.id || '',
        ctx?.role || 'belum',
        ctx?.opd || '',
        ctx?.nip || '',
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

  private adminCtx(): DbSessionContext {
    return { id: 'system-server', role: 'admin', opd: '', nip: '' };
  }

  async initialize(): Promise<void> {
    await this.withSession(this.adminCtx(), async (client) => {
      const confRes = await client.query<ConfItem>(loadQuerySql('conf_get.sql'));
      if (confRes.rows.length === 0) {
        await client.query(loadDbScriptSql('seed/0001_seed_conf_and_roles.sql'));
      }
      const envDomains = (process.env.ALLOWED_REGISTER_DOMAINS || '').trim();
      if (envDomains && confRes.rows[0] && !confRes.rows[0].allowedRegisterDomains) {
        const merged = mergeConf({ ...confRes.rows[0], allowedRegisterDomains: envDomains });
        await this.upsertConfWithClient(client, merged);
      }
    });

    const totalAkun = await this.countAkun();
    if (totalAkun === 0) {
      const adminEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
      const adminPassword =
        typeof process.env.ADMIN_INITIAL_PASSWORD === 'string'
          ? process.env.ADMIN_INITIAL_PASSWORD
          : '';
      if (adminEmail && adminPassword && adminPassword.length >= 10) {
        const uid = `u-admin-${crypto.randomBytes(4).toString('hex')}`;
        const { hash, salt } = hashPassword(adminPassword);
        const adminAkun: AkunItem = {
          id: uid,
          email: adminEmail,
          displayName: 'Admin BKPSDM',
          role: 'admin',
          opd: '',
          nip: '',
          createdAt: new Date().toISOString(),
        };
        await this.createAkunWithCredential(adminAkun, {
          uid,
          email: adminEmail,
          passwordHash: hash,
          salt,
        });
        await this.addAudit(systemAuthCtx(), {
          id: makeId('aud'),
          timestamp: new Date().toISOString(),
          actorId: 'system',
          actorName: 'Inisialisasi Sistem',
          actorRole: 'admin',
          action: 'AUTH',
          collection: 'akun',
          targetId: uid,
          summary: 'Akun Admin BKPSDM awal dibuat melalui variabel lingkungan.',
        });
      }
    }
  }

  async findCredentialByEmail(email: string): Promise<(AuthCredential & AkunItem) | null> {
    return this.withSession(systemAuthCtx(), async (client) => {
      const res = await client.query<AuthCredential & AkunItem>(
        loadQuerySql('auth_find_credential_by_email.sql'),
        [email]
      );
      return res.rows[0] || null;
    });
  }

  async findAkunById(id: string): Promise<AkunItem | null> {
    return this.withSession(systemAuthCtx(), async (client) => {
      const res = await client.query<AkunItem>(loadQuerySql('auth_find_akun_by_id.sql'), [id]);
      return res.rows[0] || null;
    });
  }

  async countAkun(): Promise<number> {
    return this.withSession(systemAuthCtx(), async (client) => {
      const res = await client.query<{ total: number }>(loadQuerySql('akun_count.sql'));
      return Number(res.rows[0]?.total || 0);
    });
  }

  async createAkunWithCredential(akun: AkunItem, cred: AuthCredential): Promise<AkunItem> {
    return this.withSession(systemAuthCtx(), async (client) => {
      const res = await client.query<AkunItem>(loadQuerySql('auth_insert_akun.sql'), [
        akun.id,
        akun.email,
        akun.displayName,
        akun.role,
        akun.opd || '',
        akun.nip || '',
        Boolean(akun.mustChangePassword),
      ]);
      await client.query(loadQuerySql('auth_insert_credential.sql'), [
        cred.uid,
        cred.email,
        cred.passwordHash,
        cred.salt,
      ]);
      return res.rows[0] || akun;
    });
  }

  async updatePassword(
    uid: string,
    passwordHash: string,
    salt: string,
    mustChangePassword: boolean
  ): Promise<AkunItem | null> {
    return this.withSession(systemAuthCtx(), async (client) => {
      await client.query(loadQuerySql('auth_update_password.sql'), [uid, passwordHash, salt]);
      const res = await client.query<AkunItem>(loadQuerySql('akun_set_must_change_password.sql'), [
        uid,
        mustChangePassword,
      ]);
      return res.rows[0] || null;
    });
  }

  async createSession(jti: string, uid: string, expiresAtIso: string, ipAddress = ''): Promise<void> {
    await this.withSession(systemAuthCtx(), async (client) => {
      await client.query(loadQuerySql('sesi_create.sql'), [jti, uid, expiresAtIso, ipAddress]);
    });
  }

  async revokeSession(jti: string, uid: string, expiresAtIso: string): Promise<void> {
    await this.withSession(systemAuthCtx(), async (client) => {
      await client.query(loadQuerySql('session_revoke_token.sql'), [jti, uid, expiresAtIso]);
      await client.query(loadQuerySql('sesi_revoke.sql'), [jti]);
    });
  }

  async revokeAllUserSessions(uid: string, exceptJti = ''): Promise<void> {
    await this.withSession(systemAuthCtx(), async (client) => {
      await client.query(loadQuerySql('sesi_revoke_all_for_user.sql'), [uid, exceptJti]);
    });
  }

  async isSessionRevoked(jti: string): Promise<boolean> {
    return this.withSession(systemAuthCtx(), async (client) => {
      const r1 = await client.query<{ jti: string }>(loadQuerySql('session_is_revoked.sql'), [jti]);
      if (r1.rows.length > 0) return true;
      const r2 = await client.query<{ jti: string }>(loadQuerySql('sesi_is_revoked.sql'), [jti]);
      return r2.rows.length > 0;
    });
  }

  async pruneExpiredSessions(): Promise<void> {
    await this.withSession(systemAuthCtx(), async (client) => {
      await client.query(loadQuerySql('session_prune_revoked.sql'));
      await client.query(loadQuerySql('sesi_prune.sql'));
    });
  }

  async pingHealth(): Promise<{ ok: boolean; serverTime: string }> {
    const res = await this.pool.query<{ ok: number; serverTime: string }>(loadQuerySql('health_check.sql'));
    return {
      ok: Number(res.rows[0]?.ok) === 1,
      serverTime: String(res.rows[0]?.serverTime || new Date().toISOString()),
    };
  }

  private async upsertConfWithClient(client: PoolClient, conf: ConfItem): Promise<ConfItem> {
    const merged = mergeConf(conf);
    await client.query(loadQuerySql('conf_upsert.sql'), [
      merged.tahunAwal,
      merged.batas || '',
      merged.kontak || '',
      merged.targetSK || '2027-05-14',
      merged.libur || '',
      merged.jpMinimumPns,
      merged.jpBatasPppk,
      merged.ambangTinggi,
      merged.ambangSedang,
      merged.porsiTinggi,
      merged.porsiSedang,
      merged.ambangF7Sesuai,
      merged.ambangF7Tidak,
      merged.batasAnggaranF7,
      merged.ambangF8Baik,
      merged.ambangF9Tinggi,
      merged.ambangF9Sedang,
      merged.alurSurat || 'Kepala BKPSDM',
      merged.allowedRegisterDomains || '',
      merged.notifEmailPenerima || '',
    ]);
    return merged;
  }

  async getConf(ctx?: DbSessionContext | null): Promise<ConfItem> {
    return this.withSession(ctx || systemAuthCtx(), async (client) => {
      const res = await client.query<ConfItem>(loadQuerySql('conf_get.sql'));
      return mergeConf(res.rows[0] || DEFAULT_CONF);
    });
  }

  async upsertConf(ctx: DbSessionContext, conf: ConfItem): Promise<ConfItem> {
    return this.withSession(ctx, (client) => this.upsertConfWithClient(client, conf));
  }

  async addAudit(ctx: DbSessionContext, entry: AuditLogItem): Promise<void> {
    await this.withSession(ctx, async (client) => {
      await client.query(loadQuerySql('audit_insert.sql'), [
        entry.id,
        entry.timestamp,
        entry.actorId,
        entry.actorName,
        entry.actorRole,
        entry.action,
        entry.collection,
        entry.targetId,
        entry.summary.slice(0, 300),
      ]);
    });
  }

  async listAudit(ctx: DbSessionContext): Promise<AuditLogItem[]> {
    return this.withSession(ctx, async (client) => {
      const res = await client.query<AuditLogItem>(loadQuerySql('audit_list.sql'));
      return res.rows;
    });
  }

  async listCollection(ctx: DbSessionContext, col: CollectionName): Promise<Array<Record<string, unknown>>> {
    if (col === 'conf') {
      const confMain = await this.getConf(ctx);
      return [confMain as unknown as Record<string, unknown>];
    }
    return this.withSession(ctx, async (client) => {
      const res = await client.query<Record<string, unknown>>(loadQuerySql(`${col}_list.sql`));
      if (col === 'pegawai') return res.rows.map((r) => mapPegawaiRow(r) as unknown as Record<string, unknown>);
      if (col === 'profil') return res.rows.map((r) => mapProfilRow(r) as unknown as Record<string, unknown>);
      if (col === 'program') return res.rows.map((r) => mapProgramRow(r) as unknown as Record<string, unknown>);
      if (col === 'idp') return res.rows.map((r) => mapIdpRow(r) as unknown as Record<string, unknown>);
      if (col === 'dok') return res.rows.map((r) => mapDokRow(r) as unknown as Record<string, unknown>);
      return res.rows.map(normalizePgValue);
    });
  }

  async findById(
    ctx: DbSessionContext,
    col: CollectionName,
    id: string
  ): Promise<Record<string, unknown> | null> {
    if (col === 'pegawai') {
      return this.withSession(ctx, async (client) => {
        const res = await client.query<Record<string, unknown>>(loadQuerySql('pegawai_find_by_id.sql'), [id]);
        return res.rows[0] ? (mapPegawaiRow(res.rows[0]) as unknown as Record<string, unknown>) : null;
      });
    }
    if (col === 'profil') {
      return this.withSession(ctx, async (client) => {
        const res = await client.query<Record<string, unknown>>(loadQuerySql('profil_find_by_id.sql'), [id]);
        return res.rows[0] ? (mapProfilRow(res.rows[0]) as unknown as Record<string, unknown>) : null;
      });
    }
    if (col === 'idp') {
      return this.withSession(ctx, async (client) => {
        const res = await client.query<Record<string, unknown>>(loadQuerySql('idp_find_by_id.sql'), [id]);
        return res.rows[0] ? (mapIdpRow(res.rows[0]) as unknown as Record<string, unknown>) : null;
      });
    }
    if (col === 'dok') {
      return this.withSession(ctx, async (client) => {
        const res = await client.query<Record<string, unknown>>(loadQuerySql('dok_find_by_id.sql'), [id]);
        return res.rows[0] ? (mapDokRow(res.rows[0]) as unknown as Record<string, unknown>) : null;
      });
    }
    if (col === 'akun') {
      const a = await this.findAkunById(id);
      return a as unknown as Record<string, unknown> | null;
    }
    const all = await this.listCollection(ctx, col);
    return all.find((r) => String(r.id) === id) || null;
  }

  async findPegawaiByNip(ctx: DbSessionContext, nip: string): Promise<PegawaiItem | null> {
    return this.withSession(ctx, async (client) => {
      const res = await client.query<Record<string, unknown>>(loadQuerySql('pegawai_find_by_nip.sql'), [nip]);
      return res.rows[0] ? mapPegawaiRow(res.rows[0]) : null;
    });
  }

  async upsertItem(
    ctx: DbSessionContext,
    col: CollectionName,
    item: Record<string, unknown>
  ): Promise<Record<string, unknown>> {
    if (col === 'conf') {
      const saved = await this.upsertConf(ctx, item as unknown as ConfItem);
      return saved as unknown as Record<string, unknown>;
    }

    return this.withSession(ctx, (client) => this.upsertRowWithClient(client, col, item));
  }

  private async upsertRowWithClient(
    client: PoolClient,
    col: CollectionName,
    item: Record<string, unknown>
  ): Promise<Record<string, unknown>> {
      if (col === 'opd') {
        const r = item as unknown as OpdItem;
        const res = await client.query<Record<string, unknown>>(loadQuerySql('opd_upsert.sql'), [
          r.id,
          r.nama,
          r.kontak || '',
          Boolean(r.c1),
          Boolean(r.c2),
          Boolean(r.c3),
          Boolean(r.c4),
          r.catatan || '',
          Boolean(r.demo),
        ]);
        return res.rows[0] || item;
      }

      if (col === 'pegawai') {
        const r = item as unknown as PegawaiItem;
        const res = await client.query<Record<string, unknown>>(loadQuerySql('pegawai_upsert.sql'), [
          r.id,
          r.nama,
          r.nip,
          r.opd,
          r.status === 'PPPK' ? 'PPPK' : 'PNS',
          r.jabatan || '',
          r.pendidikan || '',
          toNullableNum(r.jpLalu),
          Boolean(r.demo),
        ]);
        return res.rows[0] ? (mapPegawaiRow(res.rows[0]) as unknown as Record<string, unknown>) : item;
      }

      if (col === 'profil') {
        const r = item as unknown as ProfilItem;
        const res = await client.query<Record<string, unknown>>(loadQuerySql('profil_upsert.sql'), [
          r.id,
          r.pegawaiId,
          r.nama,
          r.nip,
          r.opd,
          r.kebutuhan,
          r.jenis || 'Teknis',
          r.aspek || 'Pengetahuan',
          toNullableNum(r.skorK),
          toNullableNum(r.skorKinerja),
          r.level || 'Operasional',
          r.catatan || '',
          Boolean(r.demo),
        ]);
        return res.rows[0] ? (mapProfilRow(res.rows[0]) as unknown as Record<string, unknown>) : item;
      }

      if (col === 'kebprio') {
        const r = item as unknown as KebPrioItem;
        const slug = r.id || slugKeb(r.kebutuhan);
        const res = await client.query<Record<string, unknown>>(loadQuerySql('kebprio_upsert.sql'), [
          slug,
          r.kebutuhan,
          r.final || '',
          r.level || '',
          Boolean(r.demo),
        ]);
        return res.rows[0] || item;
      }

      if (col === 'program') {
        const r = item as unknown as ProgramItem;
        await client.query(loadQuerySql('program_upsert.sql'), [
          r.id,
          r.kebutuhan,
          r.jenis || 'Teknis',
          r.level || 'Operasional',
          r.tujuan || '',
          r.sasaran || '',
          r.metode || 'Kombinasi',
          r.jalur || 'Pelatihan Klasikal',
          r.penyelenggara || 'BKPSDM',
          num(r.p1),
          num(r.p2),
          num(r.p3),
          num(r.p4),
          num(r.p5),
          num(r.biaya),
          r.statusCLO || 'Belum diperiksa',
          r.statusTetap || 'Belum',
          r.catatan || '',
          toNullableNum(r.realPeserta),
          toNullableNum(r.jpRencana),
          toNullableNum(r.jpReal),
          toNullableNum(r.angRencana),
          toNullableNum(r.angReal),
          r.waktuOk || '',
          r.metodeOk || '',
          r.kendala || '',
          r.rek || '',
          Boolean(r.demo),
        ]);
        return item;
      }

      if (col === 'idp') {
        const r = item as unknown as IdpItem;
        await client.query(loadQuerySql('idp_upsert.sql'), [
          r.id,
          r.pegawaiId,
          r.nama,
          r.nip,
          r.opd,
          r.kompetensi,
          r.bentuk || 'Pengetahuan',
          num(r.jp),
          r.triwulan || 'I',
          r.level || 'Teknis',
          r.formal || '',
          r.sosial || '',
          r.pengalaman || '',
          r.kelompok || '',
          r.skp || '',
          r.keputusan || 'Belum',
          r.catatanV || '',
          toNullableNum(r.realJp),
          r.statusReal || '',
          r.dampak || '',
          r.tautanBukti || '',
          r.keteranganBukti || '',
          Boolean(r.demo),
        ]);
        return item;
      }

      if (col === 'f8') {
        const r = item as unknown as F8Item;
        await client.query(loadQuerySql('f8_upsert.sql'), [
          r.id,
          r.program,
          r.tanggal || '',
          r.penilai || 'Peserta',
          toNullableNum(r.a1),
          toNullableNum(r.a2),
          toNullableNum(r.a3),
          toNullableNum(r.a4),
          toNullableNum(r.a5),
          toNullableNum(r.a6),
          r.saran || '',
          Boolean(r.demo),
        ]);
        return item;
      }

      if (col === 'f9') {
        const r = item as unknown as F9Item;
        await client.query(loadQuerySql('f9_upsert.sql'), [
          r.id,
          r.pegawaiId,
          r.nama,
          r.nip,
          r.opd,
          r.program,
          r.model || 'Kirkpatrick',
          toNullableNum(r.l1),
          toNullableNum(r.l2),
          toNullableNum(r.l3),
          toNullableNum(r.l4),
          r.bukti || '',
          r.persepsi || 'Meningkat',
          r.tindak || '',
          Boolean(r.demo),
        ]);
        return item;
      }

      if (col === 'tim') {
        const r = item as unknown as TimItem;
        await client.query(loadQuerySql('tim_upsert.sql'), [
          r.id,
          r.nama,
          r.jabatan || '',
          r.peran || '',
          r.tugas || '',
          r.kontak || '',
          Boolean(r.demo),
        ]);
        return item;
      }

      if (col === 'tugas') {
        const r = item as unknown as TugasItem;
        await client.query(loadQuerySql('tugas_upsert.sql'), [
          r.id,
          num(r.urut) || 1,
          r.nama,
          r.pic || '',
          Math.max(1, num(r.durasi) || 1),
          r.status || 'Belum mulai',
          r.keluaran || '',
          r.catatan || '',
          Boolean(r.demo),
        ]);
        return item;
      }

      if (col === 'forum') {
        const r = item as unknown as ForumItem;
        await client.query(loadQuerySql('forum_upsert.sql'), [
          r.id,
          r.jenis,
          r.tanggal || '',
          r.waktu || '',
          r.tempat || '',
          r.agenda || '',
          r.undangan || '',
          r.hadir || '',
          r.keputusan || '',
          r.status || 'Direncanakan',
          Boolean(r.demo),
        ]);
        return item;
      }

      if (col === 'dok') {
        const r = item as unknown as DokItem;
        await client.query(loadQuerySql('dok_upsert.sql'), [
          r.id,
          r.nama,
          r.jenis || 'Dokumen',
          r.status || 'Belum',
          r.nomor || '',
          r.tanggal || '',
          r.catatan || '',
          r.tautanBukti || '',
          r.keteranganBukti || '',
          Boolean(r.demo),
        ]);
        return item;
      }

      if (col === 'klar') {
        const r = item as unknown as KlarItem;
        await client.query(loadQuerySql('klar_upsert.sql'), [
          r.id,
          r.opd || '',
          r.tanggal || '',
          r.kebutuhan,
          r.temuan || '',
          r.tindak || '',
          r.status || 'Terbuka',
          Boolean(r.demo),
        ]);
        return item;
      }

      if (col === 'akun') {
        const r = item as unknown as AkunItem;
        const res = await client.query<AkunItem>(loadQuerySql('akun_update.sql'), [
          r.id,
          r.displayName || '',
          r.role,
          r.opd || '',
          r.nip || '',
        ]);
        return (res.rows[0] as unknown as Record<string, unknown>) || item;
      }

      return item;
  }

  async deleteItem(ctx: DbSessionContext, col: CollectionName, id: string): Promise<boolean> {
    if (col === 'conf') return false;
    return this.withSession(ctx, async (client) => {
      const res = await client.query<{ id: string }>(loadQuerySql(`${col}_delete.sql`), [id]);
      return res.rows.length > 0;
    });
  }

  async listPegawaiPaged(ctx: DbSessionContext, query: PegawaiQuery): Promise<PagedResponse<PegawaiItem>> {
    const { page, pageSize, offset } = normalizePageParams(query.page, query.pageSize);
    const opd = safeStr(query.opd, 200);
    const status = safeStr(query.status, 20);
    const nip = safeStr(query.nip, 30);
    const search = sanitizeSearchKeyword(query.search);

    return this.withSession(ctx, async (client) => {
      const [rowsRes, countRes] = await Promise.all([
        client.query<Record<string, unknown>>(loadQuerySql('pegawai_list_paged.sql'), [
          opd,
          status,
          nip,
          search,
          pageSize,
          offset,
        ]),
        client.query<{ total: number }>(loadQuerySql('pegawai_count_paged.sql'), [
          opd,
          status,
          nip,
          search,
        ]),
      ]);
      return {
        items: rowsRes.rows.map(mapPegawaiRow),
        total: Number(countRes.rows[0]?.total || 0),
        page,
        pageSize,
      };
    });
  }

  async lookupPegawai(
    ctx: DbSessionContext,
    params: { opd?: string; nip?: string; search?: string; limit?: number }
  ): Promise<PegawaiItem[]> {
    const opd = safeStr(params.opd, 200);
    const nip = safeStr(params.nip, 30);
    const search = sanitizeSearchKeyword(params.search);
    const limit = Math.min(50, Math.max(1, Math.floor(Number(params.limit) || 50)));
    return this.withSession(ctx, async (client) => {
      const res = await client.query<Record<string, unknown>>(loadQuerySql('pegawai_lookup.sql'), [
        opd,
        nip,
        search,
        limit,
      ]);
      return res.rows.map(mapPegawaiRow);
    });
  }

  async listProfilPaged(ctx: DbSessionContext, query: ProfilQuery): Promise<PagedResponse<ProfilItem>> {
    const { page, pageSize, offset } = normalizePageParams(query.page, query.pageSize);
    const opd = safeStr(query.opd, 200);
    const search = sanitizeSearchKeyword(query.search);

    return this.withSession(ctx, async (client) => {
      const [rowsRes, countRes] = await Promise.all([
        client.query<Record<string, unknown>>(loadQuerySql('profil_list_paged.sql'), [
          opd,
          search,
          pageSize,
          offset,
        ]),
        client.query<{ total: number }>(loadQuerySql('profil_count_paged.sql'), [opd, search]),
      ]);
      return {
        items: rowsRes.rows.map(mapProfilRow),
        total: Number(countRes.rows[0]?.total || 0),
        page,
        pageSize,
      };
    });
  }

  async listIdpPaged(ctx: DbSessionContext, query: IdpQuery): Promise<IdpPagedResponse> {
    const { page, pageSize, offset } = normalizePageParams(query.page, query.pageSize);
    const opd = safeStr(query.opd, 200);
    const nip = safeStr(query.nip, 30);
    const level = safeStr(query.level, 40);
    const search = sanitizeSearchKeyword(query.search);

    return this.withSession(ctx, async (client) => {
      const [rowsRes, countRes, levelRes, kelRes] = await Promise.all([
        client.query<Record<string, unknown>>(loadQuerySql('idp_list_paged.sql'), [
          opd,
          nip,
          level,
          search,
          pageSize,
          offset,
        ]),
        client.query<{ total: number; approved: number; jpRencana: number; jpReal: number }>(
          loadQuerySql('idp_count_paged.sql'),
          [opd, nip, level, search]
        ),
        client.query<{ level: string; count: number; jr: number; jl: number }>(
          loadQuerySql('idp_recap_level.sql'),
          [opd, nip, level, search]
        ),
        client.query<{ kelompok: string; count: number; jr: number; jl: number }>(
          loadQuerySql('idp_recap_kelompok.sql'),
          [opd, nip, level, search]
        ),
      ]);

      const sumRow = countRes.rows[0];
      return {
        items: rowsRes.rows.map(mapIdpRow),
        total: Number(sumRow?.total || 0),
        page,
        pageSize,
        summary: {
          total: Number(sumRow?.total || 0),
          approved: Number(sumRow?.approved || 0),
          jpRencana: Number(sumRow?.jpRencana || 0),
          jpReal: Number(sumRow?.jpReal || 0),
        },
        recapLevel: levelRes.rows.map((r) => ({
          level: String(r.level || ''),
          count: Number(r.count || 0),
          jr: Number(r.jr || 0),
          jl: Number(r.jl || 0),
        })),
        recapKelompok: kelRes.rows.map((r) => ({
          kelompok: String(r.kelompok || '(belum diisi)'),
          count: Number(r.count || 0),
          jr: Number(r.jr || 0),
          jl: Number(r.jl || 0),
        })),
      };
    });
  }

  async getF3Summary(ctx: DbSessionContext): Promise<F3Summary> {
    return this.withSession(ctx, async (client) => {
      const [confRes, opdRes, grpRes] = await Promise.all([
        client.query<ConfItem>(loadQuerySql('conf_get.sql')),
        client.query<OpdItem>(loadQuerySql('opd_list.sql')),
        client.query<RawF3GroupRow>(loadQuerySql('report_gap_f3_summary.sql')),
      ]);
      const confMain = mergeConf(confRes.rows[0] || DEFAULT_CONF);
      return buildF3SummaryFromGroups(grpRes.rows, opdRes.rows.length, confMain);
    });
  }

  private async getDashboardAggregate(confMain: ConfItem): Promise<{
    aggregate: DashboardAggregate;
    f3Full: F3Summary;
  }> {
    return this.withSession(this.adminCtx(), async (client) => {
      const [aggRes, jenisRes, budgetRes, opdRes, f3GrpRes, progRes, tugasRes] = await Promise.all([
        client.query<Record<string, unknown>>(loadQuerySql('dashboard_aggregate_counts.sql')),
        client.query<{ jenis: string; avg: number }>(loadQuerySql('dashboard_jenis_gap_avg.sql')),
        client.query<{ ang1: number; ang2: number; ang3: number; ang4: number; ang5: number }>(
          loadQuerySql('dashboard_program_5y_budget.sql')
        ),
        client.query<OpdItem>(loadQuerySql('opd_list.sql')),
        client.query<RawF3GroupRow>(loadQuerySql('report_gap_f3_summary.sql')),
        client.query<Record<string, unknown>>(loadQuerySql('program_list.sql')),
        client.query<TugasItem>(loadQuerySql('tugas_list.sql')),
      ]);

      const aggRow = aggRes.rows[0] || {};
      const f3Full = buildF3SummaryFromGroups(f3GrpRes.rows, opdRes.rows.length, confMain);
      const programs = progRes.rows.map(mapProgramRow);
      const f7List = programs.map((p) => computeF7(p, confMain)).filter((x) => x !== null);
      const f7Sesuai = f7List.filter((e) => e!.status === 'Sesuai').length;
      const jadwalRes = computeJadwalMundur(tugasRes.rows, confMain);

      const jenisMap = new Map(jenisRes.rows.map((r) => [r.jenis, Number(r.avg || 0)]));
      const jenisGapAvg = JENIS_KOMPETENSI.map((jenis: JenisKompetensi) => ({
        jenis,
        avg: jenisMap.get(jenis) ?? 0,
      }));

      const bRow = budgetRes.rows[0];
      const anggaranPerTahun = [0, 1, 2, 3, 4].map((idx) => {
        const key = `ang${idx + 1}` as 'ang1' | 'ang2' | 'ang3' | 'ang4' | 'ang5';
        return {
          tahun: confMain.tahunAwal + idx,
          anggaran: Number(bRow?.[key] || 0),
        };
      });

      const aggregate: DashboardAggregate = {
        opdTotal: Number(aggRow.opdTotal || 0),
        opdLengkap: Number(aggRow.opdLengkap || 0),
        pegawaiTotal: Number(aggRow.pegawaiTotal || 0),
        pegawaiPns: Number(aggRow.pegawaiPns || 0),
        pegawaiPppk: Number(aggRow.pegawaiPppk || 0),
        kebutuhanTotal: f3Full.rows.length,
        kebutuhanTinggi: f3Full.rows.filter((r) => (r.final || r.saran) === 'Tinggi').length,
        programDitetapkan: Number(aggRow.programDitetapkan || 0),
        totalPesertaDitetapkan: Number(aggRow.totalPesertaDitetapkan || 0),
        totalAnggaranDitetapkan: Number(aggRow.totalAnggaranDitetapkan || 0),
        idpTotal: Number(aggRow.idpTotal || 0),
        idpDisetujui: Number(aggRow.idpDisetujui || 0),
        idpJpRencana: Number(aggRow.idpJpRencana || 0),
        idpJpRealisasi: Number(aggRow.idpJpRealisasi || 0),
        f7Total: f7List.length,
        f7Sesuai,
        f8Rata: aggRow.f8Rata !== null && aggRow.f8Rata !== undefined ? Number(aggRow.f8Rata) : null,
        f9Rata: aggRow.f9Rata !== null && aggRow.f9Rata !== undefined ? Number(aggRow.f9Rata) : null,
        tahapanTerlambat: jadwalRes.overdueCount,
        tahapanTotal: Number(aggRow.tahapanTotal || 0),
        klarifikasiTerbuka: Number(aggRow.klarifikasiTerbuka || 0),
        hasDemoData: Boolean(aggRow.hasDemoData),
        jenisGapAvg,
        anggaranPerTahun,
        topKebutuhan: f3Full.rows.slice(0, 6).map((r) => ({
          kebutuhan: r.kebutuhan,
          jenis: r.jenis,
          jOpd: r.jOpd,
          n: r.n,
          avg: r.avg,
          saran: r.saran,
          final: r.final,
        })),
      };

      return { aggregate, f3Full };
    });
  }

  async getScopedDataset(akun: AkunItem): Promise<ScopedDataset> {
    const ctx = akunToCtx(akun);
    const confMain = await this.getConf(ctx);
    const { aggregate, f3Full } = await this.getDashboardAggregate(confMain);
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
      const [pegPaged, idpPaged, tugasRows, attRows] = await Promise.all([
        this.listPegawaiPaged(ctx, { nip: akun.nip || '__none__', page: 1, pageSize: 50 }),
        this.listIdpPaged(ctx, { nip: akun.nip || '__none__', page: 1, pageSize: 50 }),
        this.listCollection(ctx, 'tugas'),
        this.listAttachments(ctx),
      ]);
      const myPegawai = akun.nip ? pegPaged.items : [];
      const myIdps = akun.nip ? idpPaged.items : [];
      return {
        opd: [],
        pegawai: myPegawai,
        profil: [],
        kebprio: [],
        program: [],
        idp: myIdps,
        f8: [],
        f9: [],
        tim: [],
        tugas: tugasRows as unknown as TugasItem[],
        forum: [],
        dok: [],
        klar: [],
        akun: [],
        conf: [confMain],
        attachments: attRows,
        auditLogs: [],
        aggregate,
        me: akun,
        pegawaiTotal: myPegawai.length,
        profilTotal: 0,
        idpTotal: akun.nip ? idpPaged.total : 0,
        pegawaiCountByOpd: {},
        f3Summary: { rows: [], rataSemua: 0, totalOpd: 1 },
      };
    }

    const opdFilter = role === 'opd' ? akun.opd || '__none__' : '';
    const [
      opdRows,
      pegPaged,
      profilPaged,
      kebprioRows,
      programRows,
      idpPaged,
      f8Rows,
      f9Rows,
      timRows,
      tugasRows,
      forumRows,
      dokRows,
      klarRows,
      akunRows,
      attRows,
      auditRows,
      countByOpdRows,
      scopedF3,
    ] = await Promise.all([
      this.listCollection(ctx, 'opd'),
      this.listPegawaiPaged(ctx, { opd: opdFilter, page: 1, pageSize: 50 }),
      this.listProfilPaged(ctx, { opd: opdFilter, page: 1, pageSize: 50 }),
      this.listCollection(ctx, 'kebprio'),
      this.listCollection(ctx, 'program'),
      this.listIdpPaged(ctx, { opd: opdFilter, page: 1, pageSize: 50 }),
      this.listCollection(ctx, 'f8'),
      this.listCollection(ctx, 'f9'),
      this.listCollection(ctx, 'tim'),
      this.listCollection(ctx, 'tugas'),
      this.listCollection(ctx, 'forum'),
      this.listCollection(ctx, 'dok'),
      this.listCollection(ctx, 'klar'),
      role === 'admin' ? this.listCollection(ctx, 'akun') : Promise.resolve([]),
      this.listAttachments(ctx),
      role === 'admin' ? this.listAudit(ctx) : Promise.resolve([]),
      this.withSession(ctx, async (client) => {
        const r = await client.query<{ opd: string; total: number }>(
          loadQuerySql('pegawai_count_by_opd.sql'),
          [opdFilter]
        );
        return r.rows;
      }),
      role === 'opd' ? this.getF3Summary(ctx) : Promise.resolve(f3Full),
    ]);

    const pegawaiCountByOpd: Record<string, number> = {};
    for (const row of countByOpdRows) {
      pegawaiCountByOpd[row.opd] = Number(row.total || 0);
    }

    return {
      opd: opdRows as unknown as OpdItem[],
      pegawai: pegPaged.items,
      profil: profilPaged.items,
      kebprio: kebprioRows as unknown as KebPrioItem[],
      program: programRows as unknown as ProgramItem[],
      idp: idpPaged.items,
      f8: f8Rows as unknown as F8Item[],
      f9: f9Rows as unknown as F9Item[],
      tim: timRows as unknown as TimItem[],
      tugas: tugasRows as unknown as TugasItem[],
      forum: forumRows as unknown as ForumItem[],
      dok: dokRows as unknown as DokItem[],
      klar: klarRows as unknown as KlarItem[],
      akun: akunRows as unknown as AkunItem[],
      conf: [confMain],
      attachments: attRows,
      auditLogs: auditRows,
      aggregate,
      me: akun,
      pegawaiTotal: pegPaged.total,
      profilTotal: profilPaged.total,
      idpTotal: idpPaged.total,
      pegawaiCountByOpd,
      f3Summary: scopedF3,
    };
  }

  async ensureOpdBatch(
    ctx: DbSessionContext,
    opds: Array<{ id: string; nama: string; catatan: string }>
  ): Promise<number> {
    if (opds.length === 0) return 0;
    return this.withSession(ctx, async (client) => {
      let added = 0;
      for (const opd of opds) {
        const res = await client.query<{ id: string }>(loadQuerySql('opd_insert_ignore.sql'), [
          opd.id,
          opd.nama,
          opd.catatan,
          false,
        ]);
        if (res.rows.length > 0) added += 1;
      }
      return added;
    });
  }

  async importPegawaiBatch(
    ctx: DbSessionContext,
    rows: PegawaiImportInputRow[],
    roleScopeOpd?: string
  ): Promise<{ inserted: number; updated: number; skipped: number; errors: string[] }> {
    return this.withSession(ctx, async (client) => {
      const opdRes = await client.query<{ nama: string }>(loadQuerySql('opd_list.sql'));
      const opdSet = new Set(opdRes.rows.map((o) => o.nama));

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

        if (roleScopeOpd) {
          const existingRes = await client.query<{ opd: string }>(
            loadQuerySql('pegawai_find_by_nip.sql'),
            [nip]
          );
          if (existingRes.rows[0] && existingRes.rows[0].opd !== roleScopeOpd) {
            skipped += 1;
            errors.push(`Baris impor ke-${i + 1}: NIP sudah terdaftar di OPD lain.`);
            continue;
          }
        }

        const res = await client.query<{ isInserted: boolean }>(
          loadQuerySql('pegawai_upsert_by_nip.sql'),
          [
            r.id || makeId('g'),
            nama,
            nip,
            opd,
            r.status === 'PPPK' ? 'PPPK' : 'PNS',
            safeStr(r.jabatan, 160),
            safeStr(r.pendidikan, 80),
            r.jpLalu === '' || r.jpLalu === undefined ? null : clampNum(r.jpLalu, 0, 1000, 0),
            false,
          ]
        );
        if (res.rows[0]?.isInserted) {
          inserted += 1;
        } else {
          updated += 1;
        }
      }

      return { inserted, updated, skipped, errors };
    });
  }

  async clearDemoData(ctx: DbSessionContext): Promise<number> {
    return this.withSession(ctx, async (client) => {
      const beforeRes = await client.query<Record<string, unknown>>(
        loadQuerySql('dashboard_aggregate_counts.sql')
      );
      const approxBefore =
        Number(beforeRes.rows[0]?.opdTotal || 0) +
        Number(beforeRes.rows[0]?.pegawaiTotal || 0) +
        Number(beforeRes.rows[0]?.idpTotal || 0);
      await client.query(loadDbScriptSql('maintenance/clear_demo.sql'));
      const afterRes = await client.query<Record<string, unknown>>(
        loadQuerySql('dashboard_aggregate_counts.sql')
      );
      const approxAfter =
        Number(afterRes.rows[0]?.opdTotal || 0) +
        Number(afterRes.rows[0]?.pegawaiTotal || 0) +
        Number(afterRes.rows[0]?.idpTotal || 0);
      return Math.max(0, approxBefore - approxAfter);
    });
  }

  async resetDemoData(ctx: DbSessionContext): Promise<void> {
    await this.withSession(ctx, async (client) => {
      await client.query(loadDbScriptSql('maintenance/clear_demo.sql'));
      await client.query(loadDbScriptSql('seed/0001_seed_conf_and_roles.sql'));
      await client.query(loadDbScriptSql('seed/0002_seed_demo_fiktif.sql'));
    });
  }

  async listAttachments(ctx: DbSessionContext): Promise<AttachmentMeta[]> {
    return this.withSession(ctx, async (client) => {
      const res = await client.query<AttachmentMeta>(loadQuerySql('attachments_list.sql'));
      return res.rows;
    });
  }

  async findAttachmentById(ctx: DbSessionContext, id: string): Promise<AttachmentMeta | null> {
    return this.withSession(ctx, async (client) => {
      const res = await client.query<AttachmentMeta>(loadQuerySql('attachments_find_by_id.sql'), [id]);
      return res.rows[0] || null;
    });
  }

  async insertAttachment(ctx: DbSessionContext, att: AttachmentMeta): Promise<AttachmentMeta> {
    return this.withSession(ctx, async (client) => {
      const res = await client.query<AttachmentMeta>(loadQuerySql('attachments_insert.sql'), [
        att.id,
        att.targetType,
        att.targetId,
        att.fileName,
        att.mimeType || '',
        att.size || 0,
        att.storageKey || '',
        att.tautanBukti || '',
        att.keterangan || '',
        att.uploadedBy,
      ]);
      return res.rows[0] || att;
    });
  }

  async deleteAttachment(ctx: DbSessionContext, id: string): Promise<boolean> {
    return this.withSession(ctx, async (client) => {
      const res = await client.query<{ id: string }>(loadQuerySql('attachments_delete.sql'), [id]);
      return res.rows.length > 0;
    });
  }

  async listBackupHistory(ctx: DbSessionContext): Promise<BackupHistoryItem[]> {
    return this.withSession(ctx, async (client) => {
      const res = await client.query<BackupHistoryItem>(loadQuerySql('backup_history_list.sql'));
      return res.rows;
    });
  }

  async recordBackupHistory(
    ctx: DbSessionContext,
    entry: Omit<BackupHistoryItem, 'id' | 'createdAt'>
  ): Promise<BackupHistoryItem> {
    return this.withSession(ctx, async (client) => {
      const res = await client.query<BackupHistoryItem>(loadQuerySql('backup_history_insert.sql'), [
        makeId('bak'),
        null,
        entry.actorId,
        entry.actorName,
        entry.format,
        entry.fileName || '',
        entry.totalRows || 0,
        entry.notes || '',
      ]);
      return (
        res.rows[0] || {
          id: makeId('bak'),
          createdAt: new Date().toISOString(),
          ...entry,
        }
      );
    });
  }

  async exportBackupPayload(ctx: DbSessionContext): Promise<Record<string, unknown[]>> {
    const cols: CollectionName[] = [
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
    const lists = await Promise.all(cols.map((c) => this.listCollection(ctx, c)));
    const payload: Record<string, unknown[]> = {};
    cols.forEach((c, idx) => {
      payload[c] = lists[idx];
    });
    payload.attachments = await this.listAttachments(ctx);
    return payload;
  }

  async restoreBackupPayload(
    ctx: DbSessionContext,
    payload: Record<string, unknown>
  ): Promise<Record<string, number>> {
    return this.withSession(ctx, async (client) => {
      await client.query(loadQuerySql('backup_restore_clear_operational.sql'));
      const counts: Record<string, number> = {};
      const cols: CollectionName[] = [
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
      const validPegawaiIds = new Set<string>();

      for (const col of cols) {
        const rawArr = Array.isArray(payload[col]) ? (payload[col] as Array<Record<string, unknown>>) : [];
        if (col === 'pegawai') {
          const seenNip = new Set<string>();
          let n = 0;
          for (const row of rawArr) {
            const nip = safeStr(row?.nip, 30).replace(/[\s']/g, '');
            const id = safeStr(row?.id, 80) || makeId('g');
            if (!nip || seenNip.has(nip)) continue;
            seenNip.add(nip);
            await this.upsertRowWithClient(client, 'pegawai', { ...row, id, nip });
            validPegawaiIds.add(id);
            n += 1;
          }
          counts[col] = n;
        } else {
          let n = 0;
          for (const row of rawArr) {
            if ((col === 'profil' || col === 'idp' || col === 'f9') && row?.pegawaiId) {
              if (!validPegawaiIds.has(String(row.pegawaiId))) continue;
            }
            const id =
              col === 'kebprio'
                ? safeStr(row?.id, 80) || slugKeb(safeStr(row?.kebutuhan, 240))
                : safeStr(row?.id, 80) || makeId(col.slice(0, 2));
            await this.upsertRowWithClient(client, col, { ...row, id });
            n += 1;
          }
          counts[col] = n;
        }
      }

      const rawAtts = Array.isArray(payload.attachments)
        ? (payload.attachments as Array<Record<string, unknown>>)
        : [];
      let attCount = 0;
      for (const att of rawAtts) {
        const id = safeStr(att?.id, 80) || makeId('att');
        const targetType = att?.targetType === 'dok' ? 'dok' : 'idp';
        const targetId = safeStr(att?.targetId, 80);
        const fileName = safeStr(att?.fileName, 180);
        if (!targetId || !fileName) continue;
        await client.query(loadQuerySql('attachments_insert.sql'), [
          id,
          targetType,
          targetId,
          fileName,
          safeStr(att?.mimeType, 120),
          Number(att?.size || 0),
          safeStr(att?.storageKey, 200),
          safeStr(att?.tautanBukti, 1000),
          safeStr(att?.keterangan, 400),
          safeStr(att?.uploadedBy, 160),
        ]);
        attCount += 1;
      }
      counts.attachments = attCount;

      return counts;
    });
  }
}
