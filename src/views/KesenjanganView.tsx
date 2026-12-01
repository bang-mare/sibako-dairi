import React, { useEffect, useMemo, useState } from 'react';
import { Download, Plus } from 'lucide-react';
import {
  ActionMenu,
  CardPanel,
  ConfirmModal,
  EmptyState,
  ModalDialog,
  NoticeBox,
  PageHeader,
  PaginationBar,
  StatusTag,
  TableScroll,
  TabStrip,
  btnAltSm,
  btnDangerSm,
  btnPrimary,
  btnSecondary,
  inputCls,
  selectCls,
  textareaCls,
} from '../components/Ui.js';
import { dataProvider } from '../services/dataProvider.js';
import type {
  AspekPengembangan,
  F3Row,
  JenisKompetensi,
  KebPrioItem,
  KlarItem,
  LevelKompetensi,
  PegawaiItem,
  ProfilItem,
  ScopedDataset,
} from '../types/simKompetensi.js';
import {
  ASPEK_PENGEMBANGAN,
  computeF3,
  fmtN,
  JENIS_KOMPETENSI,
  kategoriSkor,
  LEVELS,
  mergeConf,
  skorGabungan,
  slugKeb,
} from '../utils/calculations.js';
import { exportCsvFile, exportXlsxFile } from '../utils/excelImportExport.js';

const PAGE_SIZE = 50;

export function KesenjanganView({
  data,
  onCreateProfil,
  onUpdateProfil,
  onDeleteProfil,
  onSaveKebPrio,
  onCreateKlar,
  onUpdateKlar,
  onDeleteKlar,
  onNotify,
}: {
  data: ScopedDataset;
  onCreateProfil: (item: Partial<ProfilItem>) => Promise<void>;
  onUpdateProfil: (id: string, item: Partial<ProfilItem>) => Promise<void>;
  onDeleteProfil: (id: string) => Promise<void>;
  onSaveKebPrio: (slug: string, item: Partial<KebPrioItem>) => Promise<void>;
  onCreateKlar: (item: Partial<KlarItem>) => Promise<void>;
  onUpdateKlar: (id: string, item: Partial<KlarItem>) => Promise<void>;
  onDeleteKlar: (id: string) => Promise<void>;
  onNotify: (msg: string) => void;
}) {
  const role = data.me.role;
  const conf = mergeConf(data.conf[0]);
  const [tab, setTab] = useState<'f3' | 'profil' | 'klar'>('f3');
  const [profilSearch, setProfilSearch] = useState('');
  const [debouncedProfilSearch, setDebouncedProfilSearch] = useState('');
  const [profilPage, setProfilPage] = useState(1);
  const [profilRows, setProfilRows] = useState<ProfilItem[]>(data.profil);
  const [profilTotal, setProfilTotal] = useState<number>(data.profilTotal ?? data.profil.length);

  // Profil form + searchable employee lookup
  const [profilOpen, setProfilOpen] = useState(false);
  const [editingProfil, setEditingProfil] = useState<ProfilItem | null>(null);
  const [deletingProfil, setDeletingProfil] = useState<ProfilItem | null>(null);
  const [pegSearch, setPegSearch] = useState('');
  const [pegChoices, setPegChoices] = useState<PegawaiItem[]>(data.pegawai);
  const [profilForm, setProfilForm] = useState({
    pegawaiId: '',
    kebutuhan: '',
    jenis: 'Teknis' as JenisKompetensi,
    aspek: 'Pengetahuan' as AspekPengembangan,
    skorK: '2',
    skorKinerja: '2',
    level: 'Operasional' as LevelKompetensi,
    catatan: '',
  });

  // Prioritas final modal
  const [prioTarget, setPrioTarget] = useState<F3Row | null>(null);
  const [prioFinal, setPrioFinal] = useState<'' | 'Tinggi' | 'Sedang' | 'Rendah'>('');
  const [prioLevel, setPrioLevel] = useState<'' | LevelKompetensi>('');

  // Klarifikasi modal
  const [klarOpen, setKlarOpen] = useState(false);
  const [editingKlar, setEditingKlar] = useState<KlarItem | null>(null);
  const [deletingKlar, setDeletingKlar] = useState<KlarItem | null>(null);
  const [klarForm, setKlarForm] = useState({
    opd: '',
    tanggal: new Date().toISOString().slice(0, 10),
    kebutuhan: '',
    temuan: '',
    tindak: '',
    status: 'Terbuka',
  });

  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedProfilSearch(profilSearch.trim()), 250);
    return () => clearTimeout(t);
  }, [profilSearch]);

  useEffect(() => {
    if (!debouncedProfilSearch && profilPage === 1) {
      setProfilRows(data.profil);
      setProfilTotal(data.profilTotal ?? data.profil.length);
      return;
    }
    let cancelled = false;
    dataProvider
      .listProfil({
        page: profilPage,
        pageSize: PAGE_SIZE,
        search: debouncedProfilSearch,
      })
      .then((res) => {
        if (!cancelled) {
          setProfilRows(res.items);
          setProfilTotal(res.total);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          onNotify(err instanceof Error ? err.message : 'Gagal memuat halaman profil.');
        }
      });
    return () => {
      cancelled = true;
    };
  }, [debouncedProfilSearch, profilPage, data.profil, data.profilTotal, onNotify]);

  useEffect(() => {
    if (!profilOpen) return;
    const q = pegSearch.trim();
    if (!q) {
      setPegChoices(data.pegawai);
      return;
    }
    let cancelled = false;
    const t = setTimeout(() => {
      dataProvider
        .lookupPegawai({ search: q, limit: 50 })
        .then((items) => {
          if (!cancelled) setPegChoices(items);
        })
        .catch(() => {
          // fallback keep existing choices
        });
    }, 200);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [profilOpen, pegSearch, data.pegawai]);

  const f3Result = useMemo(
    () => data.f3Summary || computeF3(data.profil, data.opd, data.kebprio, conf),
    [data.f3Summary, data.profil, data.opd, data.kebprio, conf]
  );

  const canEditProfil = role === 'admin' || role === 'opd';
  const canSetPrio = role === 'admin' || role === 'pimpinan';

  const safeProfilPage = Math.min(profilPage, Math.max(1, Math.ceil(profilTotal / PAGE_SIZE)));
  const pagedProfil = profilRows;

  const opdChoices = useMemo(() => {
    if (role === 'opd' && data.me.opd) return [data.me.opd];
    return data.opd.map((o) => o.nama).sort((a, b) => a.localeCompare(b));
  }, [data.opd, role, data.me.opd]);

  const openAddProfil = () => {
    setEditingProfil(null);
    setPegSearch('');
    setPegChoices(data.pegawai);
    setProfilForm({
      pegawaiId: data.pegawai[0]?.id || '',
      kebutuhan: '',
      jenis: 'Teknis',
      aspek: 'Pengetahuan',
      skorK: '2',
      skorKinerja: '2',
      level: 'Operasional',
      catatan: '',
    });
    setProfilOpen(true);
  };

  const openEditProfil = (item: ProfilItem) => {
    setEditingProfil(item);
    setPegSearch('');
    setPegChoices(data.pegawai);
    setProfilForm({
      pegawaiId: item.pegawaiId,
      kebutuhan: item.kebutuhan,
      jenis: item.jenis,
      aspek: item.aspek,
      skorK: String(item.skorK || '2'),
      skorKinerja: String(item.skorKinerja || '2'),
      level: item.level,
      catatan: item.catatan || '',
    });
    setProfilOpen(true);
  };

  const saveProfil = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profilForm.pegawaiId || !profilForm.kebutuhan.trim()) {
      onNotify('Pegawai dan kebutuhan kompetensi wajib diisi.');
      return;
    }
    setBusy(true);
    try {
      if (editingProfil) {
        await onUpdateProfil(editingProfil.id, profilForm);
        onNotify('Profil kebutuhan diperbarui.');
      } else {
        await onCreateProfil(profilForm);
        onNotify('Profil kebutuhan ditambahkan.');
      }
      setProfilOpen(false);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal menyimpan profil.');
    } finally {
      setBusy(false);
    }
  };

  const openPrioModal = (row: F3Row) => {
    setPrioTarget(row);
    setPrioFinal(row.final);
    setPrioLevel(row.level);
  };

  const savePrio = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prioTarget) return;
    setBusy(true);
    try {
      await onSaveKebPrio(slugKeb(prioTarget.kebutuhan), {
        kebutuhan: prioTarget.kebutuhan,
        final: prioFinal,
        level: prioLevel,
      });
      setPrioTarget(null);
      onNotify('Prioritas final disimpan.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal menyimpan prioritas.');
    } finally {
      setBusy(false);
    }
  };

  const openAddKlar = () => {
    setEditingKlar(null);
    setKlarForm({
      opd: role === 'opd' ? data.me.opd : opdChoices[0] || '',
      tanggal: new Date().toISOString().slice(0, 10),
      kebutuhan: '',
      temuan: '',
      tindak: '',
      status: 'Terbuka',
    });
    setKlarOpen(true);
  };

  const openEditKlar = (k: KlarItem) => {
    setEditingKlar(k);
    setKlarForm({
      opd: k.opd,
      tanggal: k.tanggal || '',
      kebutuhan: k.kebutuhan,
      temuan: k.temuan || '',
      tindak: k.tindak || '',
      status: k.status || 'Terbuka',
    });
    setKlarOpen(true);
  };

  const saveKlar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!klarForm.opd || !klarForm.kebutuhan.trim()) {
      onNotify('OPD dan kebutuhan klarifikasi wajib diisi.');
      return;
    }
    setBusy(true);
    try {
      if (editingKlar) {
        await onUpdateKlar(editingKlar.id, klarForm);
        onNotify('Catatan klarifikasi diperbarui.');
      } else {
        await onCreateKlar(klarForm);
        onNotify('Catatan klarifikasi ditambahkan.');
      }
      setKlarOpen(false);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal menyimpan klarifikasi.');
    } finally {
      setBusy(false);
    }
  };

  const f3Headers = [
    'Kebutuhan',
    'Jenis',
    'Aspek',
    'OPD pengusul',
    'Pegawai',
    'Skor rata-rata',
    'Kategori',
    'Metode',
    'Saran prioritas',
    'Prioritas final',
    'Level',
  ];
  const f3ExportRows = () =>
    f3Result.rows.map((r) => [
      r.kebutuhan,
      r.jenis,
      r.aspek,
      r.jOpd,
      r.n,
      r.avg.toFixed(1),
      r.kat,
      r.metode,
      r.saran,
      r.final,
      r.level,
    ]);

  return (
    <div>
      <PageHeader
        title="Analisis Kesenjangan"
        subtitle="Formulir F3 gabungan kebutuhan, profil kesenjangan per pegawai, dan log klarifikasi OPD (3.5)"
        actions={
          <>
            {canEditProfil && (
              <button type="button" onClick={openAddProfil} className={btnPrimary}>
                <Plus className="w-4 h-4" />
                Tambah profil kebutuhan
              </button>
            )}
            <ActionMenu
              label="Ekspor F3"
              items={[
                {
                  label: 'Ekspor CSV F3',
                  icon: <Download className="w-4 h-4" />,
                  onClick: () => exportCsvFile('kesenjangan-f3.csv', f3Headers, f3ExportRows()),
                },
                {
                  label: 'Ekspor Excel (.xlsx)',
                  icon: <Download className="w-4 h-4" />,
                  onClick: () => exportXlsxFile('kesenjangan-f3.xlsx', 'F3 Kesenjangan', f3Headers, f3ExportRows()),
                },
              ]}
            />
          </>
        }
      />

      <TabStrip
        active={tab}
        onChange={setTab}
        tabs={[
          { id: 'f3', label: `Gabungan per kebutuhan (F3) · ${fmtN(f3Result.rows.length)}` },
          { id: 'profil', label: `Profil per pegawai · ${fmtN(data.profilTotal ?? data.profil.length)}` },
          { id: 'klar', label: `Klarifikasi OPD (3.5) · ${fmtN(data.klar.length)}` },
        ]}
      />

      {tab === 'f3' && (
        <>
          <NoticeBox tone="info">
            Saran prioritas: <strong>Tinggi</strong> bila kategori ≥{conf.ambangTinggi.toFixed(1)}, atau diusulkan ≥
            {Math.round(conf.porsiTinggi * 100)}% dari {f3Result.totalOpd} OPD dan skor ≥ rata-rata semua kebutuhan (
            <strong>{f3Result.rataSemua.toFixed(2)}</strong>); <strong>Sedang</strong> bila kategori ≥
            {conf.ambangSedang.toFixed(1)} atau ≥{Math.round(conf.porsiSedang * 100)}% OPD. Ambang ini adalah usulan Tim BKPSDM dan dapat diubah di Pengaturan.
          </NoticeBox>

          <CardPanel>
            {f3Result.rows.length > 0 ? (
              <>
                <div className="md:hidden divide-y divide-slate-200 -mx-4">
                  {f3Result.rows.map((r) => (
                    <div key={r.kebutuhan} className="px-4 py-3.5 space-y-2.5 tabular-nums">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-semibold text-sm text-slate-900">{r.kebutuhan}</div>
                          <div className="text-xs text-slate-500 mt-0.5">
                            {r.jenis} · {r.aspek} · {r.metode}
                          </div>
                        </div>
                        <StatusTag label={r.final || r.saran} />
                      </div>
                      <div className="grid grid-cols-3 gap-2 text-xs bg-slate-50 rounded-lg px-3 py-2 text-center">
                        <div>
                          <div className="text-slate-500">OPD</div>
                          <div className="font-bold text-slate-900">{r.jOpd}</div>
                        </div>
                        <div>
                          <div className="text-slate-500">Pegawai</div>
                          <div className="font-bold text-slate-900">{r.n}</div>
                        </div>
                        <div>
                          <div className="text-slate-500">Skor</div>
                          <div className="font-bold text-slate-900">{r.avg.toFixed(1)}</div>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                        {r.kat && (
                          <span>
                            Kategori: <StatusTag label={r.kat} />
                          </span>
                        )}
                        <span>
                          Saran: <strong className="text-slate-800">{r.saran}</strong>
                        </span>
                        {r.level && <span>· Level: {r.level}</span>}
                      </div>
                      {canSetPrio && (
                        <div className="pt-0.5">
                          <button type="button" onClick={() => openPrioModal(r)} className={`${btnAltSm} w-full`}>
                            Tetapkan Prioritas Final
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                <div className="hidden md:block">
                  <TableScroll>
                    <table className="w-full min-w-[840px] text-sm text-left tabular-nums">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                          <th className="py-2.5 px-3">Kebutuhan</th>
                          <th className="py-2.5 px-3">Jenis</th>
                          <th className="py-2.5 px-3">Aspek</th>
                          <th className="py-2.5 px-3 text-right">OPD</th>
                          <th className="py-2.5 px-3 text-right">Pegawai</th>
                          <th className="py-2.5 px-3 text-right">Skor</th>
                          <th className="py-2.5 px-3">Kategori</th>
                          <th className="py-2.5 px-3">Metode</th>
                          <th className="py-2.5 px-3">Saran</th>
                          <th className="py-2.5 px-3">Prioritas final</th>
                          <th className="py-2.5 px-3">Level</th>
                          {canSetPrio && <th className="py-2.5 px-3 text-right">Aksi</th>}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {f3Result.rows.map((r) => (
                          <tr key={r.kebutuhan} className="hover:bg-slate-50">
                            <td className="py-2.5 px-3 font-semibold text-slate-900">{r.kebutuhan}</td>
                            <td className="py-2.5 px-3">{r.jenis}</td>
                            <td className="py-2.5 px-3">{r.aspek}</td>
                            <td className="py-2.5 px-3 text-right">{r.jOpd}</td>
                            <td className="py-2.5 px-3 text-right">{r.n}</td>
                            <td className="py-2.5 px-3 text-right font-semibold">{r.avg.toFixed(1)}</td>
                            <td className="py-2.5 px-3">{r.kat ? <StatusTag label={r.kat} /> : '–'}</td>
                            <td className="py-2.5 px-3 text-slate-600">{r.metode}</td>
                            <td className="py-2.5 px-3">
                              <StatusTag label={r.saran} />
                            </td>
                            <td className="py-2.5 px-3">
                              {r.final ? <StatusTag label={r.final} /> : <span className="text-slate-400">–</span>}
                            </td>
                            <td className="py-2.5 px-3 text-slate-700">{r.level || '–'}</td>
                            {canSetPrio && (
                              <td className="py-2.5 px-3 text-right">
                                <button type="button" onClick={() => openPrioModal(r)} className={btnAltSm}>
                                  Tetapkan
                                </button>
                              </td>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </TableScroll>
                </div>
              </>
            ) : (
              <EmptyState title="Belum ada profil kebutuhan kompetensi" />
            )}
          </CardPanel>
        </>
      )}

      {tab === 'profil' && (
        <CardPanel>
          <div className="mb-4 max-w-sm">
            <label htmlFor="profil-q" className="sr-only">
              Cari profil kebutuhan
            </label>
            <input
              id="profil-q"
              type="search"
              value={profilSearch}
              onChange={(e) => {
                setProfilSearch(e.target.value);
                setProfilPage(1);
              }}
              placeholder="Cari nama pegawai, OPD, atau kebutuhan..."
              className={inputCls}
            />
          </div>
          {pagedProfil.length > 0 ? (
            <>
              <div className="md:hidden divide-y divide-slate-200 -mx-4">
                {pagedProfil.map((p) => {
                  const s = skorGabungan(p);
                  const k = kategoriSkor(s, conf);
                  const canRow = role === 'admin' || (role === 'opd' && p.opd === data.me.opd);
                  return (
                    <div key={p.id} className="px-4 py-3.5 space-y-2 tabular-nums">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-semibold text-sm text-slate-900">{p.nama}</div>
                          <div className="text-xs text-slate-500">{p.opd}</div>
                        </div>
                        {k ? <StatusTag label={k} /> : <span className="text-xs text-slate-400">–</span>}
                      </div>
                      <div className="text-sm font-medium text-slate-800">{p.kebutuhan}</div>
                      <div className="text-xs text-slate-500">
                        {p.jenis} · {p.aspek} · Level {p.level}
                      </div>
                      <div className="grid grid-cols-3 gap-2 text-xs bg-slate-50 rounded-lg px-3 py-2 text-center">
                        <div>
                          <div className="text-slate-500">Skor K</div>
                          <div className="font-semibold text-slate-900">{p.skorK || '–'}</div>
                        </div>
                        <div>
                          <div className="text-slate-500">Kinerja</div>
                          <div className="font-semibold text-slate-900">{p.skorKinerja || '–'}</div>
                        </div>
                        <div>
                          <div className="text-slate-500">Gabungan</div>
                          <div className="font-bold text-slate-900">{s ? s.toFixed(1) : '–'}</div>
                        </div>
                      </div>
                      {canEditProfil && canRow && (
                        <div className="flex items-center gap-2 pt-0.5">
                          <button type="button" onClick={() => openEditProfil(p)} className={`${btnAltSm} flex-1`}>
                            Ubah
                          </button>
                          <button type="button" onClick={() => setDeletingProfil(p)} className={`${btnDangerSm} flex-1`}>
                            Hapus
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="hidden md:block">
                <TableScroll>
                  <table className="w-full min-w-[780px] text-sm text-left tabular-nums">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                        <th className="py-2.5 px-3">Pegawai</th>
                        <th className="py-2.5 px-3">OPD</th>
                        <th className="py-2.5 px-3">Kebutuhan</th>
                        <th className="py-2.5 px-3">Jenis / Aspek</th>
                        <th className="py-2.5 px-3 text-right">Skor K</th>
                        <th className="py-2.5 px-3 text-right">Kinerja</th>
                        <th className="py-2.5 px-3 text-right">Gabungan</th>
                        <th className="py-2.5 px-3">Kategori</th>
                        <th className="py-2.5 px-3">Level</th>
                        {canEditProfil && <th className="py-2.5 px-3 text-right">Aksi</th>}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {pagedProfil.map((p) => {
                        const s = skorGabungan(p);
                        const k = kategoriSkor(s, conf);
                        const canRow = role === 'admin' || (role === 'opd' && p.opd === data.me.opd);
                        return (
                          <tr key={p.id} className="hover:bg-slate-50">
                            <td className="py-2.5 px-3 font-semibold text-slate-900">{p.nama}</td>
                            <td className="py-2.5 px-3 text-slate-700">{p.opd}</td>
                            <td className="py-2.5 px-3 text-slate-900">{p.kebutuhan}</td>
                            <td className="py-2.5 px-3 text-xs text-slate-600">
                              {p.jenis} · {p.aspek}
                            </td>
                            <td className="py-2.5 px-3 text-right">{p.skorK || '–'}</td>
                            <td className="py-2.5 px-3 text-right">{p.skorKinerja || '–'}</td>
                            <td className="py-2.5 px-3 text-right font-semibold">{s ? s.toFixed(1) : '–'}</td>
                            <td className="py-2.5 px-3">{k ? <StatusTag label={k} /> : '–'}</td>
                            <td className="py-2.5 px-3">{p.level}</td>
                            {canEditProfil && (
                              <td className="py-2.5 px-3 text-right">
                                {canRow && (
                                  <div className="inline-flex items-center gap-1.5">
                                    <button type="button" onClick={() => openEditProfil(p)} className={btnAltSm}>
                                      Ubah
                                    </button>
                                    <button type="button" onClick={() => setDeletingProfil(p)} className={btnDangerSm}>
                                      Hapus
                                    </button>
                                  </div>
                                )}
                              </td>
                            )}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </TableScroll>
              </div>
              <PaginationBar
                total={profilTotal}
                page={safeProfilPage}
                pageSize={PAGE_SIZE}
                onPageChange={setProfilPage}
              />
            </>
          ) : (
            <EmptyState title="Belum ada profil kebutuhan" />
          )}
        </CardPanel>
      )}

      {tab === 'klar' && (
        <CardPanel
          title="Catatan Klarifikasi OPD (Tahap 3.5)"
          actions={
            canEditProfil ? (
              <button type="button" onClick={openAddKlar} className={btnPrimary}>
                <Plus className="w-4 h-4" />
                Tambah klarifikasi
              </button>
            ) : undefined
          }
        >
          {data.klar.length > 0 ? (
            <>
              <div className="md:hidden divide-y divide-slate-200 -mx-4">
                {data.klar.map((k) => {
                  const canRow = role === 'admin' || (role === 'opd' && k.opd === data.me.opd);
                  return (
                    <div key={k.id} className="px-4 py-3.5 space-y-2 tabular-nums">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-semibold text-sm text-slate-900">{k.opd}</div>
                          <div className="text-xs text-slate-500">{k.tanggal}</div>
                        </div>
                        <StatusTag label={k.status || 'Terbuka'} />
                      </div>
                      <div className="text-sm font-medium text-slate-800">{k.kebutuhan}</div>
                      {k.temuan && (
                        <div className="text-xs text-slate-600">
                          <strong className="text-slate-700">Temuan:</strong> {k.temuan}
                        </div>
                      )}
                      {k.tindak && (
                        <div className="text-xs text-slate-600">
                          <strong className="text-slate-700">Tindak lanjut:</strong> {k.tindak}
                        </div>
                      )}
                      {canEditProfil && canRow && (
                        <div className="flex items-center gap-2 pt-0.5">
                          <button type="button" onClick={() => openEditKlar(k)} className={`${btnAltSm} flex-1`}>
                            Ubah
                          </button>
                          <button type="button" onClick={() => setDeletingKlar(k)} className={`${btnDangerSm} flex-1`}>
                            Hapus
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="hidden md:block">
                <TableScroll>
                  <table className="w-full min-w-[700px] text-sm text-left tabular-nums">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                        <th className="py-2.5 px-3">OPD</th>
                        <th className="py-2.5 px-3">Tanggal</th>
                        <th className="py-2.5 px-3">Kebutuhan / Data</th>
                        <th className="py-2.5 px-3">Temuan</th>
                        <th className="py-2.5 px-3">Tindak Lanjut</th>
                        <th className="py-2.5 px-3">Status</th>
                        {canEditProfil && <th className="py-2.5 px-3 text-right">Aksi</th>}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {data.klar.map((k) => {
                        const canRow = role === 'admin' || (role === 'opd' && k.opd === data.me.opd);
                        return (
                          <tr key={k.id} className="hover:bg-slate-50">
                            <td className="py-2.5 px-3 font-semibold text-slate-900">{k.opd}</td>
                            <td className="py-2.5 px-3 whitespace-nowrap text-slate-700">{k.tanggal}</td>
                            <td className="py-2.5 px-3 text-slate-900">{k.kebutuhan}</td>
                            <td className="py-2.5 px-3 text-slate-700">{k.temuan || '–'}</td>
                            <td className="py-2.5 px-3 text-slate-700">{k.tindak || '–'}</td>
                            <td className="py-2.5 px-3">
                              <StatusTag label={k.status || 'Terbuka'} />
                            </td>
                            {canEditProfil && (
                              <td className="py-2.5 px-3 text-right">
                                {canRow && (
                                  <div className="inline-flex items-center gap-1.5">
                                    <button type="button" onClick={() => openEditKlar(k)} className={btnAltSm}>
                                      Ubah
                                    </button>
                                    <button type="button" onClick={() => setDeletingKlar(k)} className={btnDangerSm}>
                                      Hapus
                                    </button>
                                  </div>
                                )}
                              </td>
                            )}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </TableScroll>
              </div>
            </>
          ) : (
            <EmptyState title="Belum ada catatan klarifikasi OPD" />
          )}
        </CardPanel>
      )}

      {/* Modal Profil Kebutuhan */}
      <ModalDialog
        open={profilOpen}
        title={editingProfil ? 'Ubah Profil Kebutuhan' : 'Tambah Profil Kebutuhan'}
        onClose={() => setProfilOpen(false)}
      >
        <form onSubmit={saveProfil} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div className="sm:col-span-2 space-y-2">
            <label htmlFor="pf-peg" className="block text-xs font-semibold text-slate-700">
              Pegawai *
            </label>
            <input
              type="search"
              value={pegSearch}
              onChange={(e) => setPegSearch(e.target.value)}
              placeholder="Cari nama atau NIP pegawai..."
              className={inputCls}
              aria-label="Cari pegawai untuk profil"
            />
            <select
              id="pf-peg"
              required
              value={profilForm.pegawaiId}
              onChange={(e) => setProfilForm({ ...profilForm, pegawaiId: e.target.value })}
              className={selectCls}
            >
              <option value="">Pilih pegawai</option>
              {editingProfil && !pegChoices.some((p) => p.id === editingProfil.pegawaiId) && (
                <option value={editingProfil.pegawaiId}>
                  {editingProfil.nama} – {editingProfil.opd}
                </option>
              )}
              {pegChoices.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nama} ({p.nip}) – {p.opd}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="pf-keb" className="block text-xs font-semibold text-slate-700 mb-1">
              Kebutuhan kompetensi *
            </label>
            <input
              id="pf-keb"
              type="text"
              required
              value={profilForm.kebutuhan}
              onChange={(e) => setProfilForm({ ...profilForm, kebutuhan: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label htmlFor="pf-jenis" className="block text-xs font-semibold text-slate-700 mb-1">
              Jenis Kompetensi
            </label>
            <select
              id="pf-jenis"
              value={profilForm.jenis}
              onChange={(e) => setProfilForm({ ...profilForm, jenis: e.target.value as JenisKompetensi })}
              className={selectCls}
            >
              {JENIS_KOMPETENSI.map((j) => (
                <option key={j} value={j}>
                  {j}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="pf-aspek" className="block text-xs font-semibold text-slate-700 mb-1">
              Aspek Pengembangan
            </label>
            <select
              id="pf-aspek"
              value={profilForm.aspek}
              onChange={(e) => setProfilForm({ ...profilForm, aspek: e.target.value as AspekPengembangan })}
              className={selectCls}
            >
              {ASPEK_PENGEMBANGAN.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="pf-sk" className="block text-xs font-semibold text-slate-700 mb-1">
              Skor kesenjangan kompetensi (1–3)
            </label>
            <select
              id="pf-sk"
              value={profilForm.skorK}
              onChange={(e) => setProfilForm({ ...profilForm, skorK: e.target.value })}
              className={selectCls}
            >
              <option value="1">1</option>
              <option value="2">2</option>
              <option value="3">3</option>
            </select>
          </div>
          <div>
            <label htmlFor="pf-skn" className="block text-xs font-semibold text-slate-700 mb-1">
              Skor kesenjangan kinerja (1–3)
            </label>
            <select
              id="pf-skn"
              value={profilForm.skorKinerja}
              onChange={(e) => setProfilForm({ ...profilForm, skorKinerja: e.target.value })}
              className={selectCls}
            >
              <option value="1">1</option>
              <option value="2">2</option>
              <option value="3">3</option>
            </select>
          </div>
          <div>
            <label htmlFor="pf-lvl" className="block text-xs font-semibold text-slate-700 mb-1">
              Level penyelesaian
            </label>
            <select
              id="pf-lvl"
              value={profilForm.level}
              onChange={(e) => setProfilForm({ ...profilForm, level: e.target.value as LevelKompetensi })}
              className={selectCls}
            >
              {LEVELS.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="pf-cat" className="block text-xs font-semibold text-slate-700 mb-1">
              Catatan
            </label>
            <input
              id="pf-cat"
              type="text"
              value={profilForm.catatan}
              onChange={(e) => setProfilForm({ ...profilForm, catatan: e.target.value })}
              className={inputCls}
            />
          </div>
          <div className="sm:col-span-2 flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2">
            <button type="button" onClick={() => setProfilOpen(false)} className={btnSecondary}>
              Batal
            </button>
            <button type="submit" disabled={busy} className={btnPrimary}>
              {busy ? 'Menyimpan...' : 'Simpan'}
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Modal Prioritas Final */}
      <ModalDialog
        open={Boolean(prioTarget)}
        title="Tetapkan Prioritas Final F3"
        onClose={() => setPrioTarget(null)}
        maxWidth="max-w-md"
      >
        {prioTarget && (
          <form onSubmit={savePrio} className="space-y-4">
            <p className="text-sm font-semibold text-slate-900">{prioTarget.kebutuhan}</p>
            <div>
              <label htmlFor="prio-final" className="block text-xs font-semibold text-slate-700 mb-1">
                Prioritas final
              </label>
              <select
                id="prio-final"
                value={prioFinal}
                onChange={(e) => setPrioFinal(e.target.value as '' | 'Tinggi' | 'Sedang' | 'Rendah')}
                className={selectCls}
              >
                <option value="">Ikuti saran otomatis ({prioTarget.saran})</option>
                <option value="Tinggi">Tinggi</option>
                <option value="Sedang">Sedang</option>
                <option value="Rendah">Rendah</option>
              </select>
            </div>
            <div>
              <label htmlFor="prio-lvl" className="block text-xs font-semibold text-slate-700 mb-1">
                Level penyelesaian
              </label>
              <select
                id="prio-lvl"
                value={prioLevel}
                onChange={(e) => setPrioLevel(e.target.value as '' | LevelKompetensi)}
                className={selectCls}
              >
                <option value="">Belum ditetapkan (default Operasional)</option>
                {LEVELS.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2">
              <button type="button" onClick={() => setPrioTarget(null)} className={btnSecondary}>
                Batal
              </button>
              <button type="submit" disabled={busy} className={btnPrimary}>
                {busy ? 'Menyimpan...' : 'Simpan'}
              </button>
            </div>
          </form>
        )}
      </ModalDialog>

      {/* Modal Klarifikasi */}
      <ModalDialog
        open={klarOpen}
        title={editingKlar ? 'Ubah Klarifikasi OPD' : 'Tambah Klarifikasi OPD (3.5)'}
        onClose={() => setKlarOpen(false)}
      >
        <form onSubmit={saveKlar} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label htmlFor="kl-opd" className="block text-xs font-semibold text-slate-700 mb-1">
              OPD *
            </label>
            <select
              id="kl-opd"
              required
              disabled={role === 'opd'}
              value={klarForm.opd}
              onChange={(e) => setKlarForm({ ...klarForm, opd: e.target.value })}
              className={selectCls}
            >
              <option value="">Pilih OPD</option>
              {opdChoices.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="kl-tgl" className="block text-xs font-semibold text-slate-700 mb-1">
              Tanggal
            </label>
            <input
              id="kl-tgl"
              type="date"
              value={klarForm.tanggal}
              onChange={(e) => setKlarForm({ ...klarForm, tanggal: e.target.value })}
              className={inputCls}
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="kl-keb" className="block text-xs font-semibold text-slate-700 mb-1">
              Kebutuhan / data yang diklarifikasi *
            </label>
            <input
              id="kl-keb"
              type="text"
              required
              value={klarForm.kebutuhan}
              onChange={(e) => setKlarForm({ ...klarForm, kebutuhan: e.target.value })}
              className={inputCls}
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="kl-tem" className="block text-xs font-semibold text-slate-700 mb-1">
              Temuan / selisih
            </label>
            <textarea
              id="kl-tem"
              rows={2}
              value={klarForm.temuan}
              onChange={(e) => setKlarForm({ ...klarForm, temuan: e.target.value })}
              className={textareaCls}
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="kl-tin" className="block text-xs font-semibold text-slate-700 mb-1">
              Tindak lanjut OPD
            </label>
            <textarea
              id="kl-tin"
              rows={2}
              value={klarForm.tindak}
              onChange={(e) => setKlarForm({ ...klarForm, tindak: e.target.value })}
              className={textareaCls}
            />
          </div>
          <div>
            <label htmlFor="kl-st" className="block text-xs font-semibold text-slate-700 mb-1">
              Status
            </label>
            <select
              id="kl-st"
              value={klarForm.status}
              onChange={(e) => setKlarForm({ ...klarForm, status: e.target.value })}
              className={selectCls}
            >
              <option value="Terbuka">Terbuka</option>
              <option value="Selesai">Selesai</option>
            </select>
          </div>
          <div className="sm:col-span-2 flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2">
            <button type="button" onClick={() => setKlarOpen(false)} className={btnSecondary}>
              Batal
            </button>
            <button type="submit" disabled={busy} className={btnPrimary}>
              {busy ? 'Menyimpan...' : 'Simpan'}
            </button>
          </div>
        </form>
      </ModalDialog>

      <ConfirmModal
        open={Boolean(deletingProfil)}
        title="Hapus Profil Kebutuhan?"
        message={`Hapus profil "${deletingProfil?.kebutuhan}" milik ${deletingProfil?.nama}?`}
        busy={busy}
        onCancel={() => setDeletingProfil(null)}
        onConfirm={async () => {
          if (!deletingProfil) return;
          setBusy(true);
          try {
            await onDeleteProfil(deletingProfil.id);
            setDeletingProfil(null);
            onNotify('Profil kebutuhan dihapus.');
          } finally {
            setBusy(false);
          }
        }}
      />

      <ConfirmModal
        open={Boolean(deletingKlar)}
        title="Hapus Catatan Klarifikasi?"
        message={`Hapus klarifikasi "${deletingKlar?.kebutuhan}" (${deletingKlar?.opd})?`}
        busy={busy}
        onCancel={() => setDeletingKlar(null)}
        onConfirm={async () => {
          if (!deletingKlar) return;
          setBusy(true);
          try {
            await onDeleteKlar(deletingKlar.id);
            setDeletingKlar(null);
            onNotify('Catatan klarifikasi dihapus.');
          } finally {
            setBusy(false);
          }
        }}
      />
    </div>
  );
}
