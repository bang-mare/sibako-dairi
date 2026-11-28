import type {
  AkunItem,
  AttachmentMeta,
  AuditLogItem,
  AuthPublicConfig,
  AuthSession,
  CollectionName,
  PegawaiItem,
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
    password: string;
    role: UserRole;
    opd?: string;
    nip?: string;
  }): Promise<AkunItem>;
  getMe(): Promise<AkunItem>;
  loadScopedData(): Promise<ScopedDataset>;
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
  downloadAttachment(att: AttachmentMeta): Promise<void>;
  deleteAttachment(id: string): Promise<void>;
  getAuditLogs(): Promise<AuditLogItem[]>;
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
    password: string;
    role: UserRole;
    opd?: string;
    nip?: string;
  }): Promise<AkunItem> {
    return this.request<AkunItem>('/api/admin/akun', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async getMe(): Promise<AkunItem> {
    const data = await this.request<{ user: AkunItem }>('/api/auth/me');
    return data.user;
  }

  async loadScopedData(): Promise<ScopedDataset> {
    return this.request<ScopedDataset>('/api/data');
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
}

export const dataProvider: IDataProvider = new ServerDataProvider();
