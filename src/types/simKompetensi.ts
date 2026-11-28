export type UserRole = 'admin' | 'opd' | 'asn' | 'pimpinan' | 'belum';

export type JenisKompetensi = 'Teknis' | 'Manajerial' | 'Sosial Kultural';
export type AspekPengembangan = 'Pengetahuan' | 'Keterampilan' | 'Perilaku';
export type LevelKompetensi = 'Teknis' | 'Operasional' | 'Strategis';
export type StatusKepegawaian = 'PNS' | 'PPPK';
export type PrioritasLevel = 'Tinggi' | 'Sedang' | 'Rendah';

export type CollectionName =
  | 'opd'
  | 'pegawai'
  | 'profil'
  | 'kebprio'
  | 'program'
  | 'idp'
  | 'f8'
  | 'f9'
  | 'tim'
  | 'tugas'
  | 'forum'
  | 'dok'
  | 'klar'
  | 'akun'
  | 'conf';

export interface AttachmentMeta {
  id: string;
  targetType: 'idp' | 'dok';
  targetId: string;
  fileName: string;
  mimeType: string;
  size: number;
  storageKey?: string;
  tautanBukti?: string;
  keterangan?: string;
  uploadedAt: string;
  uploadedBy: string;
}

export interface OpdItem {
  id: string;
  nama: string;
  kontak: string;
  c1: boolean;
  c2: boolean;
  c3: boolean;
  c4: boolean;
  catatan: string;
  demo?: boolean;
}

export interface PegawaiItem {
  id: string;
  nama: string;
  nip: string;
  opd: string;
  status: StatusKepegawaian;
  jabatan: string;
  pendidikan: string;
  jpLalu: number | '';
  demo?: boolean;
}

export interface ProfilItem {
  id: string;
  pegawaiId: string;
  nama: string;
  nip: string;
  opd: string;
  kebutuhan: string;
  jenis: JenisKompetensi;
  aspek: AspekPengembangan;
  skorK: string | number;
  skorKinerja: string | number;
  level: LevelKompetensi;
  catatan?: string;
  demo?: boolean;
}

export interface KebPrioItem {
  id: string; // slug(kebutuhan)
  kebutuhan: string;
  final: '' | PrioritasLevel;
  level: '' | LevelKompetensi;
  demo?: boolean;
}

export interface ProgramItem {
  id: string;
  kebutuhan: string;
  jenis: JenisKompetensi;
  level: LevelKompetensi;
  tujuan: string;
  sasaran: string;
  metode: 'Formal' | 'Sosial' | 'Pengalaman' | 'Kombinasi' | string;
  jalur:
    | 'Pelatihan Klasikal'
    | 'Pelatihan Nonklasikal'
    | 'Pendidikan'
    | 'Rekognisi Pembelajaran Lampau'
    | 'Lainnya'
    | string;
  penyelenggara: string;
  p1: number | '';
  p2: number | '';
  p3: number | '';
  p4: number | '';
  p5: number | '';
  biaya: number | '';
  statusCLO: 'Belum diperiksa' | 'Disetujui' | 'Revisi' | 'Ditolak' | string;
  statusTetap: 'Belum' | 'Ditetapkan' | 'Ditunda' | 'Dicoret' | string;
  catatan?: string;
  // Evaluasi F7
  realPeserta?: number | '';
  jpRencana?: number | '';
  jpReal?: number | '';
  angRencana?: number | '';
  angReal?: number | '';
  waktuOk?: '' | 'Ya' | 'Tidak';
  metodeOk?: '' | 'Ya' | 'Tidak';
  kendala?: string;
  rek?: string;
  demo?: boolean;
}

export interface IdpItem {
  id: string;
  pegawaiId: string;
  nama: string;
  nip: string;
  opd: string;
  kompetensi: string;
  bentuk: AspekPengembangan;
  jp: number | '';
  triwulan: 'I' | 'II' | 'III' | 'IV' | string;
  level: LevelKompetensi;
  formal?: string;
  sosial?: string;
  pengalaman?: string;
  kelompok?: string;
  skp?: string;
  keputusan: 'Belum' | 'Disetujui' | 'Revisi' | 'Ditolak' | string;
  catatanV?: string;
  realJp?: number | '';
  statusReal?: '' | 'Selesai' | 'Sebagian' | 'Belum' | 'Dibatalkan' | string;
  dampak?: string;
  tautanBukti?: string;
  keteranganBukti?: string;
  attachments?: AttachmentMeta[];
  demo?: boolean;
}

export interface F8Item {
  id: string;
  program: string;
  tanggal: string;
  penilai: 'Peserta' | 'Penyelenggara' | 'Atasan' | string;
  a1: number | string;
  a2: number | string;
  a3: number | string;
  a4: number | string;
  a5: number | string;
  a6: number | string;
  saran: string;
  demo?: boolean;
}

export interface F9Item {
  id: string;
  pegawaiId: string;
  nama: string;
  nip: string;
  opd: string;
  program: string;
  model: 'Kirkpatrick' | 'RoTI' | 'CIPPO' | string;
  l1: number | string;
  l2: number | string;
  l3: number | string;
  l4: number | string;
  bukti: string;
  persepsi: 'Meningkat' | 'Tetap' | 'Menurun' | string;
  tindak?: string;
  demo?: boolean;
}

export interface TimItem {
  id: string;
  nama: string;
  jabatan: string;
  peran: string;
  tugas: string;
  kontak: string;
  demo?: boolean;
}

export interface TugasItem {
  id: string;
  urut: number;
  nama: string;
  pic: string;
  durasi: number;
  status: 'Belum mulai' | 'Berjalan' | 'Selesai' | string;
  keluaran: string;
  catatan?: string;
  demo?: boolean;
}

export interface ForumItem {
  id: string;
  jenis: 'Operasional (CLO)' | 'Strategis (PPK/Bupati)' | string;
  tanggal: string;
  waktu: string;
  tempat: string;
  agenda: string;
  undangan: string;
  hadir: string;
  keputusan: string;
  status: 'Direncanakan' | 'Terlaksana' | 'Ditunda' | string;
  demo?: boolean;
}

export interface DokItem {
  id: string;
  nama: string;
  jenis: 'SK' | 'Surat' | 'Laporan' | 'Berita acara' | 'Dokumen' | string;
  status: 'Belum' | 'Draf' | 'Diajukan' | 'Diparaf' | 'Terbit' | string;
  nomor?: string;
  tanggal?: string;
  catatan?: string;
  tautanBukti?: string;
  keteranganBukti?: string;
  attachments?: AttachmentMeta[];
  demo?: boolean;
}

export interface KlarItem {
  id: string;
  opd: string;
  tanggal: string;
  kebutuhan: string;
  temuan: string;
  tindak: string;
  status: 'Terbuka' | 'Selesai' | string;
  demo?: boolean;
}

export interface AkunItem {
  id: string;
  email: string;
  displayName: string;
  role: UserRole;
  opd: string;
  nip: string;
  mustChangePassword?: boolean;
  createdAt?: string;
}

export interface ConfItem {
  id: string; // 'main'
  tahunAwal: number;
  batas: string;
  kontak: string;
  targetSK: string;
  libur: string;
  jpMinimumPns: number;
  jpBatasPppk: number | null;
  ambangTinggi: number;
  ambangSedang: number;
  porsiTinggi: number;
  porsiSedang: number;
  ambangF7Sesuai: number;
  ambangF7Tidak: number;
  batasAnggaranF7: number;
  ambangF8Baik: number;
  ambangF9Tinggi: number;
  ambangF9Sedang: number;
  alurSurat: 'Sekda' | 'Kepala BKPSDM' | string;
  allowedRegisterDomains?: string;
  notifEmailPenerima?: string;
}

export interface BackupHistoryItem {
  id: string;
  createdAt: string;
  actorId: string;
  actorName: string;
  format: 'json' | 'xlsx' | 'restore';
  fileName: string;
  totalRows: number;
  notes: string;
}

export interface EmailConfigStatus {
  configured: boolean;
  provider: 'resend' | 'brevo' | 'none';
  fromConfigured: boolean;
  recipientsConfigured: boolean;
}

export interface AsnAccountImportResult {
  inserted: number;
  skipped: number;
  errors: string[];
  createdAccounts: Array<{
    id: string;
    nama: string;
    nip: string;
    opd: string;
    email: string;
    tempPassword: string;
  }>;
}

export interface AuditLogItem {
  id: string;
  timestamp: string;
  actorId: string;
  actorName: string;
  actorRole: UserRole;
  action: 'CREATE' | 'UPDATE' | 'DELETE' | 'IMPORT' | 'CLEAR_DEMO' | 'UPLOAD' | 'AUTH';
  collection: string;
  targetId: string;
  summary: string;
}

export interface DashboardAggregate {
  opdTotal: number;
  opdLengkap: number;
  pegawaiTotal: number;
  pegawaiPns: number;
  pegawaiPppk: number;
  kebutuhanTotal: number;
  kebutuhanTinggi: number;
  programDitetapkan: number;
  totalPesertaDitetapkan: number;
  totalAnggaranDitetapkan: number;
  idpTotal: number;
  idpDisetujui: number;
  idpJpRencana: number;
  idpJpRealisasi: number;
  f7Total: number;
  f7Sesuai: number;
  f8Rata: number | null;
  f9Rata: number | null;
  tahapanTerlambat: number;
  tahapanTotal: number;
  klarifikasiTerbuka: number;
  hasDemoData: boolean;
  jenisGapAvg: Array<{ jenis: JenisKompetensi; avg: number }>;
  anggaranPerTahun: Array<{ tahun: number; anggaran: number }>;
  topKebutuhan: Array<{
    kebutuhan: string;
    jenis: string;
    jOpd: number;
    n: number;
    avg: number;
    saran: PrioritasLevel;
    final: string;
  }>;
}

export interface AuthSession {
  token: string;
  user: AkunItem;
}

export interface AuthPublicConfig {
  selfRegistrationOpen: boolean;
  allowedDomains: string[];
  adminPasscodeEnabled: boolean;
}

export interface PagedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface IdpPagedResponse extends PagedResponse<IdpItem> {
  summary: {
    total: number;
    approved: number;
    jpRencana: number;
    jpReal: number;
  };
  recapLevel: Array<{ level: string; count: number; jr: number; jl: number }>;
  recapKelompok: Array<{ kelompok: string; count: number; jr: number; jl: number }>;
}

export interface F3Row {
  kebutuhan: string;
  jenis: JenisKompetensi;
  aspek: AspekPengembangan;
  jOpd: number;
  n: number;
  avg: number;
  kat: '' | PrioritasLevel;
  saran: PrioritasLevel;
  final: '' | PrioritasLevel;
  level: '' | LevelKompetensi;
  metode: string;
  porsi: number;
}

export interface F3Summary {
  rows: F3Row[];
  rataSemua: number;
  totalOpd: number;
}

export interface ScopedDataset {
  opd: OpdItem[];
  pegawai: PegawaiItem[];
  profil: ProfilItem[];
  kebprio: KebPrioItem[];
  program: ProgramItem[];
  idp: IdpItem[];
  f8: F8Item[];
  f9: F9Item[];
  tim: TimItem[];
  tugas: TugasItem[];
  forum: ForumItem[];
  dok: DokItem[];
  klar: KlarItem[];
  akun: AkunItem[];
  conf: ConfItem[];
  attachments: AttachmentMeta[];
  auditLogs: AuditLogItem[];
  aggregate: DashboardAggregate;
  me: AkunItem;
  pegawaiTotal?: number;
  profilTotal?: number;
  idpTotal?: number;
  pegawaiCountByOpd?: Record<string, number>;
  f3Summary?: F3Summary;
}

export interface JadwalRow extends TugasItem {
  mul: Date | null;
  sel: Date | null;
  terlambat: boolean;
}

export interface AppNotification {
  id: string;
  level: 'bad' | 'warn';
  title: string;
  detail: string;
  targetView: NavViewId;
}

export type NavViewId =
  | 'dasbor'
  | 'alur'
  | 'forum'
  | 'opd'
  | 'pegawai'
  | 'kesenjangan'
  | 'program'
  | 'idp'
  | 'evaluasi'
  | 'pengguna'
  | 'cadangan'
  | 'audit'
  | 'ganti-sandi'
  | 'tentang';
