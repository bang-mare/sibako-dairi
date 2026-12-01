import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Bell,
  BookOpen,
  Building2,
  CalendarClock,
  ChevronRight,
  ClipboardCheck,
  FileCheck2,
  GraduationCap,
  HardDriveDownload,
  History,
  KeyRound,
  Landmark,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import { dataProvider } from './services/dataProvider.js';
import type {
  AuthSession,
  CollectionName,
  NavViewId,
  ScopedDataset,
  UserRole,
} from './types/simKompetensi.js';
import { buildNotifications, mergeConf, ROLE_LABELS } from './utils/calculations.js';
import { LoginView } from './views/LoginView.js';
import { DasborView } from './views/DasborView.js';
import { AlurView } from './views/AlurView.js';
import { ForumView } from './views/ForumView.js';
import { OpdView } from './views/OpdView.js';
import { PegawaiView } from './views/PegawaiView.js';
import { KesenjanganView } from './views/KesenjanganView.js';
import { ProgramView } from './views/ProgramView.js';
import { IdpView } from './views/IdpView.js';
import { EvaluasiView } from './views/EvaluasiView.js';
import { PenggunaView } from './views/PenggunaView.js';
import { CadanganView } from './views/CadanganView.js';
import { AuditView } from './views/AuditView.js';
import { GantiSandiView } from './views/GantiSandiView.js';
import { TentangView } from './views/TentangView.js';

type NavGroup = 'ringkasan' | 'tahapan' | 'administrasi';

const NAV_GROUPS: Array<{ id: NavGroup; title: string }> = [
  { id: 'ringkasan', title: 'Ringkasan' },
  { id: 'tahapan', title: 'Tahapan HCDP & IDP' },
  { id: 'administrasi', title: 'Administrasi' },
];

const NAV_ITEMS: Array<{
  id: NavViewId;
  label: string;
  group: NavGroup;
  stage?: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'dasbor', label: 'Dasbor', group: 'ringkasan', icon: LayoutDashboard },
  { id: 'alur', label: 'Alur dan jadwal', group: 'tahapan', stage: '1–2', icon: CalendarClock },
  { id: 'opd', label: 'Data OPD', group: 'tahapan', stage: '3', icon: Building2 },
  { id: 'pegawai', label: 'Pegawai', group: 'tahapan', stage: '3', icon: Users },
  { id: 'kesenjangan', label: 'Kesenjangan', group: 'tahapan', stage: '3', icon: TrendingUp },
  { id: 'program', label: 'Program HCDP', group: 'tahapan', stage: '4', icon: Layers },
  { id: 'forum', label: 'Forum dan dokumen', group: 'tahapan', stage: '5', icon: FileCheck2 },
  { id: 'idp', label: 'IDP', group: 'tahapan', stage: '6', icon: GraduationCap },
  { id: 'evaluasi', label: 'Evaluasi', group: 'tahapan', stage: '7', icon: ClipboardCheck },
  { id: 'pengguna', label: 'Pengguna & Pengaturan', group: 'administrasi', icon: Settings },
  { id: 'cadangan', label: 'Cadangan Data', group: 'administrasi', icon: HardDriveDownload },
  { id: 'audit', label: 'Jejak Audit', group: 'administrasi', icon: History },
  { id: 'ganti-sandi', label: 'Ganti Kata Sandi', group: 'administrasi', icon: KeyRound },
  { id: 'tentang', label: 'Tentang & Panduan', group: 'administrasi', icon: BookOpen },
];

function isViewAllowed(view: NavViewId, role: UserRole): boolean {
  if (view === 'pengguna' || view === 'cadangan' || view === 'audit') return role === 'admin';
  if (view === 'ganti-sandi' || view === 'tentang') return true;
  if (role === 'belum') return view === 'dasbor';
  if (role === 'asn') return ['dasbor', 'alur', 'idp'].includes(view);
  return true;
}

function GroupedNavMenu({
  items,
  activeView,
  onSelect,
}: {
  items: typeof NAV_ITEMS;
  activeView: NavViewId;
  onSelect: (id: NavViewId) => void;
}) {
  return (
    <nav aria-label="Navigasi utama" className="space-y-4">
      {NAV_GROUPS.map((grp) => {
        const groupItems = items.filter((item) => item.group === grp.id);
        if (groupItems.length === 0) return null;
        return (
          <div key={grp.id}>
            <div className="px-2.5 pb-1.5 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
              {grp.title}
            </div>
            <div className="space-y-1">
              {groupItems.map((item) => {
                const Icon = item.icon;
                const active = activeView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelect(item.id)}
                    aria-current={active ? 'page' : undefined}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 lg:py-2 min-h-[44px] lg:min-h-[38px] rounded-lg text-sm font-medium text-left transition-colors ${
                      active
                        ? 'bg-blue-900 text-white font-semibold shadow-xs'
                        : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.stage && (
                      <span
                        title={`Langkah ${item.stage}`}
                        className={`font-mono text-[11px] px-1.5 py-0.5 rounded shrink-0 ${
                          active ? 'bg-blue-800 text-blue-100' : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {item.stage}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </nav>
  );
}

export default function App() {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [data, setData] = useState<ScopedDataset | null>(null);
  const [loading, setLoading] = useState(false);
  const [view, setView] = useState<NavViewId>('dasbor');
  const [toast, setToast] = useState<string>('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const selectView = useCallback((next: NavViewId) => {
    setView(next);
    setMobileMenuOpen(false);
    setNotifOpen(false);
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen && !notifOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false);
        setNotifOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileMenuOpen, notifOpen]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [mobileMenuOpen]);

  const notify = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(''), 3600);
    return () => clearTimeout(t);
  }, [toast]);

  const refreshData = useCallback(async () => {
    setLoading(true);
    try {
      const next = await dataProvider.loadScopedData();
      setData(next);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Gagal memuat data.');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  const mustChangePassword = Boolean(session?.user.mustChangePassword);

  useEffect(() => {
    if (session) {
      dataProvider.setToken(session.token);
      if (session.user.mustChangePassword) {
        setData(null);
        setView('ganti-sandi');
      } else {
        refreshData();
      }
    } else {
      dataProvider.setToken(null);
      setData(null);
    }
  }, [session, refreshData]);

  const role: UserRole = data?.me.role || session?.user.role || 'belum';
  const allowedNav = useMemo(() => {
    if (mustChangePassword) {
      return NAV_ITEMS.filter((n) => n.id === 'ganti-sandi');
    }
    return NAV_ITEMS.filter((n) => isViewAllowed(n.id, role));
  }, [role, mustChangePassword]);

  const currentNavItem = useMemo(
    () => allowedNav.find((n) => n.id === view) || allowedNav[0] || NAV_ITEMS[0],
    [allowedNav, view]
  );

  const currentGroupTitle = useMemo(
    () => NAV_GROUPS.find((g) => g.id === currentNavItem?.group)?.title || 'Menu',
    [currentNavItem]
  );

  useEffect(() => {
    if (mustChangePassword) {
      if (view !== 'ganti-sandi') setView('ganti-sandi');
      return;
    }
    if (!isViewAllowed(view, role)) {
      setView('dasbor');
    }
  }, [view, role, mustChangePassword]);

  const notifications = useMemo(() => {
    if (!data) return [];
    return buildNotifications({
      role: data.me.role,
      tugas: data.tugas,
      klar: data.klar,
      dok: data.dok,
      conf: mergeConf(data.conf[0]),
    });
  }, [data]);

  const mutateAndRefresh = async (fn: () => Promise<unknown>) => {
    await fn();
    await refreshData();
  };

  const createCol = (col: CollectionName) => (item: Record<string, unknown>) =>
    mutateAndRefresh(() => dataProvider.createItem(col, item));

  const updateCol = (col: CollectionName) => (id: string, item: Record<string, unknown>) =>
    mutateAndRefresh(() => dataProvider.updateItem(col, id, item));

  const deleteCol = (col: CollectionName) => (id: string) =>
    mutateAndRefresh(() => dataProvider.deleteItem(col, id));

  if (!session) {
    return (
      <LoginView
        onSuccess={(nextSession) => {
          setView('dasbor');
          setSession(nextSession);
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Header bar tunggal & responsif */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-3 sm:px-6 h-14 flex items-center justify-between gap-2 sm:gap-3 no-print">
        <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Buka menu navigasi"
            aria-expanded={mobileMenuOpen}
            className="lg:hidden inline-flex items-center justify-center w-11 h-11 -ml-2 rounded-lg text-slate-700 hover:bg-slate-100 shrink-0"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="w-7 h-7 rounded-lg bg-blue-900 text-white flex items-center justify-center shrink-0"
              aria-hidden="true"
            >
              <Landmark className="w-4 h-4" />
            </span>
            <span className="font-bold text-base text-blue-950 tracking-tight truncate">
              SIBAKO Dairi
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          <div className="relative">
            <button
              type="button"
              onClick={() => setNotifOpen((v) => !v)}
              aria-label={`Notifikasi (${notifications.length})`}
              aria-expanded={notifOpen}
              className="relative inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 min-h-[44px] sm:min-h-[38px] rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 text-xs font-semibold whitespace-nowrap"
            >
              <Bell className="w-4 h-4" />
              <span className="hidden sm:inline">Notifikasi</span>
              {notifications.length > 0 && (
                <span className="px-1.5 py-0.5 rounded bg-rose-700 text-white text-[11px] leading-none tabular-nums">
                  {notifications.length}
                </span>
              )}
            </button>

            {notifOpen && (
              <>
                <div
                  className="fixed inset-0 z-30"
                  aria-hidden="true"
                  onClick={() => setNotifOpen(false)}
                />
                <div className="fixed sm:absolute left-3 right-3 sm:left-auto sm:right-0 top-16 sm:top-auto sm:mt-2 sm:w-96 bg-white border border-slate-200 rounded-xl shadow-xl p-3.5 z-40">
                  <div className="flex items-center justify-between pb-2.5 mb-2.5 border-b border-slate-200">
                    <span className="text-xs font-bold text-slate-800 uppercase tracking-wide">
                      Notifikasi ({notifications.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => setNotifOpen(false)}
                      className="text-xs font-semibold text-slate-500 hover:text-slate-800 px-2 py-1 min-h-[32px] rounded-md hover:bg-slate-100"
                    >
                      Tutup
                    </button>
                  </div>
                  {notifications.length > 0 ? (
                    <div className="space-y-2 max-h-72 overflow-y-auto">
                      {notifications.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => selectView(n.targetView)}
                          className="w-full text-left p-3 rounded-lg border border-slate-200 hover:bg-slate-50 transition-colors"
                        >
                          <div
                            className={`text-xs font-bold ${
                              n.level === 'bad' ? 'text-rose-800' : 'text-amber-800'
                            }`}
                          >
                            {n.title}
                          </div>
                          <div className="text-xs text-slate-600 mt-1 leading-relaxed">{n.detail}</div>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500 py-4 text-center">
                      Tidak ada tahapan terlambat atau klarifikasi terbuka.
                    </p>
                  )}
                </div>
              </>
            )}
          </div>

          <div className="hidden md:block text-right text-xs leading-tight px-2 max-w-[220px]">
            <div className="font-semibold text-slate-900 truncate">
              {data?.me.displayName || session.user.displayName}
            </div>
            <div className="text-slate-500 truncate">
              {ROLE_LABELS[role]}
              {data?.me.opd ? ` · ${data.me.opd}` : data?.me.nip ? ` · ${data.me.nip}` : ''}
            </div>
          </div>

          <button
            type="button"
            aria-label="Keluar"
            onClick={async () => {
              await dataProvider.logout();
              setSession(null);
              setData(null);
              setMobileMenuOpen(false);
              notify('Anda telah keluar dan sesi dihentikan.');
            }}
            className="inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 min-h-[44px] sm:min-h-[38px] rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 text-xs font-semibold whitespace-nowrap"
          >
            <LogOut className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
            <span className="hidden sm:inline">Keluar</span>
          </button>
        </div>
      </header>

      {/* Penunjuk modul aktif pada layar ponsel & tablet (non-sticky agar tidak memakan tinggi layar) */}
      <div className="lg:hidden bg-white border-b border-slate-200 px-3.5 sm:px-6 py-2 flex items-center justify-between gap-2 no-print">
        <div className="flex items-center gap-1.5 text-xs text-slate-600 min-w-0">
          <span className="text-slate-400 truncate">{currentGroupTitle}</span>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span className="font-semibold text-slate-900 truncate">{currentNavItem?.label}</span>
        </div>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[38px] rounded-lg border border-slate-200 bg-slate-50 text-xs font-semibold text-blue-900 hover:bg-slate-100 whitespace-nowrap shrink-0"
        >
          <Menu className="w-3.5 h-3.5" />
          Pilih Modul
        </button>
      </div>

      {/* Laci menu ponsel & tablet (< lg) */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print" role="dialog" aria-modal="true" aria-label="Menu Modul">
          <div
            className="fixed inset-0 bg-slate-950/50"
            aria-hidden="true"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-[86vw] max-w-[310px] bg-white h-full shadow-2xl flex flex-col">
            <div className="px-4 h-14 border-b border-slate-200 flex items-center justify-between gap-2 shrink-0">
              <div className="min-w-0">
                <div className="text-sm font-bold text-blue-950 truncate">SIBAKO Dairi</div>
                <div className="text-[11px] text-slate-500 truncate">BKPSDM Kabupaten Dairi</div>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Tutup menu navigasi"
                className="inline-flex items-center justify-center w-10 h-10 -mr-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-3">
              <GroupedNavMenu items={allowedNav} activeView={view} onSelect={selectView} />
            </div>
            <div className="p-3.5 pb-safe border-t border-slate-200 bg-slate-50 text-xs text-slate-600 space-y-1 shrink-0">
              <div className="font-semibold text-slate-900 truncate">
                {data?.me.displayName || session.user.displayName}
              </div>
              <div>Peran: {ROLE_LABELS[role]}</div>
              {data?.me.opd && <div className="truncate">OPD: {data.me.opd}</div>}
              {data?.me.nip && <div className="font-mono">NIP: {data.me.nip}</div>}
            </div>
          </aside>
        </div>
      )}

      <div className="flex-1 w-full max-w-[1440px] mx-auto px-3.5 sm:px-6 py-4 sm:py-6 grid grid-cols-1 lg:grid-cols-[260px_minmax(0,1fr)] gap-6 items-start">
        <aside className="hidden lg:flex lg:flex-col sticky top-20 max-h-[calc(100vh-6rem)] bg-white border border-slate-200 rounded-xl shadow-xs p-3 no-print">
          <div className="px-2.5 pb-2.5 mb-2 border-b border-slate-200 shrink-0">
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Menu Modul</div>
          </div>
          <div className="flex-1 overflow-y-auto pr-0.5">
            <GroupedNavMenu items={allowedNav} activeView={view} onSelect={selectView} />
          </div>
          <div className="mt-3 pt-3 border-t border-slate-200 px-2.5 text-xs text-slate-600 space-y-1 shrink-0">
            <div className="font-semibold text-slate-900 truncate">
              {data?.me.displayName || session.user.displayName}
            </div>
            <div>Peran: {ROLE_LABELS[role]}</div>
            {data?.me.opd && <div className="truncate">OPD: {data.me.opd}</div>}
            {data?.me.nip && <div className="font-mono">NIP: {data.me.nip}</div>}
          </div>
        </aside>

        <main className="min-w-0">
          {mustChangePassword ? (
            <GantiSandiView
              user={session.user}
              forced
              onChanged={(updatedUser) => {
                setSession((prev) => (prev ? { ...prev, user: updatedUser } : prev));
                setView('dasbor');
              }}
              onNotify={notify}
            />
          ) : view === 'ganti-sandi' ? (
            <GantiSandiView
              user={data?.me || session.user}
              onChanged={(updatedUser) => {
                setSession((prev) => (prev ? { ...prev, user: updatedUser } : prev));
                refreshData();
              }}
              onNotify={notify}
            />
          ) : view === 'tentang' ? (
            <TentangView role={role} />
          ) : !data ? (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
              {loading ? 'Memuat data dari server...' : 'Menyiapkan data...'}
            </div>
          ) : (
            <>
              {view === 'dasbor' && (
                <DasborView
                  data={data}
                  notifications={notifications}
                  onNavigate={selectView}
                  onClearDemo={async () => {
                    const res = await dataProvider.clearDemoData();
                    await refreshData();
                    notify(`${res.removed} baris data contoh telah dihapus.`);
                  }}
                />
              )}

              {view === 'alur' && (
                <AlurView
                  data={data}
                  onSaveConf={(partial) =>
                    mutateAndRefresh(() => dataProvider.updateItem('conf', 'main', partial))
                  }
                  onCreateTugas={createCol('tugas')}
                  onUpdateTugas={updateCol('tugas')}
                  onDeleteTugas={deleteCol('tugas')}
                  onCreateTim={createCol('tim')}
                  onUpdateTim={updateCol('tim')}
                  onDeleteTim={deleteCol('tim')}
                  onSeedStandardTugas={async () => {
                    const res = await dataProvider.seedStandard('tugas');
                    await refreshData();
                    notify(`${res.created} tahapan jadwal standar dibuat.`);
                  }}
                  onNotify={notify}
                />
              )}

              {view === 'forum' && (
                <ForumView
                  data={data}
                  onCreateForum={createCol('forum')}
                  onUpdateForum={updateCol('forum')}
                  onDeleteForum={deleteCol('forum')}
                  onCreateDok={createCol('dok')}
                  onUpdateDok={updateCol('dok')}
                  onDeleteDok={deleteCol('dok')}
                  onSeedStandardDok={async () => {
                    const res = await dataProvider.seedStandard('dok');
                    await refreshData();
                    notify(`${res.created} dokumen standar dibuat.`);
                  }}
                  onUploadAttachment={async (targetType, targetId, file) => {
                    try {
                      await dataProvider.uploadAttachment({ targetType, targetId, file });
                      await refreshData();
                      notify('Berkas lampiran berhasil diunggah.');
                    } catch (err) {
                      notify(err instanceof Error ? err.message : 'Gagal mengunggah berkas.');
                    }
                  }}
                  onAddEvidenceLink={async (targetType, targetId, payload) => {
                    try {
                      await dataProvider.addEvidenceLink({ targetType, targetId, ...payload });
                      await refreshData();
                      notify('Tautan bukti berhasil disimpan.');
                    } catch (err) {
                      notify(err instanceof Error ? err.message : 'Gagal menyimpan tautan bukti.');
                    }
                  }}
                  onDownloadAttachment={async (att) => {
                    try {
                      await dataProvider.downloadAttachment(att);
                    } catch (err) {
                      notify(err instanceof Error ? err.message : 'Gagal mengunduh berkas.');
                    }
                  }}
                  onDeleteAttachment={async (attId) => {
                    await dataProvider.deleteAttachment(attId);
                    await refreshData();
                    notify('Lampiran dihapus.');
                  }}
                  onNotify={notify}
                />
              )}

              {view === 'opd' && (
                <OpdView
                  data={data}
                  onCreate={createCol('opd')}
                  onUpdate={updateCol('opd')}
                  onDelete={deleteCol('opd')}
                  onNotify={notify}
                />
              )}

              {view === 'pegawai' && (
                <PegawaiView
                  data={data}
                  onCreate={createCol('pegawai')}
                  onUpdate={updateCol('pegawai')}
                  onDelete={deleteCol('pegawai')}
                  onBatchImport={async (payload) => {
                    const res = await dataProvider.importPegawaiBatch(payload);
                    await refreshData();
                    return res;
                  }}
                  onNotify={notify}
                />
              )}

              {view === 'kesenjangan' && (
                <KesenjanganView
                  data={data}
                  onCreateProfil={createCol('profil')}
                  onUpdateProfil={updateCol('profil')}
                  onDeleteProfil={deleteCol('profil')}
                  onSaveKebPrio={(slug, item) =>
                    mutateAndRefresh(() => dataProvider.updateItem('kebprio', slug, item))
                  }
                  onCreateKlar={createCol('klar')}
                  onUpdateKlar={updateCol('klar')}
                  onDeleteKlar={deleteCol('klar')}
                  onNotify={notify}
                />
              )}

              {view === 'program' && (
                <ProgramView
                  data={data}
                  onCreate={createCol('program')}
                  onUpdate={updateCol('program')}
                  onDelete={deleteCol('program')}
                  onGenerateFromF3={async () => {
                    const res = await dataProvider.generateProgramsFromF3();
                    await refreshData();
                    return res;
                  }}
                  onNotify={notify}
                />
              )}

              {view === 'idp' && (
                <IdpView
                  data={data}
                  onCreate={createCol('idp')}
                  onUpdate={updateCol('idp')}
                  onDelete={deleteCol('idp')}
                  onUploadAttachment={async (targetType, targetId, file) => {
                    try {
                      await dataProvider.uploadAttachment({ targetType, targetId, file });
                      await refreshData();
                      notify('Bukti IDP berhasil diunggah.');
                    } catch (err) {
                      notify(err instanceof Error ? err.message : 'Gagal mengunggah bukti.');
                    }
                  }}
                  onAddEvidenceLink={async (targetType, targetId, payload) => {
                    try {
                      await dataProvider.addEvidenceLink({ targetType, targetId, ...payload });
                      await refreshData();
                      notify('Tautan bukti IDP berhasil disimpan.');
                    } catch (err) {
                      notify(err instanceof Error ? err.message : 'Gagal menyimpan tautan bukti.');
                    }
                  }}
                  onDownloadAttachment={async (att) => {
                    try {
                      await dataProvider.downloadAttachment(att);
                    } catch (err) {
                      notify(err instanceof Error ? err.message : 'Gagal mengunduh bukti.');
                    }
                  }}
                  onDeleteAttachment={async (attId) => {
                    await dataProvider.deleteAttachment(attId);
                    await refreshData();
                    notify('Lampiran bukti dihapus.');
                  }}
                  onNotify={notify}
                />
              )}

              {view === 'evaluasi' && (
                <EvaluasiView
                  data={data}
                  onUpdateProgram={updateCol('program')}
                  onCreateF8={createCol('f8')}
                  onUpdateF8={updateCol('f8')}
                  onDeleteF8={deleteCol('f8')}
                  onCreateF9={createCol('f9')}
                  onUpdateF9={updateCol('f9')}
                  onDeleteF9={deleteCol('f9')}
                  onNotify={notify}
                />
              )}

              {view === 'pengguna' && role === 'admin' && (
                <PenggunaView
                  data={data}
                  onCreateAkun={async (payload) => {
                    const created = await dataProvider.createAccount(payload);
                    await refreshData();
                    return created;
                  }}
                  onImportAsnAkun={async (rows) => {
                    const res = await dataProvider.importAsnAccounts(rows);
                    await refreshData();
                    return res;
                  }}
                  onResetAkunPassword={async (id) => {
                    const res = await dataProvider.resetAccountPassword(id);
                    await refreshData();
                    return res;
                  }}
                  onUpdateAkun={updateCol('akun')}
                  onDeleteAkun={deleteCol('akun')}
                  onSaveConf={(conf) =>
                    mutateAndRefresh(() => dataProvider.updateItem('conf', 'main', conf))
                  }
                  onResetDemo={async () => {
                    await dataProvider.resetDemoData();
                    await refreshData();
                  }}
                  onNotify={notify}
                />
              )}

              {view === 'cadangan' && role === 'admin' && (
                <CadanganView onRefreshData={refreshData} onNotify={notify} />
              )}

              {view === 'audit' && role === 'admin' && <AuditView data={data} />}
            </>
          )}
        </main>
      </div>

      <footer className="border-t border-slate-200 bg-white px-4 py-3 text-center text-xs text-slate-500 no-print">
        SIBAKO Dairi · BKPSDM Kabupaten Dairi · Pengembangan Kompetensi ASN
      </footer>

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 sm:bottom-6 left-1/2 -translate-x-1/2 z-50 bg-slate-900 text-white px-4 py-2.5 rounded-xl shadow-lg text-sm font-medium max-w-[calc(100vw-2rem)] text-center"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
