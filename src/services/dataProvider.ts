import type {
  AkunItem,
  AsnAccountImportResult,
  AttachmentMeta,
  AuditLogItem,
  AuthPublicConfig,
  AuthSession,
  BackupHistoryItem,
  CollectionName,
  EmailConfigStatus,
  IdpPagedResponse,
  PagedResponse,
  PegawaiItem,
  ProfilItem,
  ScopedDataset,
  UserRole,
} from '../types/simKompetensi.js';

/**
 * Antarmuka lapisan data terisolasi.
 * Saat ini memakai backend Express lokal sementara (`ServerDataProvider`) karena Firebase belum diaktifkan.
 * Untuk menyambungkan ke Firebase (Auth Google, Firestore, Storage), implementasikan antarmuka `IDataProvider`
 * menggunakan Firebase SDK tanpa mengubah komponen tampilan.
 */
export interface IDataProvider {
  getAuthConfig(): Promise<AuthPublicConfig>;
  login(email: string, password: string): Promise<AuthSession>;
  register(payload: {
    email: string;
    displayName: string;
    password: string;
    adminPasscode?: string;
  }): Promise<AuthSession>;
  logout(): Promise<void>;
  createAccount(payload: {
    email: string;
    displayName: string;
    password?: string;
    generateTempPassword?: boolean;
    role: UserRole;
    opd?: string;
    nip?: string;
  }): Promise<AkunItem & { tempPassword?: string }>;
  importAsnAccounts(rows: Array<{ nip: string; email: string; nama?: string }>): Promise<AsnAccountImportResult>;
  resetAccountPassword(id: string): Promise<{ user: AkunItem; tempPassword: string }>;
  changePassword(currentPassword: string, newPassword: string): Promise<{ user: AkunItem }>;
  getMe(): Promise<AkunItem>;
  loadScopedData(): Promise<ScopedDataset>;
  listPegawai(params: {
    page?: number;
    pageSize?: number;
    search?: string;
    opd?: string;
    status?: string;
  }): Promise<PagedResponse<PegawaiItem>>;
  lookupPegawai(params?: { search?: string; opd?: string; limit?: number }): Promise<PegawaiItem[]>;
  listProfil(params: {
    page?: number;
    pageSize?: number;
    search?: string;
    opd?: string;
  }): Promise<PagedResponse<ProfilItem>>;
  listIdp(params: {
    page?: number;
    pageSize?: number;
    search?: string;
    level?: string;
    opd?: string;
  }): Promise<IdpPagedResponse>;
  createItem<T extends Record<string, unknown>>(col: CollectionName, data: T): Promise<T & { id: string }>;
  updateItem<T extends Record<string, unknown>>(
    col: CollectionName,
    id: string,
    data: Partial<T>
  ): Promise<T & { id: string }>;
  deleteItem(col: CollectionName, id: string): Promise<void>;
  importPegawaiBatch(payload: {
    rows: Array<Partial<PegawaiItem>>;
    addNewOpds: boolean;
    newOpds: string[];
  }): Promise<{ inserted: number; updated: number; skipped: number; opdAdded: number; errors: string[] }>;
  generateProgramsFromF3(): Promise<{ created: number }>;
  seedStandard(col: 'tugas' | 'dok'): Promise<{ created: number }>;
  clearDemoData(): Promise<{ removed: number }>;
  resetDemoData(): Promise<void>;
  uploadAttachment(payload: {
    targetType: 'idp' | 'dok';
    targetId: string;
    file: File;
  }): Promise<AttachmentMeta>;
  addEvidenceLink(payload: {
    targetType: 'idp' | 'dok';
    targetId: string;
    tautanBukti: string;
    keterangan?: string;
    fileName?: string;
  }): Promise<AttachmentMeta>;
  downloadAttachment(att: AttachmentMeta): Promise<void>;
  deleteAttachment(id: string): Promise<void>;
  getAuditLogs(): Promise<AuditLogItem[]>;
  listBackups(): Promise<{ history: BackupHistoryItem[] }>;
  exportBackup(
    format: 'json' | 'xlsx',
    fileName?: string
  ): Promise<{
    meta: Record<string, unknown>;
    collections: Record<string, unknown[]>;
    historyEntry: BackupHistoryItem;
  }>;
  restoreBackup(
    data: unknown,
    fileName: string
  ): Promise<{ counts: Record<string, number>; totalRows: number; historyEntry: BackupHistoryItem }>;
  getEmailStatus(): Promise<EmailConfigStatus>;
  sendNotificationEmail(): Promise<{
    sent: boolean;
    mode: 'email' | 'in-app-only';
    provider: EmailConfigStatus['provider'];
    recipients: number;
    overdueCount: number;
    openKlarCount: number;
    message: string;
  }>;
  setToken(token: string | null): void;
}

class ServerDataProvider implements IDataProvider {
  // Token hanya disimpan di memori React/provider (bukan localStorage)
  private token: string | null = null;

  setToken(token: string | null): void {
    this.token = token;
  }

  private async request<T>(url: string, init: RequestInit = {}): Promise<T> {
    const headers = new Headers(init.headers || {});
    if (this.token) {
      headers.set('Authorization', `Bearer ${this.token}`);
    }
    if (init.body && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }

    const res = await fetch(url, { ...init, headers });
    if (!res.ok) {
      let msg = `Terjadi kesalahan (${res.status}).`;
      try {
        const body = (await res.json()) as { error?: string };
        if (body?.error) msg = body.error;
      } catch {
        // ignore JSON parse error
      }
      throw new Error(msg);
    }
    return (await res.json()) as T;
  }

  async getAuthConfig(): Promise<AuthPublicConfig> {
    return this.request<AuthPublicConfig>('/api/auth/config');
  }

  async login(email: string, password: string): Promise<AuthSession> {
    const session = await this.request<AuthSession>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    this.token = session.token;
    return session;
  }

  async register(payload: {
    email: string;
    displayName: string;
    password: string;
    adminPasscode?: string;
  }): Promise<AuthSession> {
    const session = await this.request<AuthSession>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    this.token = session.token;
    return session;
  }

  async logout(): Promise<void> {
    if (!this.token) return;
    try {
      await this.request<{ ok: boolean }>('/api/auth/logout', {
        method: 'POST',
      });
    } catch {
      // Tetap hapus token lokal jika token sudah kedaluwarsa di server
    } finally {
      this.token = null;
    }
  }

  async createAccount(payload: {
    email: string;
    displayName: string;
    password?: string;
    generateTempPassword?: boolean;
    role: UserRole;
    opd?: string;
    nip?: string;
  }): Promise<AkunItem & { tempPassword?: string }> {
    return this.request<AkunItem & { tempPassword?: string }>('/api/admin/akun', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async importAsnAccounts(
    rows: Array<{ nip: string; email: string; nama?: string }>
  ): Promise<AsnAccountImportResult> {
    return this.request<AsnAccountImportResult>('/api/admin/akun/import', {
      method: 'POST',
      body: JSON.stringify({ rows }),
    });
  }

  async resetAccountPassword(id: string): Promise<{ user: AkunItem; tempPassword: string }> {
    return this.request<{ user: AkunItem; tempPassword: string }>(
      `/api/admin/akun/${encodeURIComponent(id)}/reset-password`,
      { method: 'POST' }
    );
  }

  async changePassword(currentPassword: string, newPassword: string): Promise<{ user: AkunItem }> {
    return this.request<{ user: AkunItem }>('/api/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    });
  }

  async getMe(): Promise<AkunItem> {
    const data = await this.request<{ user: AkunItem }>('/api/auth/me');
    return data.user;
  }

  async loadScopedData(): Promise<ScopedDataset> {
    return this.request<ScopedDataset>('/api/data');
  }

  private buildQuery(params: Record<string, string | number | undefined>): string {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== '') qs.set(k, String(v));
    }
    const str = qs.toString();
    return str ? `?${str}` : '';
  }

  async listPegawai(params: {
    page?: number;
    pageSize?: number;
    search?: string;
    opd?: string;
    status?: string;
  }): Promise<PagedResponse<PegawaiItem>> {
    return this.request<PagedResponse<PegawaiItem>>(`/api/pegawai${this.buildQuery(params)}`);
  }

  async lookupPegawai(params: { search?: string; opd?: string; limit?: number } = {}): Promise<PegawaiItem[]> {
    return this.request<PegawaiItem[]>(`/api/pegawai/lookup${this.buildQuery(params)}`);
  }

  async listProfil(params: {
    page?: number;
    pageSize?: number;
    search?: string;
    opd?: string;
  }): Promise<PagedResponse<ProfilItem>> {
    return this.request<PagedResponse<ProfilItem>>(`/api/profil${this.buildQuery(params)}`);
  }

  async listIdp(params: {
    page?: number;
    pageSize?: number;
    search?: string;
    level?: string;
    opd?: string;
  }): Promise<IdpPagedResponse> {
    return this.request<IdpPagedResponse>(`/api/idp${this.buildQuery(params)}`);
  }

  async createItem<T extends Record<string, unknown>>(col: CollectionName, data: T): Promise<T & { id: string }> {
    return this.request<T & { id: string }>(`/api/col/${col}`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateItem<T extends Record<string, unknown>>(
    col: CollectionName,
    id: string,
    data: Partial<T>
  ): Promise<T & { id: string }> {
    return this.request<T & { id: string }>(`/api/col/${col}/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteItem(col: CollectionName, id: string): Promise<void> {
    await this.request(`/api/col/${col}/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  }

  async importPegawaiBatch(payload: {
    rows: Array<Partial<PegawaiItem>>;
    addNewOpds: boolean;
    newOpds: string[];
  }): Promise<{ inserted: number; updated: number; skipped: number; opdAdded: number; errors: string[] }> {
    return this.request('/api/import/pegawai', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async generateProgramsFromF3(): Promise<{ created: number }> {
    return this.request('/api/actions/generate-programs', { method: 'POST' });
  }

  async seedStandard(col: 'tugas' | 'dok'): Promise<{ created: number }> {
    return this.request(`/api/actions/seed-std/${col}`, { method: 'POST' });
  }

  async clearDemoData(): Promise<{ removed: number }> {
    return this.request('/api/actions/clear-demo', { method: 'POST' });
  }

  async resetDemoData(): Promise<void> {
    await this.request('/api/actions/reset-demo', { method: 'POST' });
  }

  async uploadAttachment(payload: {
    targetType: 'idp' | 'dok';
    targetId: string;
    file: File;
  }): Promise<AttachmentMeta> {
    const buffer = await payload.file.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    let binary = '';
    const chunkSize = 0x8000;
    for (let i = 0; i < bytes.length; i += chunkSize) {
      binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
    }
    const contentBase64 = btoa(binary);
    return this.request<AttachmentMeta>(
      `/api/attachments/${payload.targetType}/${encodeURIComponent(payload.targetId)}`,
      {
        method: 'POST',
        body: JSON.stringify({
          fileName: payload.file.name,
          mimeType: payload.file.type || 'application/octet-stream',
          contentBase64,
        }),
      }
    );
  }

  async addEvidenceLink(payload: {
    targetType: 'idp' | 'dok';
    targetId: string;
    tautanBukti: string;
    keterangan?: string;
    fileName?: string;
  }): Promise<AttachmentMeta> {
    return this.request<AttachmentMeta>(
      `/api/attachments/${payload.targetType}/${encodeURIComponent(payload.targetId)}/link`,
      {
        method: 'POST',
        body: JSON.stringify({
          tautanBukti: payload.tautanBukti,
          keterangan: payload.keterangan || '',
          fileName: payload.fileName || '',
        }),
      }
    );
  }

  async downloadAttachment(att: AttachmentMeta): Promise<void> {
    const headers = new Headers();
    if (this.token) {
      headers.set('Authorization', `Bearer ${this.token}`);
    }
    const res = await fetch(`/api/attachments/${encodeURIComponent(att.id)}/download`, { headers });
    if (!res.ok) {
      throw new Error('Gagal mengunduh berkas lampiran.');
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = att.fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  async deleteAttachment(id: string): Promise<void> {
    await this.request(`/api/attachments/${encodeURIComponent(id)}`, { method: 'DELETE' });
  }

  async getAuditLogs(): Promise<AuditLogItem[]> {
    return this.request<AuditLogItem[]>('/api/audit');
  }

  async listBackups(): Promise<{ history: BackupHistoryItem[] }> {
    return this.request<{ history: BackupHistoryItem[] }>('/api/admin/backups');
  }

  async exportBackup(
    format: 'json' | 'xlsx',
    fileName?: string
  ): Promise<{
    meta: Record<string, unknown>;
    collections: Record<string, unknown[]>;
    historyEntry: BackupHistoryItem;
  }> {
    return this.request('/api/admin/backup/export', {
      method: 'POST',
      body: JSON.stringify({ format, fileName }),
    });
  }

  async restoreBackup(
    data: unknown,
    fileName: string
  ): Promise<{ counts: Record<string, number>; totalRows: number; historyEntry: BackupHistoryItem }> {
    return this.request('/api/admin/backup/restore', {
      method: 'POST',
      body: JSON.stringify({ data, fileName }),
    });
  }

  async getEmailStatus(): Promise<EmailConfigStatus> {
    return this.request<EmailConfigStatus>('/api/notifications/email-status');
  }

  async sendNotificationEmail(): Promise<{
    sent: boolean;
    mode: 'email' | 'in-app-only';
    provider: EmailConfigStatus['provider'];
    recipients: number;
    overdueCount: number;
    openKlarCount: number;
    message: string;
  }> {
    return this.request('/api/notifications/send-email', { method: 'POST' });
  }
}

export const dataProvider: IDataProvider = new ServerDataProvider();
