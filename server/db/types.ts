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
  UserRole,
} from '../../src/types/simKompetensi.js';
import type { AuthCredential } from '../seed.js';

export type DbDriverName = 'supabase' | 'postgres' | 'memory';

export interface DbSessionContext {
  id: string;
  role: UserRole | 'system_auth';
  opd: string;
  nip: string;
}

export interface PegawaiQuery {
  opd?: string;
  status?: string;
  nip?: string;
  search?: string;
  page?: number;
  pageSize?: number;
}

export interface ProfilQuery {
  opd?: string;
  search?: string;
  page?: number;
  pageSize?: number;
}

export interface IdpQuery {
  opd?: string;
  nip?: string;
  level?: string;
  search?: string;
  page?: number;
  pageSize?: number;
}

export interface PegawaiImportInputRow {
  id: string;
  nama: string;
  nip: string;
  opd: string;
  status: 'PNS' | 'PPPK';
  jabatan: string;
  pendidikan: string;
  jpLalu: number | '';
}

export interface DbRepository {
  readonly driver: DbDriverName;

  initialize(): Promise<void>;

  // Auth, akun & sesi
  findCredentialByEmail(email: string): Promise<(AuthCredential & AkunItem) | null>;
  findAkunById(id: string): Promise<AkunItem | null>;
  countAkun(): Promise<number>;
  createAkunWithCredential(akun: AkunItem, cred: AuthCredential): Promise<AkunItem>;
  updatePassword(
    uid: string,
    passwordHash: string,
    salt: string,
    mustChangePassword: boolean
  ): Promise<AkunItem | null>;

  createSession(jti: string, uid: string, expiresAtIso: string, ipAddress?: string): Promise<void>;
  revokeSession(jti: string, uid: string, expiresAtIso: string): Promise<void>;
  revokeAllUserSessions(uid: string, exceptJti?: string): Promise<void>;
  isSessionRevoked(jti: string): Promise<boolean>;
  pruneExpiredSessions(): Promise<void>;
  pingHealth(): Promise<{ ok: boolean; serverTime: string }>;

  // Pengaturan & jejak audit
  getConf(ctx?: DbSessionContext | null): Promise<ConfItem>;
  upsertConf(ctx: DbSessionContext, conf: ConfItem): Promise<ConfItem>;
  addAudit(ctx: DbSessionContext, entry: AuditLogItem): Promise<void>;
  listAudit(ctx: DbSessionContext): Promise<AuditLogItem[]>;

  // Operasi koleksi
  listCollection(ctx: DbSessionContext, col: CollectionName): Promise<Array<Record<string, unknown>>>;
  findById(ctx: DbSessionContext, col: CollectionName, id: string): Promise<Record<string, unknown> | null>;
  findPegawaiByNip(ctx: DbSessionContext, nip: string): Promise<PegawaiItem | null>;
  upsertItem(ctx: DbSessionContext, col: CollectionName, item: Record<string, unknown>): Promise<Record<string, unknown>>;
  deleteItem(ctx: DbSessionContext, col: CollectionName, id: string): Promise<boolean>;

  // Kueri terpaginasi, lookup ringan & agregat
  listPegawaiPaged(ctx: DbSessionContext, query: PegawaiQuery): Promise<PagedResponse<PegawaiItem>>;
  lookupPegawai(
    ctx: DbSessionContext,
    params: { opd?: string; nip?: string; search?: string; limit?: number }
  ): Promise<PegawaiItem[]>;
  listProfilPaged(ctx: DbSessionContext, query: ProfilQuery): Promise<PagedResponse<ProfilItem>>;
  listIdpPaged(ctx: DbSessionContext, query: IdpQuery): Promise<IdpPagedResponse>;
  getF3Summary(ctx: DbSessionContext): Promise<F3Summary>;
  getScopedDataset(akun: AkunItem): Promise<ScopedDataset>;

  // Impor & aksi admin
  ensureOpdBatch(
    ctx: DbSessionContext,
    opds: Array<{ id: string; nama: string; catatan: string }>
  ): Promise<number>;
  importPegawaiBatch(
    ctx: DbSessionContext,
    rows: PegawaiImportInputRow[],
    roleScopeOpd?: string
  ): Promise<{ inserted: number; updated: number; skipped: number; errors: string[] }>;
  clearDemoData(ctx: DbSessionContext): Promise<number>;
  resetDemoData(ctx: DbSessionContext): Promise<void>;

  // Lampiran & tautan bukti
  listAttachments(ctx: DbSessionContext): Promise<AttachmentMeta[]>;
  findAttachmentById(ctx: DbSessionContext, id: string): Promise<AttachmentMeta | null>;
  insertAttachment(ctx: DbSessionContext, att: AttachmentMeta): Promise<AttachmentMeta>;
  deleteAttachment(ctx: DbSessionContext, id: string): Promise<boolean>;

  // Cadangan & pemulihan data
  listBackupHistory(ctx: DbSessionContext): Promise<BackupHistoryItem[]>;
  recordBackupHistory(
    ctx: DbSessionContext,
    entry: Omit<BackupHistoryItem, 'id' | 'createdAt'>
  ): Promise<BackupHistoryItem>;
  exportBackupPayload(ctx: DbSessionContext): Promise<Record<string, unknown[]>>;
  restoreBackupPayload(
    ctx: DbSessionContext,
    payload: Record<string, unknown>
  ): Promise<Record<string, number>>;
}
