import crypto from 'crypto';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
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
  skorGabungan,
  slugKeb,
} from '../../src/utils/calculations.js';
import { hashPassword, type AuthCredential } from '../seed.js';
import {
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

function mapOpdFromDb(r: Record<string, unknown>): OpdItem {
  return {
    id: String(r.id),
    nama: String(r.nama || ''),
    kontak: String(r.kontak || ''),
    c1: Boolean(r.c1),
    c2: Boolean(r.c2),
    c3: Boolean(r.c3),
    c4: Boolean(r.c4),
    catatan: String(r.catatan || ''),
    demo: Boolean(r.demo),
  };
}

function mapPegawaiFromDb(r: Record<string, unknown>): PegawaiItem {
  return {
    id: String(r.id),
    nama: String(r.nama || ''),
    nip: String(r.nip || ''),
    opd: String(r.opd || ''),
    status: r.status === 'PPPK' ? 'PPPK' : 'PNS',
    jabatan: String(r.jabatan || ''),
    pendidikan: String(r.pendidikan || ''),
    jpLalu: r.jp_lalu === null || r.jp_lalu === undefined || r.jp_lalu === '' ? '' : Number(r.jp_lalu),
    demo: Boolean(r.demo),
  };
}

function mapProfilFromDb(r: Record<string, unknown>): ProfilItem {
  return {
    id: String(r.id),
    pegawaiId: String(r.pegawai_id || ''),
    nama: String(r.nama || ''),
    nip: String(r.nip || ''),
    opd: String(r.opd || ''),
    kebutuhan: String(r.kebutuhan || ''),
    jenis: (r.jenis as ProfilItem['jenis']) || 'Teknis',
    aspek: (r.aspek as ProfilItem['aspek']) || 'Pengetahuan',
    skorK: r.skor_k === null || r.skor_k === undefined ? '' : Number(r.skor_k),
    skorKinerja: r.skor_kinerja === null || r.skor_kinerja === undefined ? '' : Number(r.skor_kinerja),
    level: (r.level as ProfilItem['level']) || 'Operasional',
    catatan: String(r.catatan || ''),
    demo: Boolean(r.demo),
  };
}

function mapProgramFromDb(r: Record<string, unknown>): ProgramItem {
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
    statusCLO: String(r.status_clo || 'Belum diperiksa'),
    statusTetap: String(r.status_tetap || 'Belum'),
    catatan: String(r.catatan || ''),
    realPeserta: r.real_peserta === null || r.real_peserta === undefined ? '' : Number(r.real_peserta),
    jpRencana: r.jp_rencana === null || r.jp_rencana === undefined ? '' : Number(r.jp_rencana),
    jpReal: r.jp_real === null || r.jp_real === undefined ? '' : Number(r.jp_real),
    angRencana: r.ang_rencana === null || r.ang_rencana === undefined ? '' : Number(r.ang_rencana),
    angReal: r.ang_real === null || r.ang_real === undefined ? '' : Number(r.ang_real),
    waktuOk: (r.waktu_ok as ProgramItem['waktuOk']) || '',
    metodeOk: (r.metode_ok as ProgramItem['metodeOk']) || '',
    kendala: String(r.kendala || ''),
    rek: String(r.rek || ''),
    demo: Boolean(r.demo),
  };
}

function mapIdpFromDb(r: Record<string, unknown>): IdpItem {
  return {
    id: String(r.id),
    pegawaiId: String(r.pegawai_id || ''),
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
    catatanV: String(r.catatan_v || ''),
    realJp: r.real_jp === null || r.real_jp === undefined ? '' : Number(r.real_jp),
    statusReal: String(r.status_real || ''),
    dampak: String(r.dampak || ''),
    tautanBukti: String(r.tautan_bukti || ''),
    keteranganBukti: String(r.keterangan_bukti || ''),
    demo: Boolean(r.demo),
  };
}

function mapF8FromDb(r: Record<string, unknown>): F8Item {
  return {
    id: String(r.id),
    program: String(r.program || ''),
    tanggal: String(r.tanggal || ''),
    penilai: String(r.penilai || 'Peserta'),
    a1: r.a1 === null || r.a1 === undefined ? '' : Number(r.a1),
    a2: r.a2 === null || r.a2 === undefined ? '' : Number(r.a2),
    a3: r.a3 === null || r.a3 === undefined ? '' : Number(r.a3),
    a4: r.a4 === null || r.a4 === undefined ? '' : Number(r.a4),
    a5: r.a5 === null || r.a5 === undefined ? '' : Number(r.a5),
    a6: r.a6 === null || r.a6 === undefined ? '' : Number(r.a6),
    saran: String(r.saran || ''),
    demo: Boolean(r.demo),
  };
}

function mapF9FromDb(r: Record<string, unknown>): F9Item {
  return {
    id: String(r.id),
    pegawaiId: String(r.pegawai_id || ''),
    nama: String(r.nama || ''),
    nip: String(r.nip || ''),
    opd: String(r.opd || ''),
    program: String(r.program || ''),
    model: String(r.model || 'Kirkpatrick'),
    l1: r.l1 === null || r.l1 === undefined ? '' : Number(r.l1),
    l2: r.l2 === null || r.l2 === undefined ? '' : Number(r.l2),
    l3: r.l3 === null || r.l3 === undefined ? '' : Number(r.l3),
    l4: r.l4 === null || r.l4 === undefined ? '' : Number(r.l4),
    bukti: String(r.bukti || ''),
    persepsi: String(r.persepsi || 'Meningkat'),
    tindak: String(r.tindak || ''),
    demo: Boolean(r.demo),
  };
}

function mapDokFromDb(r: Record<string, unknown>): DokItem {
  return {
    id: String(r.id),
    nama: String(r.nama || ''),
    jenis: String(r.jenis || 'Dokumen'),
    status: String(r.status || 'Belum'),
    nomor: String(r.nomor || ''),
    tanggal: String(r.tanggal || ''),
    catatan: String(r.catatan || ''),
    tautanBukti: String(r.tautan_bukti || ''),
    keteranganBukti: String(r.keterangan_bukti || ''),
    demo: Boolean(r.demo),
  };
}

function mapAkunFromDb(r: Record<string, unknown>): AkunItem {
  return {
    id: String(r.id),
    email: String(r.email || ''),
    displayName: String(r.display_name || ''),
    role: (r.role as AkunItem['role']) || 'belum',
    opd: String(r.opd || ''),
    nip: String(r.nip || ''),
    mustChangePassword: Boolean(r.must_change_password),
    createdAt: String(r.created_at || ''),
  };
}

function mapConfFromDb(r: Record<string, unknown>): ConfItem {
  return mergeConf({
    id: 'main',
    tahunAwal: Number(r.tahun_awal || DEFAULT_CONF.tahunAwal),
    batas: String(r.batas || ''),
    kontak: String(r.kontak || ''),
    targetSK: String(r.target_sk || DEFAULT_CONF.targetSK),
    libur: String(r.libur || ''),
    jpMinimumPns: Number(r.jp_minimum_pns ?? DEFAULT_CONF.jpMinimumPns),
    jpBatasPppk: r.jp_batas_pppk === null || r.jp_batas_pppk === undefined ? null : Number(r.jp_batas_pppk),
    ambangTinggi: Number(r.ambang_tinggi ?? DEFAULT_CONF.ambangTinggi),
    ambangSedang: Number(r.ambang_sedang ?? DEFAULT_CONF.ambangSedang),
    porsiTinggi: Number(r.porsi_tinggi ?? DEFAULT_CONF.porsiTinggi),
    porsiSedang: Number(r.porsi_sedang ?? DEFAULT_CONF.porsiSedang),
    ambangF7Sesuai: Number(r.ambang_f7_sesuai ?? DEFAULT_CONF.ambangF7Sesuai),
    ambangF7Tidak: Number(r.ambang_f7_tidak ?? DEFAULT_CONF.ambangF7Tidak),
    batasAnggaranF7: Number(r.batas_anggaran_f7 ?? DEFAULT_CONF.batasAnggaranF7),
    ambangF8Baik: Number(r.ambang_f8_baik ?? DEFAULT_CONF.ambangF8Baik),
    ambangF9Tinggi: Number(r.ambang_f9_tinggi ?? DEFAULT_CONF.ambangF9Tinggi),
    ambangF9Sedang: Number(r.ambang_f9_sedang ?? DEFAULT_CONF.ambangF9Sedang),
    alurSurat: String(r.alur_surat || DEFAULT_CONF.alurSurat),
    allowedRegisterDomains: String(r.allowed_register_domains || ''),
    notifEmailPenerima: String(r.notif_email_penerima || ''),
  });
}

function mapAttachmentFromDb(r: Record<string, unknown>): AttachmentMeta {
  return {
    id: String(r.id),
    targetType: r.target_type === 'dok' ? 'dok' : 'idp',
    targetId: String(r.target_id || ''),
    fileName: String(r.file_name || ''),
    mimeType: String(r.mime_type || ''),
    size: Number(r.size_bytes || 0),
    storageKey: String(r.storage_key || ''),
    tautanBukti: String(r.tautan_bukti || ''),
    keterangan: String(r.keterangan || ''),
    uploadedAt: String(r.uploaded_at || ''),
    uploadedBy: String(r.uploaded_by || ''),
  };
}

function mapAuditFromDb(r: Record<string, unknown>): AuditLogItem {
  return {
    id: String(r.id),
    timestamp: String(r.timestamp || ''),
    actorId: String(r.actor_id || ''),
    actorName: String(r.actor_name || ''),
    actorRole: (r.actor_role as AuditLogItem['actorRole']) || 'belum',
    action: (r.action as AuditLogItem['action']) || 'UPDATE',
    collection: String(r.collection || ''),
    targetId: String(r.target_id || ''),
    summary: String(r.summary || ''),
  };
}

export class SupabaseDbRepository implements DbRepository {
  readonly driver = 'supabase' as const;
  private client: SupabaseClient;

  constructor(supabaseUrl: string, serviceRoleKey: string) {
    const cleanUrl = supabaseUrl.trim();
    const cleanKey = serviceRoleKey.trim();
    if (!cleanUrl || !cleanKey) {
      throw new Error('SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY wajib diisi untuk driver supabase.');
    }
    this.client = createClient(cleanUrl, cleanKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });
  }

  private async fetchAllChunks(
    table: string,
    columns: string,
    applyFilter?: (q: any) => any
  ): Promise<Array<Record<string, unknown>>> {
    const out: Array<Record<string, unknown>> = [];
    const chunkSize = 1000;
    for (let offset = 0; ; offset += chunkSize) {
      let query = this.client.from(table).select(columns).range(offset, offset + chunkSize - 1);
      if (applyFilter) {
        query = applyFilter(query);
      }
      const { data, error } = await query;
      if (error) {
        throw new Error(`Galat Supabase (fetch ${table}): ${error.message}`);
      }
      const rows = (data || []) as unknown as Array<Record<string, unknown>>;
      out.push(...rows);
      if (rows.length < chunkSize) break;
    }
    return out;
  }

  async initialize(): Promise<void> {
    const { data: confData, error: confErr } = await this.client
      .from('conf')
      .select('*')
      .eq('id', 'main')
      .maybeSingle();
    if (confErr) {
      throw new Error(`Galat inisialisasi Supabase (conf): ${confErr.message}`);
    }
    if (!confData) {
      const envDomains = (process.env.ALLOWED_REGISTER_DOMAINS || '').trim();
      await this.upsertConf(systemAuthCtx(), mergeConf({ ...DEFAULT_CONF, allowedRegisterDomains: envDomains }));
    }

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
    const { data: cred, error } = await this.client
      .from('auth_credentials')
      .select('uid,email,password_hash,salt')
      .ilike('email', email.trim())
      .maybeSingle();
    if (error) throw new Error(`Galat Supabase (findCredential): ${error.message}`);
    if (!cred) return null;
    const akun = await this.findAkunById(String(cred.uid));
    if (!akun) return null;
    return {
      ...akun,
      uid: String(cred.uid),
      email: String(cred.email),
      passwordHash: String(cred.password_hash),
      salt: String(cred.salt),
    };
  }

  async findAkunById(id: string): Promise<AkunItem | null> {
    const { data, error } = await this.client
      .from('akun')
      .select('id,email,display_name,role,opd,nip,must_change_password,created_at')
      .eq('id', id)
      .maybeSingle();
    if (error) throw new Error(`Galat Supabase (findAkun): ${error.message}`);
    return data ? mapAkunFromDb(data as Record<string, unknown>) : null;
  }

  async countAkun(): Promise<number> {
    const { count, error } = await this.client
      .from('akun')
      .select('id', { count: 'exact', head: true });
    if (error) throw new Error(`Galat Supabase (countAkun): ${error.message}`);
    return count || 0;
  }

  async createAkunWithCredential(akun: AkunItem, cred: AuthCredential): Promise<AkunItem> {
    const { data: insertedAkun, error: errA } = await this.client
      .from('akun')
      .insert({
        id: akun.id,
        email: akun.email.toLowerCase(),
        display_name: akun.displayName,
        role: akun.role,
        opd: akun.opd || '',
        nip: akun.nip || '',
        must_change_password: Boolean(akun.mustChangePassword),
      })
      .select('id,email,display_name,role,opd,nip,must_change_password,created_at')
      .single();
    if (errA) throw new Error(`Galat Supabase (insert akun): ${errA.message}`);

    const { error: errC } = await this.client.from('auth_credentials').upsert(
      {
        uid: cred.uid,
        email: cred.email.toLowerCase(),
        password_hash: cred.passwordHash,
        salt: cred.salt,
      },
      { onConflict: 'uid' }
    );
    if (errC) throw new Error(`Galat Supabase (insert credential): ${errC.message}`);
    return insertedAkun ? mapAkunFromDb(insertedAkun as Record<string, unknown>) : akun;
  }

  async updatePassword(
    uid: string,
    passwordHash: string,
    salt: string,
    mustChangePassword: boolean
  ): Promise<AkunItem | null> {
    const { error: errC } = await this.client
      .from('auth_credentials')
      .update({ password_hash: passwordHash, salt })
      .eq('uid', uid);
    if (errC) throw new Error(`Galat Supabase (update credential): ${errC.message}`);

    const { data: updated, error: errA } = await this.client
      .from('akun')
      .update({ must_change_password: mustChangePassword })
      .eq('id', uid)
      .select('id,email,display_name,role,opd,nip,must_change_password,created_at')
      .maybeSingle();
    if (errA) throw new Error(`Galat Supabase (update must_change_password): ${errA.message}`);
    return updated ? mapAkunFromDb(updated as Record<string, unknown>) : null;
  }

  async createSession(jti: string, uid: string, expiresAtIso: string, ipAddress = ''): Promise<void> {
    const { error } = await this.client.from('sesi').upsert(
      {
        jti,
        uid,
        expires_at: expiresAtIso,
        ip_address: ipAddress,
      },
      { onConflict: 'jti' }
    );
    if (error) throw new Error(`Galat Supabase (createSession): ${error.message}`);
  }

  async revokeSession(jti: string, uid: string, expiresAtIso: string): Promise<void> {
    const nowIso = new Date().toISOString();
    await this.client.from('revoked_sessions').upsert(
      {
        jti,
        uid,
        expires_at: expiresAtIso,
        revoked_at: nowIso,
      },
      { onConflict: 'jti' }
    );
    await this.client.from('sesi').update({ revoked_at: nowIso }).eq('jti', jti);
  }

  async revokeAllUserSessions(uid: string, exceptJti?: string): Promise<void> {
    const nowIso = new Date().toISOString();
    let q = this.client.from('sesi').update({ revoked_at: nowIso }).eq('uid', uid).is('revoked_at', null);
    if (exceptJti) {
      q = q.neq('jti', exceptJti);
    }
    const { error } = await q;
    if (error) throw new Error(`Galat Supabase (revokeAllUserSessions): ${error.message}`);
  }

  async pingHealth(): Promise<{ ok: boolean; serverTime: string }> {
    const { error } = await this.client.from('conf').select('id').limit(1);
    if (error) throw new Error(`Galat Supabase (pingHealth): ${error.message}`);
    return { ok: true, serverTime: new Date().toISOString() };
  }

  async isSessionRevoked(jti: string): Promise<boolean> {
    const [{ data: rev }, { data: sess }] = await Promise.all([
      this.client.from('revoked_sessions').select('jti').eq('jti', jti).maybeSingle(),
      this.client
        .from('sesi')
        .select('jti')
        .eq('jti', jti)
        .not('revoked_at', 'is', null)
        .maybeSingle(),
    ]);
    return Boolean(rev || sess);
  }

  async pruneExpiredSessions(): Promise<void> {
    const nowIso = new Date().toISOString();
    await Promise.all([
      this.client.from('revoked_sessions').delete().lte('expires_at', nowIso),
      this.client.from('sesi').delete().lte('expires_at', nowIso),
    ]);
  }

  async getConf(): Promise<ConfItem> {
    const { data, error } = await this.client.from('conf').select('*').eq('id', 'main').maybeSingle();
    if (error) throw new Error(`Galat Supabase (getConf): ${error.message}`);
    return data ? mapConfFromDb(data as Record<string, unknown>) : mergeConf(DEFAULT_CONF);
  }

  async upsertConf(_ctx: DbSessionContext, conf: ConfItem): Promise<ConfItem> {
    const m = mergeConf(conf);
    const { error } = await this.client.from('conf').upsert(
      {
        id: 'main',
        tahun_awal: m.tahunAwal,
        batas: m.batas || '',
        kontak: m.kontak || '',
        target_sk: m.targetSK || '2027-05-14',
        libur: m.libur || '',
        jp_minimum_pns: m.jpMinimumPns,
        jp_batas_pppk: m.jpBatasPppk,
        ambang_tinggi: m.ambangTinggi,
        ambang_sedang: m.ambangSedang,
        porsi_tinggi: m.porsiTinggi,
        porsi_sedang: m.porsiSedang,
        ambang_f7_sesuai: m.ambangF7Sesuai,
        ambang_f7_tidak: m.ambangF7Tidak,
        batas_anggaran_f7: m.batasAnggaranF7,
        ambang_f8_baik: m.ambangF8Baik,
        ambang_f9_tinggi: m.ambangF9Tinggi,
        ambang_f9_sedang: m.ambangF9Sedang,
        alur_surat: m.alurSurat || 'Kepala BKPSDM',
        allowed_register_domains: m.allowedRegisterDomains || '',
        notif_email_penerima: m.notifEmailPenerima || '',
      },
      { onConflict: 'id' }
    );
    if (error) throw new Error(`Galat Supabase (upsertConf): ${error.message}`);
    return m;
  }

  async addAudit(_ctx: DbSessionContext, entry: AuditLogItem): Promise<void> {
    const { error } = await this.client.from('audit_logs').insert({
      id: entry.id,
      timestamp: entry.timestamp,
      actor_id: entry.actorId,
      actor_name: entry.actorName,
      actor_role: entry.actorRole,
      action: entry.action,
      collection: entry.collection,
      target_id: entry.targetId,
      summary: entry.summary.slice(0, 300),
    });
    if (error) throw new Error(`Galat Supabase (addAudit): ${error.message}`);
  }

  async listAudit(): Promise<AuditLogItem[]> {
    const { data, error } = await this.client
      .from('audit_logs')
      .select('*')
      .order('timestamp', { ascending: false })
      .limit(1000);
    if (error) throw new Error(`Galat Supabase (listAudit): ${error.message}`);
    return (data || []).map((r) => mapAuditFromDb(r as Record<string, unknown>));
  }

  async listCollection(ctx: DbSessionContext, col: CollectionName): Promise<Array<Record<string, unknown>>> {
    if (col === 'conf') {
      return [(await this.getConf()) as unknown as Record<string, unknown>];
    }

    const opdOnly = ctx.role === 'opd' ? ctx.opd || '__none__' : '';
    const nipOnly = ctx.role === 'asn' ? ctx.nip || '__none__' : '';

    if (col === 'opd') {
      const rows = await this.fetchAllChunks('opd', '*', (q) => {
        const ordered = q.order('nama', { ascending: true });
        return opdOnly ? ordered.eq('nama', opdOnly) : ordered;
      });
      return rows.map((r) => mapOpdFromDb(r) as unknown as Record<string, unknown>);
    }

    if (col === 'pegawai') {
      const rows = await this.fetchAllChunks('pegawai', '*', (q) => {
        let next = q.order('opd', { ascending: true }).order('nama', { ascending: true });
        if (opdOnly) next = next.eq('opd', opdOnly);
        if (nipOnly) next = next.eq('nip', nipOnly);
        return next;
      });
      return rows.map((r) => mapPegawaiFromDb(r) as unknown as Record<string, unknown>);
    }

    if (col === 'profil') {
      const rows = await this.fetchAllChunks('profil', '*', (q) => {
        let next = q.order('opd', { ascending: true }).order('nama', { ascending: true });
        if (opdOnly) next = next.eq('opd', opdOnly);
        return next;
      });
      return rows.map((r) => mapProfilFromDb(r) as unknown as Record<string, unknown>);
    }

    if (col === 'kebprio') {
      const rows = await this.fetchAllChunks('kebprio', '*', (q) => q.order('kebutuhan', { ascending: true }));
      return rows;
    }

    if (col === 'program') {
      const rows = await this.fetchAllChunks('program', '*', (q) => q.order('kebutuhan', { ascending: true }));
      return rows.map((r) => mapProgramFromDb(r) as unknown as Record<string, unknown>);
    }

    if (col === 'idp') {
      const rows = await this.fetchAllChunks('idp', '*', (q) => {
        let next = q.order('opd', { ascending: true }).order('nama', { ascending: true });
        if (opdOnly) next = next.eq('opd', opdOnly);
        if (nipOnly) next = next.eq('nip', nipOnly);
        return next;
      });
      return rows.map((r) => mapIdpFromDb(r) as unknown as Record<string, unknown>);
    }

    if (col === 'f8') {
      const rows = await this.fetchAllChunks('f8', '*', (q) => q.order('tanggal', { ascending: false }));
      return rows.map((r) => mapF8FromDb(r) as unknown as Record<string, unknown>);
    }

    if (col === 'f9') {
      const rows = await this.fetchAllChunks('f9', '*', (q) => q.order('opd', { ascending: true }));
      return rows.map((r) => mapF9FromDb(r) as unknown as Record<string, unknown>);
    }

    if (col === 'tim') {
      return this.fetchAllChunks('tim', '*', (q) => q.order('nama', { ascending: true }));
    }

    if (col === 'tugas') {
      return this.fetchAllChunks('tugas', '*', (q) => q.order('urut', { ascending: true }));
    }

    if (col === 'forum') {
      return this.fetchAllChunks('forum', '*', (q) => q.order('tanggal', { ascending: true }));
    }

    if (col === 'dok') {
      const rows = await this.fetchAllChunks('dok', '*', (q) => q.order('id', { ascending: true }));
      return rows.map((r) => mapDokFromDb(r) as unknown as Record<string, unknown>);
    }

    if (col === 'klar') {
      const rows = await this.fetchAllChunks('klar', '*', (q) => {
        const ordered = q.order('tanggal', { ascending: false });
        return opdOnly ? ordered.eq('opd', opdOnly) : ordered;
      });
      return rows;
    }

    if (col === 'akun') {
      const rows = await this.fetchAllChunks('akun', '*', (q) => q.order('created_at', { ascending: true }));
      return rows.map((r) => mapAkunFromDb(r) as unknown as Record<string, unknown>);
    }

    return [];
  }

  async findById(
    _ctx: DbSessionContext,
    col: CollectionName,
    id: string
  ): Promise<Record<string, unknown> | null> {
    if (col === 'conf') return (await this.getConf()) as unknown as Record<string, unknown>;
    const { data, error } = await this.client.from(col).select('*').eq('id', id).maybeSingle();
    if (error) throw new Error(`Galat Supabase (findById ${col}): ${error.message}`);
    if (!data) return null;
    const row = data as Record<string, unknown>;
    if (col === 'opd') return mapOpdFromDb(row) as unknown as Record<string, unknown>;
    if (col === 'pegawai') return mapPegawaiFromDb(row) as unknown as Record<string, unknown>;
    if (col === 'profil') return mapProfilFromDb(row) as unknown as Record<string, unknown>;
    if (col === 'program') return mapProgramFromDb(row) as unknown as Record<string, unknown>;
    if (col === 'idp') return mapIdpFromDb(row) as unknown as Record<string, unknown>;
    if (col === 'f8') return mapF8FromDb(row) as unknown as Record<string, unknown>;
    if (col === 'f9') return mapF9FromDb(row) as unknown as Record<string, unknown>;
    if (col === 'dok') return mapDokFromDb(row) as unknown as Record<string, unknown>;
    if (col === 'akun') return mapAkunFromDb(row) as unknown as Record<string, unknown>;
    return row;
  }

  async findPegawaiByNip(_ctx: DbSessionContext, nip: string): Promise<PegawaiItem | null> {
    const { data, error } = await this.client.from('pegawai').select('*').eq('nip', nip).maybeSingle();
    if (error) throw new Error(`Galat Supabase (findPegawaiByNip): ${error.message}`);
    return data ? mapPegawaiFromDb(data as Record<string, unknown>) : null;
  }

  async upsertItem(
    ctx: DbSessionContext,
    col: CollectionName,
    item: Record<string, unknown>
  ): Promise<Record<string, unknown>> {
    if (col === 'conf') {
      return (await this.upsertConf(ctx, item as unknown as ConfItem)) as unknown as Record<string, unknown>;
    }

    let payload: Record<string, unknown> = {};
    if (col === 'opd') {
      const r = item as unknown as OpdItem;
      payload = {
        id: r.id,
        nama: r.nama,
        kontak: r.kontak || '',
        c1: Boolean(r.c1),
        c2: Boolean(r.c2),
        c3: Boolean(r.c3),
        c4: Boolean(r.c4),
        catatan: r.catatan || '',
        demo: Boolean(r.demo),
      };
    } else if (col === 'pegawai') {
      const r = item as unknown as PegawaiItem;
      payload = {
        id: r.id,
        nama: r.nama,
        nip: r.nip,
        opd: r.opd,
        status: r.status === 'PPPK' ? 'PPPK' : 'PNS',
        jabatan: r.jabatan || '',
        pendidikan: r.pendidikan || '',
        jp_lalu: toNullableNum(r.jpLalu),
        demo: Boolean(r.demo),
      };
    } else if (col === 'profil') {
      const r = item as unknown as ProfilItem;
      payload = {
        id: r.id,
        pegawai_id: r.pegawaiId,
        nama: r.nama,
        nip: r.nip,
        opd: r.opd,
        kebutuhan: r.kebutuhan,
        jenis: r.jenis || 'Teknis',
        aspek: r.aspek || 'Pengetahuan',
        skor_k: toNullableNum(r.skorK),
        skor_kinerja: toNullableNum(r.skorKinerja),
        level: r.level || 'Operasional',
        catatan: r.catatan || '',
        demo: Boolean(r.demo),
      };
    } else if (col === 'kebprio') {
      const r = item as unknown as KebPrioItem;
      payload = {
        id: r.id || slugKeb(r.kebutuhan),
        kebutuhan: r.kebutuhan,
        final: r.final || '',
        level: r.level || '',
        demo: Boolean(r.demo),
      };
    } else if (col === 'program') {
      const r = item as unknown as ProgramItem;
      payload = {
        id: r.id,
        kebutuhan: r.kebutuhan,
        jenis: r.jenis || 'Teknis',
        level: r.level || 'Operasional',
        tujuan: r.tujuan || '',
        sasaran: r.sasaran || '',
        metode: r.metode || 'Kombinasi',
        jalur: r.jalur || 'Pelatihan Klasikal',
        penyelenggara: r.penyelenggara || 'BKPSDM',
        p1: num(r.p1),
        p2: num(r.p2),
        p3: num(r.p3),
        p4: num(r.p4),
        p5: num(r.p5),
        biaya: num(r.biaya),
        status_clo: r.statusCLO || 'Belum diperiksa',
        status_tetap: r.statusTetap || 'Belum',
        catatan: r.catatan || '',
        real_peserta: toNullableNum(r.realPeserta),
        jp_rencana: toNullableNum(r.jpRencana),
        jp_real: toNullableNum(r.jpReal),
        ang_rencana: toNullableNum(r.angRencana),
        ang_real: toNullableNum(r.angReal),
        waktu_ok: r.waktuOk || '',
        metode_ok: r.metodeOk || '',
        kendala: r.kendala || '',
        rek: r.rek || '',
        demo: Boolean(r.demo),
      };
    } else if (col === 'idp') {
      const r = item as unknown as IdpItem;
      payload = {
        id: r.id,
        pegawai_id: r.pegawaiId,
        nama: r.nama,
        nip: r.nip,
        opd: r.opd,
        kompetensi: r.kompetensi,
        bentuk: r.bentuk || 'Pengetahuan',
        jp: num(r.jp),
        triwulan: r.triwulan || 'I',
        level: r.level || 'Teknis',
        formal: r.formal || '',
        sosial: r.sosial || '',
        pengalaman: r.pengalaman || '',
        kelompok: r.kelompok || '',
        skp: r.skp || '',
        keputusan: r.keputusan || 'Belum',
        catatan_v: r.catatanV || '',
        real_jp: toNullableNum(r.realJp),
        status_real: r.statusReal || '',
        dampak: r.dampak || '',
        tautan_bukti: r.tautanBukti || '',
        keterangan_bukti: r.keteranganBukti || '',
        demo: Boolean(r.demo),
      };
    } else if (col === 'f8') {
      const r = item as unknown as F8Item;
      payload = {
        id: r.id,
        program: r.program,
        tanggal: r.tanggal || '',
        penilai: r.penilai || 'Peserta',
        a1: toNullableNum(r.a1),
        a2: toNullableNum(r.a2),
        a3: toNullableNum(r.a3),
        a4: toNullableNum(r.a4),
        a5: toNullableNum(r.a5),
        a6: toNullableNum(r.a6),
        saran: r.saran || '',
        demo: Boolean(r.demo),
      };
    } else if (col === 'f9') {
      const r = item as unknown as F9Item;
      payload = {
        id: r.id,
        pegawai_id: r.pegawaiId,
        nama: r.nama,
        nip: r.nip,
        opd: r.opd,
        program: r.program,
        model: r.model || 'Kirkpatrick',
        l1: toNullableNum(r.l1),
        l2: toNullableNum(r.l2),
        l3: toNullableNum(r.l3),
        l4: toNullableNum(r.l4),
        bukti: r.bukti || '',
        persepsi: r.persepsi || 'Meningkat',
        tindak: r.tindak || '',
        demo: Boolean(r.demo),
      };
    } else if (col === 'dok') {
      const r = item as unknown as DokItem;
      payload = {
        id: r.id,
        nama: r.nama,
        jenis: r.jenis || 'Dokumen',
        status: r.status || 'Belum',
        nomor: r.nomor || '',
        tanggal: r.tanggal || '',
        catatan: r.catatan || '',
        tautan_bukti: r.tautanBukti || '',
        keterangan_bukti: r.keteranganBukti || '',
        demo: Boolean(r.demo),
      };
    } else if (col === 'akun') {
      const r = item as unknown as AkunItem;
      const { error } = await this.client
        .from('akun')
        .update({
          display_name: r.displayName,
          role: r.role,
          opd: r.opd || '',
          nip: r.nip || '',
        })
        .eq('id', r.id);
      if (error) throw new Error(`Galat Supabase (update akun): ${error.message}`);
      return item;
    } else if (col === 'tim') {
      const r = item as unknown as TimItem;
      payload = {
        id: r.id,
        nama: r.nama,
        jabatan: r.jabatan || '',
        peran: r.peran || '',
        tugas: r.tugas || '',
        kontak: r.kontak || '',
        demo: Boolean(r.demo),
      };
    } else if (col === 'tugas') {
      const r = item as unknown as TugasItem;
      payload = {
        id: r.id,
        urut: num(r.urut) || 1,
        nama: r.nama,
        pic: r.pic || '',
        durasi: Math.max(1, num(r.durasi) || 1),
        status: r.status || 'Belum mulai',
        keluaran: r.keluaran || '',
        catatan: r.catatan || '',
        demo: Boolean(r.demo),
      };
    } else if (col === 'forum') {
      const r = item as unknown as ForumItem;
      payload = {
        id: r.id,
        jenis: r.jenis,
        tanggal: r.tanggal || '',
        waktu: r.waktu || '',
        tempat: r.tempat || '',
        agenda: r.agenda || '',
        undangan: r.undangan || '',
        hadir: r.hadir || '',
        keputusan: r.keputusan || '',
        status: r.status || 'Direncanakan',
        demo: Boolean(r.demo),
      };
    } else if (col === 'klar') {
      const r = item as unknown as KlarItem;
      payload = {
        id: r.id,
        opd: r.opd || '',
        tanggal: r.tanggal || '',
        kebutuhan: r.kebutuhan,
        temuan: r.temuan || '',
        tindak: r.tindak || '',
        status: r.status || 'Terbuka',
        demo: Boolean(r.demo),
      };
    } else {
      payload = { ...item };
    }

    const { error } = await this.client.from(col).upsert(payload, { onConflict: 'id' });
    if (error) throw new Error(`Galat Supabase (upsert ${col}): ${error.message}`);
    return item;
  }

  async deleteItem(_ctx: DbSessionContext, col: CollectionName, id: string): Promise<boolean> {
    if (col === 'conf') return false;
    const { data, error } = await this.client.from(col).delete().eq('id', id).select('id');
    if (error) throw new Error(`Galat Supabase (delete ${col}): ${error.message}`);
    return Array.isArray(data) && data.length > 0;
  }

  async listPegawaiPaged(ctx: DbSessionContext, query: PegawaiQuery): Promise<PagedResponse<PegawaiItem>> {
    const { page, pageSize, offset } = normalizePageParams(query.page, query.pageSize);
    const opdFilter = ctx.role === 'opd' ? ctx.opd || '__none__' : safeStr(query.opd, 200);
    const nipFilter = ctx.role === 'asn' ? ctx.nip || '__none__' : safeStr(query.nip, 30);
    const statusFilter = safeStr(query.status, 20);
    const search = sanitizeSearchKeyword(query.search);

    let q = this.client
      .from('pegawai')
      .select('*', { count: 'exact' })
      .order('opd', { ascending: true })
      .order('nama', { ascending: true })
      .range(offset, offset + pageSize - 1);

    if (opdFilter) q = q.eq('opd', opdFilter);
    if (nipFilter) q = q.eq('nip', nipFilter);
    if (statusFilter) q = q.eq('status', statusFilter);
    if (search) {
      q = q.or(`nama.ilike.%${search}%,nip.ilike.%${search}%,jabatan.ilike.%${search}%,opd.ilike.%${search}%`);
    }

    const { data, count, error } = await q;
    if (error) throw new Error(`Galat Supabase (listPegawaiPaged): ${error.message}`);

    return {
      items: (data || []).map((r) => mapPegawaiFromDb(r as Record<string, unknown>)),
      total: count || 0,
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
    const search = sanitizeSearchKeyword(params.search);
    const limit = Math.min(50, Math.max(1, Math.floor(Number(params.limit) || 50)));

    let q = this.client
      .from('pegawai')
      .select('*')
      .order('opd', { ascending: true })
      .order('nama', { ascending: true })
      .limit(limit);

    if (opdFilter) q = q.eq('opd', opdFilter);
    if (nipFilter) q = q.eq('nip', nipFilter);
    if (search) {
      q = q.or(`nama.ilike.%${search}%,nip.ilike.%${search}%,opd.ilike.%${search}%`);
    }
    const { data, error } = await q;
    if (error) throw new Error(`Galat Supabase (lookupPegawai): ${error.message}`);
    return (data || []).map((r) => mapPegawaiFromDb(r as Record<string, unknown>));
  }

  async listProfilPaged(ctx: DbSessionContext, query: ProfilQuery): Promise<PagedResponse<ProfilItem>> {
    const { page, pageSize, offset } = normalizePageParams(query.page, query.pageSize);
    const opdFilter = ctx.role === 'opd' ? ctx.opd || '__none__' : safeStr(query.opd, 200);
    const search = sanitizeSearchKeyword(query.search);

    let q = this.client
      .from('profil')
      .select('*', { count: 'exact' })
      .order('opd', { ascending: true })
      .order('nama', { ascending: true })
      .order('kebutuhan', { ascending: true })
      .range(offset, offset + pageSize - 1);

    if (opdFilter) q = q.eq('opd', opdFilter);
    if (search) {
      q = q.or(`nama.ilike.%${search}%,opd.ilike.%${search}%,kebutuhan.ilike.%${search}%`);
    }

    const { data, count, error } = await q;
    if (error) throw new Error(`Galat Supabase (listProfilPaged): ${error.message}`);

    return {
      items: (data || []).map((r) => mapProfilFromDb(r as Record<string, unknown>)),
      total: count || 0,
      page,
      pageSize,
    };
  }

  async listIdpPaged(ctx: DbSessionContext, query: IdpQuery): Promise<IdpPagedResponse> {
    const { page, pageSize, offset } = normalizePageParams(query.page, query.pageSize);
    const opdFilter = ctx.role === 'opd' ? ctx.opd || '__none__' : safeStr(query.opd, 200);
    const nipFilter = ctx.role === 'asn' ? ctx.nip || '__none__' : safeStr(query.nip, 30);
    const levelFilter = safeStr(query.level, 40);
    const search = sanitizeSearchKeyword(query.search);

    const applyFilters = (q: any) => {
      let next = q;
      if (opdFilter) next = next.eq('opd', opdFilter);
      if (nipFilter) next = next.eq('nip', nipFilter);
      if (levelFilter) next = next.eq('level', levelFilter);
      if (search) {
        next = next.or(
          `nama.ilike.%${search}%,opd.ilike.%${search}%,kompetensi.ilike.%${search}%,kelompok.ilike.%${search}%`
        );
      }
      return next;
    };

    const pagedRes = await applyFilters(
      this.client
        .from('idp')
        .select('*', { count: 'exact' })
        .order('opd', { ascending: true })
        .order('nama', { ascending: true })
        .order('triwulan', { ascending: true })
        .range(offset, offset + pageSize - 1)
    );
    if (pagedRes.error) {
      throw new Error(`Galat Supabase (listIdpPaged): ${pagedRes.error.message}`);
    }

    // Ringkasan & rekap terfilter (hanya kolom ringkas)
    const recapRows = await this.fetchAllChunks('idp', 'level,kelompok,keputusan,jp,real_jp', applyFilters);
    let approved = 0;
    let jpRencana = 0;
    let jpReal = 0;
    const byLevel = new Map<string, { count: number; jr: number; jl: number }>();
    const byKel = new Map<string, { count: number; jr: number; jl: number }>();

    for (const r of recapRows) {
      if (r.keputusan === 'Disetujui') {
        approved += 1;
        const j = Number(r.jp || 0);
        const rj = Number(r.real_jp || 0);
        jpRencana += j;
        jpReal += rj;

        const lv = String(r.level || '');
        const lvCur = byLevel.get(lv) || { count: 0, jr: 0, jl: 0 };
        lvCur.count += 1;
        lvCur.jr += j;
        lvCur.jl += rj;
        byLevel.set(lv, lvCur);

        const kel = String(r.kelompok || '').trim() || '(belum diisi)';
        const kelCur = byKel.get(kel) || { count: 0, jr: 0, jl: 0 };
        kelCur.count += 1;
        kelCur.jr += j;
        kelCur.jl += rj;
        byKel.set(kel, kelCur);
      }
    }

    return {
      items: (pagedRes.data || []).map((r: Record<string, unknown>) => mapIdpFromDb(r)),
      total: pagedRes.count || 0,
      page,
      pageSize,
      summary: {
        total: pagedRes.count || 0,
        approved,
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
    const opdFilter = ctx.role === 'opd' ? ctx.opd || '__none__' : '';
    const [confMain, opdCountRes, kebprioRows, profilRows] = await Promise.all([
      this.getConf(),
      (() => {
        let q = this.client.from('opd').select('id', { count: 'exact', head: true });
        if (opdFilter) q = q.eq('nama', opdFilter);
        return q;
      })(),
      this.fetchAllChunks('kebprio', 'id,kebutuhan,final,level'),
      this.fetchAllChunks('profil', 'kebutuhan,jenis,aspek,opd,skor_k,skor_kinerja', (q) =>
        opdFilter ? q.eq('opd', opdFilter) : q
      ),
    ]);

    const kebMap = new Map<string, { final: string; level: string }>();
    for (const kp of kebprioRows) {
      kebMap.set(slugKeb(String(kp.kebutuhan || '')), {
        final: String(kp.final || ''),
        level: String(kp.level || ''),
      });
    }

    const groups = new Map<
      string,
      { kebutuhan: string; jenis: string; aspek: string; opds: Set<string>; n: number; sum: number; sc: number }
    >();
    for (const p of profilRows) {
      const k = String(p.kebutuhan || '').trim();
      if (!k) continue;
      let grp = groups.get(k);
      if (!grp) {
        grp = {
          kebutuhan: k,
          jenis: String(p.jenis || 'Teknis'),
          aspek: String(p.aspek || 'Pengetahuan'),
          opds: new Set<string>(),
          n: 0,
          sum: 0,
          sc: 0,
        };
        groups.set(k, grp);
      }
      if (p.opd) grp.opds.add(String(p.opd));
      grp.n += 1;
      const sg = skorGabungan({
        skorK: p.skor_k === null || p.skor_k === undefined ? '' : Number(p.skor_k),
        skorKinerja: p.skor_kinerja === null || p.skor_kinerja === undefined ? '' : Number(p.skor_kinerja),
      });
      if (sg > 0) {
        grp.sum += sg;
        grp.sc += 1;
      }
    }

    const rawGroups: RawF3GroupRow[] = Array.from(groups.values()).map((g) => {
      const fp = kebMap.get(slugKeb(g.kebutuhan));
      return {
        kebutuhan: g.kebutuhan,
        jenis: g.jenis,
        aspek: g.aspek,
        jOpd: g.opds.size,
        n: g.n,
        avg: g.sc ? Math.round((g.sum / g.sc) * 10) / 10 : 0,
        final: fp?.final || '',
        level: fp?.level || '',
      };
    });

    return buildF3SummaryFromGroups(rawGroups, opdCountRes.count || 0, confMain);
  }

  private async getDashboardAggregate(confMain: ConfItem): Promise<{
    aggregate: DashboardAggregate;
    f3Full: F3Summary;
  }> {
    const [
      opdRows,
      pegTotalRes,
      pegPnsRes,
      pegPppkRes,
      progRows,
      idpStatsRows,
      f8Rows,
      f9Rows,
      tugasRows,
      klarOpenRes,
      f3Full,
      profilScoreRows,
      demoCheckRes,
    ] = await Promise.all([
      this.fetchAllChunks('opd', 'id,c1,c2,c3,c4,demo'),
      this.client.from('pegawai').select('id', { count: 'exact', head: true }),
      this.client.from('pegawai').select('id', { count: 'exact', head: true }).eq('status', 'PNS'),
      this.client.from('pegawai').select('id', { count: 'exact', head: true }).eq('status', 'PPPK'),
      this.fetchAllChunks('program', '*'),
      this.fetchAllChunks('idp', 'keputusan,jp,real_jp,demo'),
      this.fetchAllChunks('f8', 'a1,a2,a3,a4,a5,a6'),
      this.fetchAllChunks('f9', 'l1,l2,l3,l4'),
      this.fetchAllChunks('tugas', '*'),
      this.client.from('klar').select('id', { count: 'exact', head: true }).neq('status', 'Selesai'),
      this.getF3Summary({ id: 'system-server', role: 'admin', opd: '', nip: '' }),
      this.fetchAllChunks('profil', 'jenis,skor_k,skor_kinerja,demo'),
      Promise.all([
        this.client.from('pegawai').select('id', { count: 'exact', head: true }).eq('demo', true),
      ]),
    ]);

    const programs = progRows.map(mapProgramFromDb);
    const ditetapkan = programs.filter((p) => p.statusTetap === 'Ditetapkan');
    const totalPesertaDitetapkan = ditetapkan.reduce(
      (acc, p) => acc + num(p.p1) + num(p.p2) + num(p.p3) + num(p.p4) + num(p.p5),
      0
    );
    const totalAnggaranDitetapkan = ditetapkan.reduce(
      (acc, p) => acc + (num(p.p1) + num(p.p2) + num(p.p3) + num(p.p4) + num(p.p5)) * num(p.biaya),
      0
    );

    const idpApproved = idpStatsRows.filter((i) => i.keputusan === 'Disetujui');
    const idpJpRencana = idpApproved.reduce((acc, i) => acc + Number(i.jp || 0), 0);
    const idpJpRealisasi = idpApproved.reduce((acc, i) => acc + Number(i.real_jp || 0), 0);

    const f7List = programs.map((p) => computeF7(p, confMain)).filter((x) => x !== null);
    const f7Sesuai = f7List.filter((e) => e!.status === 'Sesuai').length;

    const f8Vals = f8Rows
      .map((r) => [r.a1, r.a2, r.a3, r.a4, r.a5, r.a6].map(num).filter((v) => v > 0))
      .filter((vals) => vals.length > 0)
      .map((vals) => vals.reduce((a, b) => a + b, 0) / vals.length);

    const f9Vals = f9Rows
      .map((r) => [r.l1, r.l2, r.l3, r.l4].map(num).filter((v) => v > 0))
      .filter((vals) => vals.length > 0)
      .map((vals) => vals.reduce((a, b) => a + b, 0) / vals.length);

    const jadwalRes = computeJadwalMundur(tugasRows as unknown as TugasItem[], confMain);

    const jenisGapAvg = JENIS_KOMPETENSI.map((jenis: JenisKompetensi) => {
      const scores = profilScoreRows
        .filter((p) => p.jenis === jenis)
        .map((p) =>
          skorGabungan({
            skorK: p.skor_k === null || p.skor_k === undefined ? '' : Number(p.skor_k),
            skorKinerja: p.skor_kinerja === null || p.skor_kinerja === undefined ? '' : Number(p.skor_kinerja),
          })
        )
        .filter((v) => v > 0);
      const avg = scores.length ? Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10) / 10 : 0;
      return { jenis, avg };
    });

    const anggaranPerTahun = [0, 1, 2, 3, 4].map((idx) => {
      const key = `p${idx + 1}` as 'p1' | 'p2' | 'p3' | 'p4' | 'p5';
      return {
        tahun: confMain.tahunAwal + idx,
        anggaran: ditetapkan.reduce((acc, p) => acc + num(p[key]) * num(p.biaya), 0),
      };
    });

    const hasDemoData =
      opdRows.some((o) => Boolean(o.demo)) ||
      (demoCheckRes[0].count || 0) > 0 ||
      profilScoreRows.some((p) => Boolean(p.demo)) ||
      programs.some((p) => Boolean(p.demo)) ||
      idpStatsRows.some((i) => Boolean(i.demo));

    const aggregate: DashboardAggregate = {
      opdTotal: opdRows.length,
      opdLengkap: opdRows.filter((o) => o.c1 && o.c2 && o.c3 && o.c4).length,
      pegawaiTotal: pegTotalRes.count || 0,
      pegawaiPns: pegPnsRes.count || 0,
      pegawaiPppk: pegPppkRes.count || 0,
      kebutuhanTotal: f3Full.rows.length,
      kebutuhanTinggi: f3Full.rows.filter((r) => (r.final || r.saran) === 'Tinggi').length,
      programDitetapkan: ditetapkan.length,
      totalPesertaDitetapkan,
      totalAnggaranDitetapkan,
      idpTotal: idpStatsRows.length,
      idpDisetujui: idpApproved.length,
      idpJpRencana,
      idpJpRealisasi,
      f7Total: f7List.length,
      f7Sesuai,
      f8Rata: f8Vals.length ? f8Vals.reduce((a, b) => a + b, 0) / f8Vals.length : null,
      f9Rata: f9Vals.length ? f9Vals.reduce((a, b) => a + b, 0) / f9Vals.length : null,
      tahapanTerlambat: jadwalRes.overdueCount,
      tahapanTotal: tugasRows.length,
      klarifikasiTerbuka: klarOpenRes.count || 0,
      hasDemoData,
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
  }

  async getScopedDataset(akun: AkunItem): Promise<ScopedDataset> {
    const ctx: DbSessionContext = {
      id: akun.id,
      role: akun.role,
      opd: akun.opd || '',
      nip: akun.nip || '',
    };
    const confMain = await this.getConf();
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
      return {
        opd: [],
        pegawai: akun.nip ? pegPaged.items : [],
        profil: [],
        kebprio: [],
        program: [],
        idp: akun.nip ? idpPaged.items : [],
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
        pegawaiTotal: akun.nip ? pegPaged.total : 0,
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
      pegOpdRaw,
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
      role === 'admin' ? this.listAudit() : Promise.resolve([]),
      this.fetchAllChunks('pegawai', 'opd', (q) => (opdFilter ? q.eq('opd', opdFilter) : q)),
      role === 'opd' ? this.getF3Summary(ctx) : Promise.resolve(f3Full),
    ]);

    const pegawaiCountByOpd: Record<string, number> = {};
    for (const r of pegOpdRaw) {
      const k = String(r.opd || '');
      if (k) pegawaiCountByOpd[k] = (pegawaiCountByOpd[k] || 0) + 1;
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
    _ctx: DbSessionContext,
    opds: Array<{ id: string; nama: string; catatan: string }>
  ): Promise<number> {
    if (opds.length === 0) return 0;
    const existing = await this.fetchAllChunks('opd', 'nama');
    const existingSet = new Set(existing.map((o) => String(o.nama || '').toLowerCase()));
    const toInsert = opds
      .filter((o) => !existingSet.has(o.nama.toLowerCase()))
      .map((o) => ({
        id: o.id,
        nama: o.nama,
        kontak: '',
        c1: false,
        c2: false,
        c3: false,
        c4: false,
        catatan: o.catatan,
        demo: false,
      }));
    if (toInsert.length === 0) return 0;
    const { error } = await this.client.from('opd').insert(toInsert);
    if (error) throw new Error(`Galat Supabase (ensureOpdBatch): ${error.message}`);
    return toInsert.length;
  }

  async importPegawaiBatch(
    _ctx: DbSessionContext,
    rows: PegawaiImportInputRow[],
    roleScopeOpd?: string
  ): Promise<{ inserted: number; updated: number; skipped: number; errors: string[] }> {
    const [opdRows, existingPegRows] = await Promise.all([
      this.fetchAllChunks('opd', 'nama'),
      this.fetchAllChunks('pegawai', 'id,nip,opd,jabatan,pendidikan,jp_lalu'),
    ]);
    const opdSet = new Set(opdRows.map((o) => String(o.nama || '')));
    const existingByNip = new Map<string, Record<string, unknown>>();
    for (const p of existingPegRows) {
      existingByNip.set(String(p.nip || ''), p);
    }

    let inserted = 0;
    let updated = 0;
    let skipped = 0;
    const errors: string[] = [];
    const upsertMap = new Map<string, Record<string, unknown>>();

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

      const existing = existingByNip.get(nip);
      if (existing && roleScopeOpd && String(existing.opd || '') !== roleScopeOpd) {
        skipped += 1;
        errors.push(`Baris impor ke-${i + 1}: NIP sudah terdaftar di OPD lain.`);
        continue;
      }

      if (existing || upsertMap.has(nip)) {
        updated += 1;
      } else {
        inserted += 1;
      }

      const cur = upsertMap.get(nip) || existing;
      upsertMap.set(nip, {
        id: cur ? String(cur.id) : r.id || makeId('g'),
        nama,
        nip,
        opd,
        status: r.status === 'PPPK' ? 'PPPK' : 'PNS',
        jabatan: safeStr(r.jabatan, 160) || String(cur?.jabatan || ''),
        pendidikan: safeStr(r.pendidikan, 80) || String(cur?.pendidikan || ''),
        jp_lalu:
          r.jpLalu !== undefined && r.jpLalu !== ''
            ? clampNum(r.jpLalu, 0, 1000, 0)
            : cur?.jp_lalu ?? null,
        demo: false,
      });
    }

    const batchValues = Array.from(upsertMap.values());
    const chunkSize = 500;
    for (let i = 0; i < batchValues.length; i += chunkSize) {
      const chunk = batchValues.slice(i, i + chunkSize);
      const { error } = await this.client.from('pegawai').upsert(chunk, { onConflict: 'nip' });
      if (error) {
        throw new Error(`Galat Supabase (importPegawaiBatch): ${error.message}`);
      }
    }

    return { inserted, updated, skipped, errors };
  }

  async clearDemoData(): Promise<number> {
    const tables = [
      'f9',
      'idp',
      'profil',
      'program',
      'kebprio',
      'f8',
      'pegawai',
      'opd',
      'tim',
      'tugas',
      'forum',
      'dok',
      'klar',
    ];
    let removed = 0;
    for (const tbl of tables) {
      const { data, error } = await this.client.from(tbl).delete().eq('demo', true).select('id');
      if (error) throw new Error(`Galat Supabase (clearDemo ${tbl}): ${error.message}`);
      removed += Array.isArray(data) ? data.length : 0;
    }
    return removed;
  }

  async resetDemoData(): Promise<void> {
    await this.clearDemoData();
    const { createSeedDatabase } = await import('../seed.js');
    const seeded = createSeedDatabase();
    if (seeded.conf[0]) {
      await this.upsertConf(systemAuthCtx(), seeded.conf[0]);
    }
    const upsertAll = async (tbl: CollectionName, rows: Array<Record<string, unknown>>) => {
      for (const r of rows) {
        await this.upsertItem(systemAuthCtx(), tbl, r);
      }
    };
    await upsertAll('opd', seeded.opd as unknown as Array<Record<string, unknown>>);
    await upsertAll('pegawai', seeded.pegawai as unknown as Array<Record<string, unknown>>);
    await upsertAll('profil', seeded.profil as unknown as Array<Record<string, unknown>>);
    await upsertAll('program', seeded.program as unknown as Array<Record<string, unknown>>);
    await upsertAll('idp', seeded.idp as unknown as Array<Record<string, unknown>>);
    await upsertAll('f8', seeded.f8 as unknown as Array<Record<string, unknown>>);
    await upsertAll('f9', seeded.f9 as unknown as Array<Record<string, unknown>>);
    await upsertAll('tim', seeded.tim as unknown as Array<Record<string, unknown>>);
    await upsertAll('tugas', seeded.tugas as unknown as Array<Record<string, unknown>>);
    await upsertAll('forum', seeded.forum as unknown as Array<Record<string, unknown>>);
    await upsertAll('dok', seeded.dok as unknown as Array<Record<string, unknown>>);
    await upsertAll('klar', seeded.klar as unknown as Array<Record<string, unknown>>);
  }

  async listAttachments(ctx: DbSessionContext): Promise<AttachmentMeta[]> {
    const rows = await this.fetchAllChunks('attachments', '*', (q) =>
      q.order('uploaded_at', { ascending: false })
    );
    const all = rows.map(mapAttachmentFromDb);
    if (ctx.role === 'admin' || ctx.role === 'pimpinan') return all;
    if (ctx.role === 'opd') {
      const idpRows = await this.fetchAllChunks('idp', 'id', (q) => q.eq('opd', ctx.opd || '__none__'));
      const idSet = new Set(idpRows.map((i) => String(i.id)));
      return all.filter((a) => a.targetType === 'dok' || (a.targetType === 'idp' && idSet.has(a.targetId)));
    }
    if (ctx.role === 'asn') {
      const idpRows = await this.fetchAllChunks('idp', 'id', (q) => q.eq('nip', ctx.nip || '__none__'));
      const idSet = new Set(idpRows.map((i) => String(i.id)));
      return all.filter((a) => a.targetType === 'idp' && idSet.has(a.targetId));
    }
    return [];
  }

  async findAttachmentById(_ctx: DbSessionContext, id: string): Promise<AttachmentMeta | null> {
    const { data, error } = await this.client.from('attachments').select('*').eq('id', id).maybeSingle();
    if (error) throw new Error(`Galat Supabase (findAttachment): ${error.message}`);
    return data ? mapAttachmentFromDb(data as Record<string, unknown>) : null;
  }

  async insertAttachment(_ctx: DbSessionContext, att: AttachmentMeta): Promise<AttachmentMeta> {
    const { data, error } = await this.client
      .from('attachments')
      .insert({
        id: att.id,
        target_type: att.targetType,
        target_id: att.targetId,
        file_name: att.fileName,
        mime_type: att.mimeType || '',
        size_bytes: att.size || 0,
        storage_key: att.storageKey || '',
        tautan_bukti: att.tautanBukti || '',
        keterangan: att.keterangan || '',
        uploaded_by: att.uploadedBy,
      })
      .select('*')
      .single();
    if (error) throw new Error(`Galat Supabase (insertAttachment): ${error.message}`);
    return data ? mapAttachmentFromDb(data as Record<string, unknown>) : att;
  }

  async deleteAttachment(_ctx: DbSessionContext, id: string): Promise<boolean> {
    const { data, error } = await this.client.from('attachments').delete().eq('id', id).select('id');
    if (error) throw new Error(`Galat Supabase (deleteAttachment): ${error.message}`);
    return Array.isArray(data) && data.length > 0;
  }

  async listBackupHistory(): Promise<BackupHistoryItem[]> {
    const { data, error } = await this.client
      .from('riwayat_cadangan')
      .select('id,created_at,actor_id,actor_name,format,file_name,total_rows,notes')
      .order('created_at', { ascending: false })
      .limit(200);
    if (error) throw new Error(`Galat Supabase (listBackupHistory): ${error.message}`);
    return (data || []).map((r) => ({
      id: String(r.id),
      createdAt: String(r.created_at || ''),
      actorId: String(r.actor_id || ''),
      actorName: String(r.actor_name || ''),
      format: (r.format as BackupHistoryItem['format']) || 'json',
      fileName: String(r.file_name || ''),
      totalRows: Number(r.total_rows || 0),
      notes: String(r.notes || ''),
    }));
  }

  async recordBackupHistory(
    _ctx: DbSessionContext,
    entry: Omit<BackupHistoryItem, 'id' | 'createdAt'>
  ): Promise<BackupHistoryItem> {
    const id = makeId('bak');
    const { data, error } = await this.client
      .from('riwayat_cadangan')
      .insert({
        id,
        actor_id: entry.actorId,
        actor_name: entry.actorName,
        format: entry.format,
        file_name: entry.fileName || '',
        total_rows: entry.totalRows || 0,
        notes: entry.notes || '',
      })
      .select('id,created_at,actor_id,actor_name,format,file_name,total_rows,notes')
      .single();
    if (error) throw new Error(`Galat Supabase (recordBackupHistory): ${error.message}`);
    return {
      id: String(data?.id || id),
      createdAt: String(data?.created_at || new Date().toISOString()),
      actorId: String(data?.actor_id || entry.actorId),
      actorName: String(data?.actor_name || entry.actorName),
      format: (data?.format as BackupHistoryItem['format']) || entry.format,
      fileName: String(data?.file_name || entry.fileName),
      totalRows: Number(data?.total_rows ?? entry.totalRows),
      notes: String(data?.notes || entry.notes),
    };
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
    const clearOrder = [
      'attachments',
      'f9',
      'idp',
      'profil',
      'program',
      'kebprio',
      'f8',
      'pegawai',
      'opd',
      'tim',
      'tugas',
      'forum',
      'dok',
      'klar',
    ];
    for (const tbl of clearOrder) {
      const { error } = await this.client.from(tbl).delete().neq('id', '__never__');
      if (error) throw new Error(`Galat Supabase (clear ${tbl}): ${error.message}`);
    }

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
          await this.upsertItem(ctx, 'pegawai', { ...row, id, nip });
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
          await this.upsertItem(ctx, col, { ...row, id });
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
      const targetId = safeStr(att?.targetId, 80);
      const fileName = safeStr(att?.fileName, 180);
      if (!targetId || !fileName) continue;
      await this.insertAttachment(ctx, {
        id: safeStr(att?.id, 80) || makeId('att'),
        targetType: att?.targetType === 'dok' ? 'dok' : 'idp',
        targetId,
        fileName,
        mimeType: safeStr(att?.mimeType, 120),
        size: Number(att?.size || 0),
        storageKey: safeStr(att?.storageKey, 200),
        tautanBukti: safeStr(att?.tautanBukti, 1000),
        keterangan: safeStr(att?.keterangan, 400),
        uploadedAt: safeStr(att?.uploadedAt, 60) || new Date().toISOString(),
        uploadedBy: safeStr(att?.uploadedBy, 160),
      });
      attCount += 1;
    }
    counts.attachments = attCount;

    return counts;
  }
}
