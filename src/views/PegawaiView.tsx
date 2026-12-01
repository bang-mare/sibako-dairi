import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Download, FileSpreadsheet, Plus, Upload } from 'lucide-react';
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
  btnAltSm,
  btnDangerSm,
  btnPrimary,
  btnSecondary,
  inputCls,
  selectCls,
  type ActionMenuItem,
} from '../components/Ui.js';
import { dataProvider } from '../services/dataProvider.js';
import type { PegawaiItem, ScopedDataset } from '../types/simKompetensi.js';
import { fmtN, jpKurangPegawai, mergeConf, num } from '../utils/calculations.js';
import {
  downloadPegawaiTemplateXlsx,
  exportCsvFile,
  exportXlsxFile,
  parsePegawaiImportBuffer,
  type ImportPreviewResult,
} from '../utils/excelImportExport.js';

const PAGE_SIZE = 50;

export function PegawaiView({
  data,
  onCreate,
  onUpdate,
  onDelete,
  onBatchImport,
  onNotify,
}: {
  data: ScopedDataset;
  onCreate: (item: Partial<PegawaiItem>) => Promise<void>;
  onUpdate: (id: string, item: Partial<PegawaiItem>) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onBatchImport: (payload: {
    rows: Array<Partial<PegawaiItem>>;
    addNewOpds: boolean;
    newOpds: string[];
  }) => Promise<{ inserted: number; updated: number; skipped: number; opdAdded: number; errors: string[] }>;
  onNotify: (msg: string) => void;
}) {
  const role = data.me.role;
  const conf = mergeConf(data.conf[0]);
  const canEdit = role === 'admin' || role === 'opd';

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [filterOpd, setFilterOpd] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [page, setPage] = useState(1);

  const [rows, setRows] = useState<PegawaiItem[]>(data.pegawai);
  const [totalRows, setTotalRows] = useState<number>(data.pegawaiTotal ?? data.pegawai.length);
  const [loadingPage, setLoadingPage] = useState(false);
  const [exporting, setExporting] = useState(false);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<PegawaiItem | null>(null);
  const [deleting, setDeleting] = useState<PegawaiItem | null>(null);
  const [busy, setBusy] = useState(false);

  const [form, setForm] = useState({
    nama: '',
    nip: '',
    opd: '',
    status: 'PNS' as 'PNS' | 'PPPK',
    jabatan: '',
    pendidikan: '',
    jpLalu: '' as number | '',
  });

  // Impor Excel state
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<ImportPreviewResult | null>(null);
  const [addNewOpds, setAddNewOpds] = useState(true);
  const [importProgress, setImportProgress] = useState<number | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 250);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    if (!debouncedSearch && !filterOpd && !filterStatus && page === 1) {
      setRows(data.pegawai);
      setTotalRows(data.pegawaiTotal ?? data.pegawai.length);
      return;
    }
    let cancelled = false;
    setLoadingPage(true);
    dataProvider
      .listPegawai({
        page,
        pageSize: PAGE_SIZE,
        search: debouncedSearch,
        opd: filterOpd,
        status: filterStatus,
      })
      .then((res) => {
        if (!cancelled) {
          setRows(res.items);
          setTotalRows(res.total);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          onNotify(err instanceof Error ? err.message : 'Gagal memuat halaman pegawai.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingPage(false);
      });
    return () => {
      cancelled = true;
    };
  }, [debouncedSearch, filterOpd, filterStatus, page, data.pegawai, data.pegawaiTotal, onNotify]);

  const opdOptions = useMemo(() => {
    if (role === 'opd' && data.me.opd) return [data.me.opd];
    return data.opd.map((o) => o.nama).sort((a, b) => a.localeCompare(b));
  }, [data.opd, role, data.me.opd]);

  const safePage = Math.min(page, Math.max(1, Math.ceil(totalRows / PAGE_SIZE)));
  const paged = rows;

  const openAdd = () => {
    setEditing(null);
    setForm({
      nama: '',
      nip: '',
      opd: role === 'opd' ? data.me.opd : opdOptions[0] || '',
      status: 'PNS',
      jabatan: '',
      pendidikan: '',
      jpLalu: '',
    });
    setFormOpen(true);
  };

  const openEdit = (item: PegawaiItem) => {
    setEditing(item);
    setForm({
      nama: item.nama,
      nip: item.nip,
      opd: item.opd,
      status: item.status,
      jabatan: item.jabatan || '',
      pendidikan: item.pendidikan || '',
      jpLalu: item.jpLalu === '' || item.jpLalu === undefined ? '' : Number(item.jpLalu),
    });
    setFormOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.nama.trim() || !form.nip.trim() || !form.opd.trim()) {
      onNotify('Nama, NIP, dan OPD wajib diisi.');
      return;
    }
    setBusy(true);
    try {
      if (editing) {
        await onUpdate(editing.id, form);
        onNotify('Data pegawai diperbarui.');
      } else {
        await onCreate(form);
        onNotify('Pegawai baru ditambahkan.');
      }
      setFormOpen(false);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal menyimpan data pegawai.');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setBusy(true);
    try {
      await onDelete(deleting.id);
      setDeleting(null);
      onNotify('Data pegawai dihapus.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal menghapus pegawai.');
    } finally {
      setBusy(false);
    }
  };

  const handlePickImportFile = async (file: File) => {
    try {
      const buf = await file.arrayBuffer();
      const res = await parsePegawaiImportBuffer({
        buffer: buf,
        existingPegawai: data.pegawai,
        existingOpds: data.opd,
        role,
        ownOpd: data.me.opd,
      });
      setAddNewOpds(role === 'admin');
      setPreview(res);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Berkas tidak dapat dibaca.');
    }
  };

  const handleRunImport = async () => {
    if (!preview) return;
    let rowsToImport = preview.rows.map((r) => r.data);
    if (preview.newOpds.length > 0 && !(role === 'admin' && addNewOpds)) {
      const allowedSet = new Set(data.opd.map((o) => o.nama));
      rowsToImport = rowsToImport.filter((r) => allowedSet.has(r.opd));
    }

    if (rowsToImport.length === 0) {
      onNotify('Tidak ada baris valid untuk diimpor.');
      setPreview(null);
      return;
    }

    setImportProgress(5);
    const chunkSize = 250;
    let totalInserted = 0;
    let totalUpdated = 0;
    let totalSkipped = 0;
    let totalOpdAdded = 0;
    const serverErrors: string[] = [];

    try {
      for (let i = 0; i < rowsToImport.length; i += chunkSize) {
        const chunk = rowsToImport.slice(i, i + chunkSize);
        const res = await onBatchImport({
          rows: chunk,
          addNewOpds: i === 0 && role === 'admin' && addNewOpds,
          newOpds: i === 0 ? preview.newOpds : [],
        });
        totalInserted += res.inserted;
        totalUpdated += res.updated;
        totalSkipped += res.skipped;
        totalOpdAdded += res.opdAdded;
        serverErrors.push(...res.errors);
        setImportProgress(Math.min(100, Math.round(((i + chunk.length) / rowsToImport.length) * 100)));
      }
      setPreview(null);
      setImportProgress(null);
      onNotify(
        `Impor selesai: ${totalInserted} baru, ${totalUpdated} diperbarui${
          totalOpdAdded ? `, ${totalOpdAdded} OPD ditambahkan` : ''
        }${totalSkipped ? `, ${totalSkipped} dilewati` : ''}.`
      );
      if (serverErrors.length > 0) {
        onNotify(`${serverErrors.length} baris gagal disimpan di server: ${serverErrors[0]}`);
      }
    } catch (err) {
      setImportProgress(null);
      onNotify(err instanceof Error ? err.message : 'Proses impor gagal.');
    }
  };

  const exportHeaders = ['Nama', 'NIP', 'OPD', 'Status', 'Jabatan', 'Pendidikan', 'JP tahun ini', 'JP kurang'];

  const handleExportAll = async (format: 'csv' | 'xlsx') => {
    setExporting(true);
    try {
      let allItems: PegawaiItem[] = rows;
      if (totalRows > rows.length || page > 1) {
        const collected: PegawaiItem[] = [];
        const batchSize = 200;
        const maxPages = Math.max(1, Math.ceil(totalRows / batchSize));
        for (let pIdx = 1; pIdx <= maxPages; pIdx++) {
          const res = await dataProvider.listPegawai({
            page: pIdx,
            pageSize: batchSize,
            search: debouncedSearch,
            opd: filterOpd,
            status: filterStatus,
          });
          collected.push(...res.items);
          if (collected.length >= res.total || res.items.length === 0) break;
        }
        allItems = collected;
      }
      const mappedRows = allItems.map((p) => {
        const k = jpKurangPegawai(p, conf);
        return [
          p.nama,
          p.nip,
          p.opd,
          p.status,
          p.jabatan || '',
          p.pendidikan || '',
          num(p.jpLalu),
          k !== null ? k : '–',
        ];
      });
      if (format === 'csv') {
        exportCsvFile('pegawai-dairi.csv', exportHeaders, mappedRows);
      } else {
        exportXlsxFile('pegawai-dairi.xlsx', 'Pegawai', exportHeaders, mappedRows);
      }
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal mengekspor data pegawai.');
    } finally {
      setExporting(false);
    }
  };

  const blockedByNewOpd = Boolean(preview && preview.newOpds.length > 0 && role !== 'admin');

  const menuItems: ActionMenuItem[] = [
    ...(canEdit
      ? [
          {
            label: 'Impor Excel (.xlsx)',
            icon: <Upload className="w-4 h-4" />,
            onClick: () => fileInputRef.current?.click(),
          },
          {
            label: 'Unduh Template (.xlsx)',
            icon: <FileSpreadsheet className="w-4 h-4" />,
            onClick: () => downloadPegawaiTemplateXlsx(opdOptions),
          },
        ]
      : []),
    {
      label: 'Ekspor CSV',
      icon: <Download className="w-4 h-4" />,
      disabled: exporting,
      dividerBefore: canEdit,
      onClick: () => handleExportAll('csv'),
    },
    {
      label: 'Ekspor Excel (.xlsx)',
      icon: <Download className="w-4 h-4" />,
      disabled: exporting,
      onClick: () => handleExportAll('xlsx'),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Data Pegawai ASN"
        subtitle={`Total ${fmtN(totalRows)} pegawai sesuai filter · Target PNS ${conf.jpMinimumPns} JP/tahun${
          loadingPage ? ' · Memuat...' : ''
        }`}
        actions={
          <>
            {canEdit && (
              <button type="button" onClick={openAdd} className={btnPrimary}>
                <Plus className="w-4 h-4" />
                Tambah pegawai
              </button>
            )}
            <ActionMenu label="Impor & Ekspor" items={menuItems} />
          </>
        }
      />

      <input
        ref={fileInputRef}
        type="file"
        accept=".xlsx,.xls,.csv"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handlePickImportFile(file);
          e.target.value = '';
        }}
      />

      <CardPanel>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 mb-4">
          <div className="sm:col-span-2 lg:col-span-1">
            <label htmlFor="peg-search" className="sr-only">
              Cari pegawai
            </label>
            <input
              id="peg-search"
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Cari nama, NIP, atau jabatan..."
              className={inputCls}
            />
          </div>
          <div>
            <label htmlFor="peg-opd-filter" className="sr-only">
              Filter OPD
            </label>
            <select
              id="peg-opd-filter"
              value={filterOpd}
              onChange={(e) => {
                setFilterOpd(e.target.value);
                setPage(1);
              }}
              className={selectCls}
            >
              <option value="">Semua OPD</option>
              {opdOptions.map((opd) => (
                <option key={opd} value={opd}>
                  {opd}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="peg-status-filter" className="sr-only">
              Filter Status
            </label>
            <select
              id="peg-status-filter"
              value={filterStatus}
              onChange={(e) => {
                setFilterStatus(e.target.value);
                setPage(1);
              }}
              className={selectCls}
            >
              <option value="">Semua Status (PNS & PPPK)</option>
              <option value="PNS">PNS</option>
              <option value="PPPK">PPPK</option>
            </select>
          </div>
        </div>

        {paged.length > 0 ? (
          <>
            <div className="md:hidden divide-y divide-slate-200 -mx-4">
              {paged.map((p) => {
                const kurang = jpKurangPegawai(p, conf);
                const canRowEdit = role === 'admin' || (role === 'opd' && p.opd === data.me.opd);
                return (
                  <div key={p.id} className="px-4 py-3.5 space-y-2 tabular-nums">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-semibold text-sm text-slate-900">{p.nama}</div>
                        <div className="font-mono text-xs text-slate-500 mt-0.5">{p.nip}</div>
                      </div>
                      <StatusTag label={p.status} tone={p.status === 'PNS' ? 'info' : 'neutral'} />
                    </div>
                    <div className="text-xs text-slate-700">
                      <div className="font-medium text-slate-800">{p.opd}</div>
                      {(p.jabatan || p.pendidikan) && (
                        <div className="text-slate-500 mt-0.5">
                          {[p.jabatan, p.pendidikan].filter(Boolean).join(' · ')}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center justify-between gap-2 bg-slate-50 rounded-lg px-3 py-2 text-xs">
                      <div>
                        <span className="text-slate-500">JP tahun ini: </span>
                        <strong className="text-slate-900">{fmtN(num(p.jpLalu))} JP</strong>
                      </div>
                      <div>
                        <span className="text-slate-500">Kurang: </span>
                        {kurang !== null ? (
                          <strong className={kurang > 0 ? 'text-amber-700' : 'text-emerald-700'}>
                            {fmtN(kurang)} JP
                          </strong>
                        ) : (
                          <span className="text-slate-400">–</span>
                        )}
                      </div>
                    </div>
                    {canEdit && canRowEdit && (
                      <div className="flex items-center gap-2 pt-0.5">
                        <button type="button" onClick={() => openEdit(p)} className={`${btnAltSm} flex-1`}>
                          Ubah
                        </button>
                        <button type="button" onClick={() => setDeleting(p)} className={`${btnDangerSm} flex-1`}>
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
                      <th className="py-2.5 px-3">Nama</th>
                      <th className="py-2.5 px-3">NIP / NIPPPK</th>
                      <th className="py-2.5 px-3">OPD</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 px-3">Jabatan</th>
                      <th className="py-2.5 px-3">Pendidikan</th>
                      <th className="py-2.5 px-3 text-right">JP tahun ini</th>
                      <th className="py-2.5 px-3 text-right">JP kurang</th>
                      {canEdit && <th className="py-2.5 px-3 text-right">Aksi</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {paged.map((p) => {
                      const kurang = jpKurangPegawai(p, conf);
                      const canRowEdit = role === 'admin' || (role === 'opd' && p.opd === data.me.opd);
                      return (
                        <tr key={p.id} className="hover:bg-slate-50">
                          <td className="py-2.5 px-3 font-semibold text-slate-900">{p.nama}</td>
                          <td className="py-2.5 px-3 font-mono text-xs text-slate-700 whitespace-nowrap">{p.nip}</td>
                          <td className="py-2.5 px-3 text-slate-700">{p.opd}</td>
                          <td className="py-2.5 px-3 font-medium">{p.status}</td>
                          <td className="py-2.5 px-3 text-slate-700">{p.jabatan || '–'}</td>
                          <td className="py-2.5 px-3 text-slate-700">{p.pendidikan || '–'}</td>
                          <td className="py-2.5 px-3 text-right">{fmtN(num(p.jpLalu))}</td>
                          <td className="py-2.5 px-3 text-right font-semibold">
                            {kurang !== null ? (
                              <span className={kurang > 0 ? 'text-amber-700' : 'text-emerald-700'}>
                                {fmtN(kurang)}
                              </span>
                            ) : (
                              <span className="text-slate-400" title="Batas PPPK belum ditetapkan pada Pengaturan">
                                –
                              </span>
                            )}
                          </td>
                          {canEdit && (
                            <td className="py-2.5 px-3 text-right">
                              {canRowEdit && (
                                <div className="inline-flex items-center gap-1.5">
                                  <button type="button" onClick={() => openEdit(p)} className={btnAltSm}>
                                    Ubah
                                  </button>
                                  <button type="button" onClick={() => setDeleting(p)} className={btnDangerSm}>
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
              total={totalRows}
              page={safePage}
              pageSize={PAGE_SIZE}
              onPageChange={setPage}
            />
          </>
        ) : (
          <EmptyState title="Belum ada data pegawai sesuai pencarian" />
        )}
      </CardPanel>

      {/* Form Tambah / Ubah Pegawai */}
      <ModalDialog
        open={formOpen}
        title={editing ? 'Ubah Data Pegawai' : 'Tambah Pegawai'}
        onClose={() => setFormOpen(false)}
      >
        <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div className="sm:col-span-2">
            <label htmlFor="pg-nama" className="block text-xs font-semibold text-slate-700 mb-1">
              Nama Lengkap *
            </label>
            <input
              id="pg-nama"
              type="text"
              required
              value={form.nama}
              onChange={(e) => setForm({ ...form, nama: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label htmlFor="pg-nip" className="block text-xs font-semibold text-slate-700 mb-1">
              NIP / NIPPPK (18 digit teks) *
            </label>
            <input
              id="pg-nip"
              type="text"
              required
              value={form.nip}
              onChange={(e) => setForm({ ...form, nip: e.target.value })}
              className={`${inputCls} font-mono`}
            />
          </div>
          <div>
            <label htmlFor="pg-opd" className="block text-xs font-semibold text-slate-700 mb-1">
              OPD *
            </label>
            <select
              id="pg-opd"
              required
              disabled={role === 'opd'}
              value={form.opd}
              onChange={(e) => setForm({ ...form, opd: e.target.value })}
              className={selectCls}
            >
              <option value="">Pilih OPD</option>
              {opdOptions.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="pg-st" className="block text-xs font-semibold text-slate-700 mb-1">
              Status Kepegawaian
            </label>
            <select
              id="pg-st"
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value as 'PNS' | 'PPPK' })}
              className={selectCls}
            >
              <option value="PNS">PNS</option>
              <option value="PPPK">PPPK</option>
            </select>
          </div>
          <div>
            <label htmlFor="pg-jp" className="block text-xs font-semibold text-slate-700 mb-1">
              JP yang sudah diikuti tahun ini
            </label>
            <input
              id="pg-jp"
              type="number"
              min="0"
              step="any"
              value={form.jpLalu}
              onChange={(e) =>
                setForm({ ...form, jpLalu: e.target.value === '' ? '' : Number(e.target.value) })
              }
              className={inputCls}
            />
          </div>
          <div>
            <label htmlFor="pg-jab" className="block text-xs font-semibold text-slate-700 mb-1">
              Jabatan
            </label>
            <input
              id="pg-jab"
              type="text"
              value={form.jabatan}
              onChange={(e) => setForm({ ...form, jabatan: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label htmlFor="pg-pend" className="block text-xs font-semibold text-slate-700 mb-1">
              Pendidikan terakhir
            </label>
            <input
              id="pg-pend"
              type="text"
              value={form.pendidikan}
              onChange={(e) => setForm({ ...form, pendidikan: e.target.value })}
              className={inputCls}
            />
          </div>
          <div className="sm:col-span-2 flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2">
            <button type="button" onClick={() => setFormOpen(false)} className={btnSecondary}>
              Batal
            </button>
            <button type="submit" disabled={busy} className={btnPrimary}>
              {busy ? 'Menyimpan...' : 'Simpan'}
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Pratinjau Impor Excel */}
      <ModalDialog
        open={Boolean(preview)}
        title="Pratinjau Impor Pegawai"
        onClose={() => {
          if (importProgress === null) setPreview(null);
        }}
        maxWidth="max-w-2xl"
      >
        {preview && (
          <div className="space-y-4">
            {importProgress !== null ? (
              <div className="space-y-2 py-4">
                <div className="flex justify-between text-sm font-semibold text-slate-800">
                  <span>Mengimpor data pegawai ke server...</span>
                  <span className="tabular-nums">{importProgress}%</span>
                </div>
                <div className="h-3 bg-slate-100 rounded-md overflow-hidden">
                  <div
                    className="h-full bg-blue-900 transition-all"
                    style={{ width: `${importProgress}%` }}
                  />
                </div>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-center">
                  <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200">
                    <div className="text-lg font-bold text-emerald-800 tabular-nums">{fmtN(preview.nBaru)}</div>
                    <div className="text-xs text-emerald-700 font-medium">Pegawai baru</div>
                  </div>
                  <div className="p-3 rounded-lg bg-blue-50 border border-blue-200">
                    <div className="text-lg font-bold text-blue-900 tabular-nums">{fmtN(preview.nUpd)}</div>
                    <div className="text-xs text-blue-800 font-medium">Diperbarui (NIP sama)</div>
                  </div>
                  <div className="p-3 rounded-lg bg-rose-50 border border-rose-200">
                    <div className="text-lg font-bold text-rose-800 tabular-nums">{fmtN(preview.errs.length)}</div>
                    <div className="text-xs text-rose-700 font-medium">Baris ditolak</div>
                  </div>
                </div>

                {(data.pegawaiTotal ?? data.pegawai.length) > data.pegawai.length && (
                  <NoticeBox tone="info">
                    Pemeriksaan duplikasi NIP di basis data ({fmtN(data.pegawaiTotal)} pegawai) dijalankan otomatis oleh server: NIP yang sudah ada akan diperbarui tanpa duplikasi.
                  </NoticeBox>
                )}

                {preview.newOpds.length > 0 && role === 'admin' && (
                  <label className="flex items-start gap-2.5 p-3 min-h-[44px] rounded-lg bg-amber-50 border border-amber-200 text-sm text-amber-900 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={addNewOpds}
                      onChange={(e) => setAddNewOpds(e.target.checked)}
                      className="mt-1 w-4 h-4 accent-blue-900 shrink-0"
                    />
                    <span>
                      Tambahkan otomatis <strong>{preview.newOpds.length}</strong> OPD yang belum terdaftar:{' '}
                      {preview.newOpds.slice(0, 6).join('; ')}
                      {preview.newOpds.length > 6 ? '…' : ''}
                    </span>
                  </label>
                )}

                {blockedByNewOpd && (
                  <NoticeBox tone="bad">
                    Terdapat OPD yang tidak sesuai dengan OPD Anda ({preview.newOpds.join(', ')}). Peran Admin OPD hanya dapat mengimpor pegawai pada OPD-nya sendiri.
                  </NoticeBox>
                )}

                {preview.errs.length > 0 && (
                  <div>
                    <h4 className="text-xs font-bold text-rose-800 uppercase mb-1">
                      Baris ditolak ({preview.errs.length})
                    </h4>
                    <ul className="text-xs text-rose-900 bg-rose-50 border border-rose-200 rounded-lg p-3 max-h-36 overflow-y-auto space-y-1 list-disc pl-6">
                      {preview.errs.slice(0, 30).map((err, i) => (
                        <li key={i}>{err}</li>
                      ))}
                      {preview.errs.length > 30 && <li>… dan {preview.errs.length - 30} baris ditolak lainnya.</li>}
                    </ul>
                  </div>
                )}

                {preview.warns.length > 0 && (
                  <div>
                    <h4 className="text-xs font-bold text-amber-800 uppercase mb-1">
                      Peringatan ({preview.warns.length}) — tetap diimpor
                    </h4>
                    <ul className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg p-3 max-h-28 overflow-y-auto space-y-1 list-disc pl-6">
                      {preview.warns.slice(0, 20).map((w, i) => (
                        <li key={i}>{w}</li>
                      ))}
                      {preview.warns.length > 20 && <li>… dan {preview.warns.length - 20} peringatan lainnya.</li>}
                    </ul>
                  </div>
                )}

                <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2">
                  <button type="button" onClick={() => setPreview(null)} className={btnSecondary}>
                    Batal
                  </button>
                  <button
                    type="button"
                    disabled={preview.rows.length === 0 || blockedByNewOpd}
                    onClick={handleRunImport}
                    className={btnPrimary}
                  >
                    Impor {fmtN(preview.rows.length)} baris valid
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </ModalDialog>

      <ConfirmModal
        open={Boolean(deleting)}
        title="Hapus Data Pegawai?"
        message={`Hapus pegawai "${deleting?.nama}" (NIP ${deleting?.nip})?`}
        busy={busy}
        onCancel={() => setDeleting(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
