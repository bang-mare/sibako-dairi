import React, { useEffect, useState } from 'react';
import { Download, ExternalLink, Link2, Plus } from 'lucide-react';
import {
  ActionMenu,
  AttachmentList,
  CardPanel,
  ConfirmModal,
  EmptyState,
  KpiCard,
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
  safeHttpUrl,
  selectCls,
  textareaCls,
} from '../components/Ui.js';
import { dataProvider } from '../services/dataProvider.js';
import type {
  AspekPengembangan,
  AttachmentMeta,
  IdpItem,
  IdpPagedResponse,
  LevelKompetensi,
  PegawaiItem,
  ScopedDataset,
} from '../types/simKompetensi.js';
import {
  ASPEK_PENGEMBANGAN,
  fmtN,
  fmtPct,
  LEVELS,
  metodeSaran,
  num,
} from '../utils/calculations.js';
import { exportCsvFile, exportXlsxFile } from '../utils/excelImportExport.js';

const PAGE_SIZE = 50;

function computeFallbackIdpMeta(items: IdpItem[], totalOverride?: number): Omit<IdpPagedResponse, 'items' | 'page' | 'pageSize'> {
  const approved = items.filter((i) => i.keputusan === 'Disetujui');
  const jpRencana = approved.reduce((a, i) => a + num(i.jp), 0);
  const jpReal = approved.reduce((a, i) => a + num(i.realJp), 0);
  const recapLevel = LEVELS.map((lvl) => {
    const list = approved.filter((i) => i.level === lvl);
    return {
      level: lvl,
      count: list.length,
      jr: list.reduce((a, i) => a + num(i.jp), 0),
      jl: list.reduce((a, i) => a + num(i.realJp), 0),
    };
  });
  const map = new Map<string, { count: number; jr: number; jl: number }>();
  for (const i of approved) {
    const k = i.kelompok?.trim() || '(belum diisi)';
    const cur = map.get(k) || { count: 0, jr: 0, jl: 0 };
    cur.count += 1;
    cur.jr += num(i.jp);
    cur.jl += num(i.realJp);
    map.set(k, cur);
  }
  return {
    total: totalOverride ?? items.length,
    summary: {
      total: totalOverride ?? items.length,
      approved: approved.length,
      jpRencana,
      jpReal,
    },
    recapLevel,
    recapKelompok: Array.from(map.entries()).map(([kelompok, v]) => ({ kelompok, ...v })),
  };
}

export function IdpView({
  data,
  onCreate,
  onUpdate,
  onDelete,
  onUploadAttachment,
  onAddEvidenceLink,
  onDownloadAttachment,
  onDeleteAttachment,
  onNotify,
}: {
  data: ScopedDataset;
  onCreate: (item: Partial<IdpItem>) => Promise<void>;
  onUpdate: (id: string, item: Partial<IdpItem>) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onUploadAttachment: (targetType: 'idp' | 'dok', targetId: string, file: File) => Promise<void>;
  onAddEvidenceLink: (
    targetType: 'idp' | 'dok',
    targetId: string,
    payload: { tautanBukti: string; fileName?: string; keterangan?: string }
  ) => Promise<void>;
  onDownloadAttachment: (att: AttachmentMeta) => Promise<void>;
  onDeleteAttachment: (id: string) => Promise<void>;
  onNotify: (msg: string) => void;
}) {
  const role = data.me.role;
  const isAdmin = role === 'admin';
  const isAsn = role === 'asn';
  const canCreate = isAdmin || (isAsn && Boolean(data.me.nip));

  const [levelFilter, setLevelFilter] = useState('');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);

  const initialMeta = computeFallbackIdpMeta(data.idp, data.idpTotal ?? data.idp.length);
  const [rows, setRows] = useState<IdpItem[]>(data.idp);
  const [totalRows, setTotalRows] = useState<number>(initialMeta.total);
  const [summary, setSummary] = useState(initialMeta.summary);
  const [recapLevel, setRecapLevel] = useState(initialMeta.recapLevel);
  const [recapKelompok, setRecapKelompok] = useState(initialMeta.recapKelompok);
  const [exporting, setExporting] = useState(false);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<IdpItem | null>(null);
  const [deleting, setDeleting] = useState<IdpItem | null>(null);
  const [busy, setBusy] = useState(false);
  const [uploadingId, setUploadingId] = useState<string | null>(null);

  const [pegSearch, setPegSearch] = useState('');
  const [pegChoices, setPegChoices] = useState<PegawaiItem[]>(data.pegawai);

  const [form, setForm] = useState({
    pegawaiId: '',
    kompetensi: '',
    bentuk: 'Pengetahuan' as AspekPengembangan,
    jp: 20,
    triwulan: 'I',
    level: 'Teknis' as LevelKompetensi,
    formal: '',
    sosial: '',
    pengalaman: '',
    kelompok: 'Pengembangan Kompetensi',
    skp: '',
    keputusan: 'Belum',
    catatanV: '',
    realJp: '' as number | '',
    statusReal: '',
    dampak: '',
    tautanBukti: '',
    keteranganBukti: '',
  });

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 250);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    let cancelled = false;
    dataProvider
      .listIdp({
        page,
        pageSize: PAGE_SIZE,
        search: debouncedSearch,
        level: levelFilter,
      })
      .then((res) => {
        if (!cancelled) {
          setRows(res.items);
          setTotalRows(res.total);
          setSummary(res.summary);
          setRecapLevel(res.recapLevel);
          setRecapKelompok(res.recapKelompok);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          if (!debouncedSearch && !levelFilter && page === 1) {
            const fb = computeFallbackIdpMeta(data.idp, data.idpTotal ?? data.idp.length);
            setRows(data.idp);
            setTotalRows(fb.total);
            setSummary(fb.summary);
            setRecapLevel(fb.recapLevel);
            setRecapKelompok(fb.recapKelompok);
          } else {
            onNotify(err instanceof Error ? err.message : 'Gagal memuat daftar IDP.');
          }
        }
      });
    return () => {
      cancelled = true;
    };
  }, [debouncedSearch, levelFilter, page, data.idp, data.idpTotal, onNotify]);

  useEffect(() => {
    if (!formOpen || isAsn || editing) return;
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
          // keep current options
        });
    }, 200);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [formOpen, isAsn, editing, pegSearch, data.pegawai]);

  const safePage = Math.min(page, Math.max(1, Math.ceil(totalRows / PAGE_SIZE)));
  const paged = rows;

  const openAdd = () => {
    setEditing(null);
    setPegSearch('');
    setPegChoices(data.pegawai);
    setForm({
      pegawaiId: data.pegawai[0]?.id || '',
      kompetensi: '',
      bentuk: 'Pengetahuan',
      jp: 20,
      triwulan: 'I',
      level: 'Teknis',
      formal: '',
      sosial: '',
      pengalaman: '',
      kelompok: 'Pengembangan Kompetensi',
      skp: '',
      keputusan: 'Belum',
      catatanV: '',
      realJp: '',
      statusReal: '',
      dampak: '',
      tautanBukti: '',
      keteranganBukti: '',
    });
    setFormOpen(true);
  };

  const openEdit = (i: IdpItem) => {
    setEditing(i);
    setPegSearch('');
    setPegChoices(data.pegawai);
    setForm({
      pegawaiId: i.pegawaiId,
      kompetensi: i.kompetensi,
      bentuk: i.bentuk || 'Pengetahuan',
      jp: num(i.jp),
      triwulan: i.triwulan || 'I',
      level: i.level || 'Teknis',
      formal: i.formal || '',
      sosial: i.sosial || '',
      pengalaman: i.pengalaman || '',
      kelompok: i.kelompok || '',
      skp: i.skp || '',
      keputusan: i.keputusan || 'Belum',
      catatanV: i.catatanV || '',
      realJp: i.realJp === '' || i.realJp === undefined ? '' : num(i.realJp),
      statusReal: i.statusReal || '',
      dampak: i.dampak || '',
      tautanBukti: i.tautanBukti || '',
      keteranganBukti: i.keteranganBukti || '',
    });
    setFormOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.pegawaiId || !form.kompetensi.trim()) {
      onNotify('Pegawai dan kompetensi wajib diisi.');
      return;
    }
    const cleanLink = form.tautanBukti.trim();
    if (cleanLink && !safeHttpUrl(cleanLink)) {
      onNotify('Tautan bukti harus berupa URL http:// atau https:// yang valid.');
      return;
    }
    setBusy(true);
    try {
      const payload: Partial<IdpItem> = isAsn
        ? {
            kompetensi: form.kompetensi,
            bentuk: form.bentuk,
            jp: form.jp,
            triwulan: form.triwulan,
            level: form.level,
            formal: form.formal,
            sosial: form.sosial,
            pengalaman: form.pengalaman,
            kelompok: form.kelompok,
            skp: form.skp,
            realJp: form.realJp,
            statusReal: form.statusReal,
            dampak: form.dampak,
            tautanBukti: cleanLink ? safeHttpUrl(cleanLink) : '',
            keteranganBukti: form.keteranganBukti.trim(),
          }
        : {
            ...form,
            tautanBukti: cleanLink ? safeHttpUrl(cleanLink) : '',
            keteranganBukti: form.keteranganBukti.trim(),
          };

      if (editing) {
        await onUpdate(editing.id, payload);
        onNotify('Rencana IDP diperbarui.');
      } else {
        await onCreate({ ...payload, pegawaiId: form.pegawaiId });
        onNotify('Rencana IDP ditambahkan.');
      }
      setFormOpen(false);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal menyimpan IDP.');
    } finally {
      setBusy(false);
    }
  };

  const exportHeads = [
    'Nama',
    'NIP',
    'OPD',
    'Kompetensi',
    'Bentuk',
    'Metode Disarankan',
    'Kelompok Keahlian',
    'SKP',
    'JP Rencana',
    'Triwulan',
    'Level',
    'Verifikasi',
    'Realisasi JP',
    'Status Realisasi',
    'Tautan Bukti',
  ];

  const handleExportAll = async (format: 'csv' | 'xlsx') => {
    setExporting(true);
    try {
      let allItems = rows;
      if (totalRows > rows.length || page > 1) {
        const collected: IdpItem[] = [];
        const batchSize = 200;
        const maxPages = Math.max(1, Math.ceil(totalRows / batchSize));
        for (let pIdx = 1; pIdx <= maxPages; pIdx++) {
          const res = await dataProvider.listIdp({
            page: pIdx,
            pageSize: batchSize,
            search: debouncedSearch,
            level: levelFilter,
          });
          collected.push(...res.items);
          if (collected.length >= res.total || res.items.length === 0) break;
        }
        allItems = collected;
      }
      const mapped = allItems.map((i) => [
        i.nama,
        i.nip,
        i.opd,
        i.kompetensi,
        i.bentuk,
        metodeSaran(i.bentuk),
        i.kelompok || '',
        i.skp || '',
        num(i.jp),
        i.triwulan,
        i.level,
        i.keputusan,
        i.realJp === '' || i.realJp === undefined ? '' : num(i.realJp),
        i.statusReal || '',
        i.tautanBukti || '',
      ]);
      if (format === 'csv') {
        exportCsvFile('idp-pegawai.csv', exportHeads, mapped);
      } else {
        exportXlsxFile('idp-pegawai.xlsx', 'IDP Pegawai', exportHeads, mapped);
      }
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal mengekspor data IDP.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Rencana IDP Pegawai"
        subtitle="Individual Development Plan, verifikasi, penuangan ke SKP, realisasi JP, dan bukti sertifikat"
        actions={
          <>
            {canCreate && (
              <button type="button" onClick={openAdd} className={btnPrimary}>
                <Plus className="w-4 h-4" />
                Tambah rencana IDP
              </button>
            )}
            <ActionMenu
              label="Ekspor"
              items={[
                {
                  label: 'Ekspor CSV',
                  icon: <Download className="w-4 h-4" />,
                  disabled: exporting,
                  onClick: () => handleExportAll('csv'),
                },
                {
                  label: 'Ekspor Excel (.xlsx)',
                  icon: <Download className="w-4 h-4" />,
                  disabled: exporting,
                  onClick: () => handleExportAll('xlsx'),
                },
              ]}
            />
          </>
        }
      />

      {isAsn && !data.me.nip && (
        <NoticeBox tone="warn">
          NIP akun Anda belum dikaitkan. Hubungi Admin BKPSDM untuk mengaitkan NIP agar Anda dapat menyusun IDP.
        </NoticeBox>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mb-4">
        <KpiCard
          label="Rencana Disetujui"
          value={`${fmtN(summary.approved)}/${fmtN(summary.total)}`}
          hint="dari total rencana IDP sesuai filter"
        />
        <KpiCard
          label="Realisasi JP (Disetujui)"
          value={fmtPct(summary.jpReal, summary.jpRencana)}
          hint={`${fmtN(summary.jpReal)} dari ${fmtN(summary.jpRencana)} JP rencana`}
        />
        <KpiCard
          label="Total Lampiran Bukti"
          value={data.attachments.filter((a) => a.targetType === 'idp').length}
          hint="tautan Drive / berkas terunggah"
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <CardPanel title="Rekap per Level (Rencana Disetujui)">
          <div className="md:hidden divide-y divide-slate-200 -mx-4">
            {recapLevel.map((r) => (
              <div key={r.level} className="px-4 py-3 flex items-center justify-between gap-3 text-sm tabular-nums">
                <div className="min-w-0">
                  <div className="font-semibold text-slate-900">{r.level}</div>
                  <div className="text-xs text-slate-500">{r.count} rencana</div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-semibold text-slate-900">{fmtPct(r.jl, r.jr)}</div>
                  <div className="text-xs text-slate-500">
                    {fmtN(r.jl)} / {fmtN(r.jr)} JP
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="hidden md:block">
            <TableScroll>
              <table className="w-full min-w-[420px] text-sm text-left tabular-nums">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="py-2 px-3">Level</th>
                    <th className="py-2 px-3 text-right">Rencana</th>
                    <th className="py-2 px-3 text-right">JP Rencana</th>
                    <th className="py-2 px-3 text-right">JP Realisasi</th>
                    <th className="py-2 px-3 text-right">%</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recapLevel.map((r) => (
                    <tr key={r.level}>
                      <td className="py-2 px-3 font-medium text-slate-900">{r.level}</td>
                      <td className="py-2 px-3 text-right">{r.count}</td>
                      <td className="py-2 px-3 text-right">{fmtN(r.jr)}</td>
                      <td className="py-2 px-3 text-right">{fmtN(r.jl)}</td>
                      <td className="py-2 px-3 text-right font-semibold">{fmtPct(r.jl, r.jr)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableScroll>
          </div>
        </CardPanel>

        <CardPanel title="Rekap per Kelompok Keahlian (Disetujui)">
          {recapKelompok.length > 0 ? (
            <>
              <div className="md:hidden divide-y divide-slate-200 -mx-4">
                {recapKelompok.map((v) => (
                  <div key={v.kelompok} className="px-4 py-3 flex items-center justify-between gap-3 text-sm tabular-nums">
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-900">{v.kelompok}</div>
                      <div className="text-xs text-slate-500">{v.count} rencana</div>
                    </div>
                    <div className="text-right shrink-0 text-xs">
                      <div className="font-semibold text-slate-900">{fmtN(v.jl)} JP realisasi</div>
                      <div className="text-slate-500">{fmtN(v.jr)} JP rencana</div>
                    </div>
                  </div>
                ))}
              </div>
              <div className="hidden md:block">
                <TableScroll>
                  <table className="w-full min-w-[440px] text-sm text-left tabular-nums">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                        <th className="py-2 px-3">Kelompok Keahlian</th>
                        <th className="py-2 px-3 text-right">Rencana</th>
                        <th className="py-2 px-3 text-right">JP Rencana</th>
                        <th className="py-2 px-3 text-right">JP Realisasi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {recapKelompok.map((v) => (
                        <tr key={v.kelompok}>
                          <td className="py-2 px-3 font-medium text-slate-900">{v.kelompok}</td>
                          <td className="py-2 px-3 text-right">{v.count}</td>
                          <td className="py-2 px-3 text-right">{fmtN(v.jr)}</td>
                          <td className="py-2 px-3 text-right">{fmtN(v.jl)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </TableScroll>
              </div>
            </>
          ) : (
            <EmptyState title="Belum ada rencana berstatus Disetujui" />
          )}
        </CardPanel>
      </div>

      <CardPanel title="Daftar Rencana IDP">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-4 max-w-2xl">
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Cari nama pegawai, kompetensi, atau kelompok..."
            className={inputCls}
            aria-label="Cari rencana IDP"
          />
          <select
            value={levelFilter}
            onChange={(e) => {
              setLevelFilter(e.target.value);
              setPage(1);
            }}
            className={selectCls}
            aria-label="Filter level IDP"
          >
            <option value="">Semua Level</option>
            {LEVELS.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </div>

        {paged.length > 0 ? (
          <>
            <div className="md:hidden divide-y divide-slate-200 -mx-4">
              {paged.map((i) => {
                const canRowMutate = isAdmin || (isAsn && i.nip === data.me.nip);
                const atts = data.attachments.filter((a) => a.targetType === 'idp' && a.targetId === i.id);
                const directUrl = safeHttpUrl(i.tautanBukti);
                return (
                  <div key={i.id} className="px-4 py-4 space-y-3 tabular-nums">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-semibold text-sm text-slate-900">{i.nama}</div>
                        <div className="text-xs text-slate-500">{i.opd}</div>
                      </div>
                      <StatusTag label={i.keputusan || 'Belum'} />
                    </div>

                    <div className="space-y-1">
                      <div className="text-sm font-medium text-slate-900">{i.kompetensi}</div>
                      <div className="text-xs text-slate-500">
                        {i.bentuk} · Saran: {metodeSaran(i.bentuk)}
                      </div>
                      {(i.kelompok || i.skp) && (
                        <div className="text-xs text-slate-600">
                          {i.kelompok || '–'}
                          {i.skp ? ` · SKP: ${i.skp}` : ''}
                        </div>
                      )}
                      {i.catatanV && (
                        <div className="text-xs text-slate-600 bg-amber-50/70 border border-amber-200 rounded-lg px-2.5 py-1.5">
                          Catatan verifikator: {i.catatanV}
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-3 gap-2 bg-slate-50 rounded-lg p-2.5 text-xs">
                      <div>
                        <div className="text-slate-500">Rencana</div>
                        <div className="font-semibold text-slate-900 mt-0.5">{fmtN(num(i.jp))} JP</div>
                      </div>
                      <div>
                        <div className="text-slate-500">Jadwal</div>
                        <div className="font-medium text-slate-800 mt-0.5">
                          Tw {i.triwulan} · {i.level}
                        </div>
                      </div>
                      <div>
                        <div className="text-slate-500">Realisasi</div>
                        <div className="font-semibold text-slate-900 mt-0.5">
                          {i.realJp === '' || i.realJp === undefined ? '–' : `${fmtN(num(i.realJp))} JP`}
                        </div>
                        {i.statusReal && (
                          <div className="mt-1">
                            <StatusTag label={i.statusReal} />
                          </div>
                        )}
                      </div>
                    </div>

                    {(directUrl || atts.length > 0 || canRowMutate) && (
                      <div className="space-y-1.5">
                        {directUrl && (
                          <a
                            href={directUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            title={i.keteranganBukti || directUrl}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-blue-50 border border-blue-200 text-xs font-medium text-blue-800 hover:underline max-w-full"
                          >
                            <Link2 className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate">{i.keteranganBukti || 'Tautan Bukti'}</span>
                            <ExternalLink className="w-3 h-3 shrink-0 opacity-70" />
                          </a>
                        )}
                        <AttachmentList
                          attachments={atts}
                          canUpload={canRowMutate}
                          canDelete={canRowMutate}
                          uploading={uploadingId === i.id}
                          onUpload={async (file) => {
                            setUploadingId(i.id);
                            try {
                              await onUploadAttachment('idp', i.id, file);
                            } finally {
                              setUploadingId(null);
                            }
                          }}
                          onAddLink={(payload) => onAddEvidenceLink('idp', i.id, payload)}
                          onDownload={onDownloadAttachment}
                          onDelete={onDeleteAttachment}
                          onError={onNotify}
                        />
                      </div>
                    )}

                    {canRowMutate && (
                      <div className="flex items-center gap-2 pt-0.5">
                        <button type="button" onClick={() => openEdit(i)} className={`${btnAltSm} flex-1`}>
                          Ubah
                        </button>
                        <button type="button" onClick={() => setDeleting(i)} className={`${btnDangerSm} flex-1`}>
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
                <table className="w-full min-w-[920px] text-sm text-left tabular-nums">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                      <th className="py-2.5 px-3">Pegawai & OPD</th>
                      <th className="py-2.5 px-3">Kompetensi & Metode</th>
                      <th className="py-2.5 px-3">Kelompok & SKP</th>
                      <th className="py-2.5 px-3 text-right">JP</th>
                      <th className="py-2.5 px-3">Tw / Level</th>
                      <th className="py-2.5 px-3">Verifikasi</th>
                      <th className="py-2.5 px-3">Realisasi</th>
                      <th className="py-2.5 px-3">Bukti & Tautan</th>
                      {(isAdmin || isAsn) && <th className="py-2.5 px-3 text-right">Aksi</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {paged.map((i) => {
                      const canRowMutate = isAdmin || (isAsn && i.nip === data.me.nip);
                      const atts = data.attachments.filter((a) => a.targetType === 'idp' && a.targetId === i.id);
                      const directUrl = safeHttpUrl(i.tautanBukti);
                      return (
                        <tr key={i.id} className="hover:bg-slate-50">
                          <td className="py-2.5 px-3">
                            <div className="font-semibold text-slate-900">{i.nama}</div>
                            <div className="text-xs text-slate-500">{i.opd}</div>
                          </td>
                          <td className="py-2.5 px-3">
                            <div className="font-medium text-slate-900">{i.kompetensi}</div>
                            <div className="text-xs text-slate-500">
                              {i.bentuk} · Saran: {metodeSaran(i.bentuk)}
                            </div>
                          </td>
                          <td className="py-2.5 px-3 text-xs text-slate-700">
                            <div>{i.kelompok || '–'}</div>
                            <div className="text-slate-500">{i.skp ? `SKP: ${i.skp}` : ''}</div>
                          </td>
                          <td className="py-2.5 px-3 text-right font-semibold">{fmtN(num(i.jp))}</td>
                          <td className="py-2.5 px-3 text-xs">
                            <div>Tw {i.triwulan}</div>
                            <div className="text-slate-500">{i.level}</div>
                          </td>
                          <td className="py-2.5 px-3">
                            <StatusTag label={i.keputusan || 'Belum'} />
                            {i.catatanV && <div className="text-xs text-slate-500 mt-1">{i.catatanV}</div>}
                          </td>
                          <td className="py-2.5 px-3">
                            <div className="font-medium">
                              {i.realJp === '' || i.realJp === undefined ? '–' : `${fmtN(num(i.realJp))} JP`}
                            </div>
                            {i.statusReal && (
                              <div className="mt-1">
                                <StatusTag label={i.statusReal} />
                              </div>
                            )}
                          </td>
                          <td className="py-2.5 px-3 space-y-1.5">
                            {directUrl && (
                              <a
                                href={directUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                title={i.keteranganBukti || directUrl}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-blue-50 border border-blue-200 text-xs font-medium text-blue-800 hover:underline max-w-[190px]"
                              >
                                <Link2 className="w-3 h-3 shrink-0" />
                                <span className="truncate">{i.keteranganBukti || 'Tautan Bukti'}</span>
                                <ExternalLink className="w-3 h-3 shrink-0 opacity-70" />
                              </a>
                            )}
                            <AttachmentList
                              attachments={atts}
                              canUpload={canRowMutate}
                              canDelete={canRowMutate}
                              uploading={uploadingId === i.id}
                              onUpload={async (file) => {
                                setUploadingId(i.id);
                                try {
                                  await onUploadAttachment('idp', i.id, file);
                                } finally {
                                  setUploadingId(null);
                                }
                              }}
                              onAddLink={(payload) => onAddEvidenceLink('idp', i.id, payload)}
                              onDownload={onDownloadAttachment}
                              onDelete={onDeleteAttachment}
                              onError={onNotify}
                            />
                          </td>
                          {(isAdmin || isAsn) && (
                            <td className="py-2.5 px-3 text-right">
                              {canRowMutate && (
                                <div className="inline-flex items-center gap-1.5">
                                  <button type="button" onClick={() => openEdit(i)} className={btnAltSm}>
                                    Ubah
                                  </button>
                                  <button type="button" onClick={() => setDeleting(i)} className={btnDangerSm}>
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
          <EmptyState
            title="Belum ada rencana IDP"
            description={
              debouncedSearch || levelFilter
                ? 'Coba ubah kata kunci pencarian atau filter level pembelajaran.'
                : 'Rencana IDP pegawai akan tampil di sini setelah ditambahkan.'
            }
            action={
              canCreate && !debouncedSearch && !levelFilter ? (
                <button type="button" onClick={openAdd} className={btnPrimary}>
                  <Plus className="w-4 h-4" />
                  Tambah rencana IDP
                </button>
              ) : undefined
            }
          />
        )}
      </CardPanel>

      <ModalDialog
        open={formOpen}
        title={editing ? 'Ubah Rencana IDP' : 'Tambah Rencana IDP'}
        onClose={() => setFormOpen(false)}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div className="sm:col-span-2 space-y-2">
            <label htmlFor="idp-peg" className="block text-xs font-semibold text-slate-700">
              Pegawai *
            </label>
            {!isAsn && !editing && (
              <input
                type="search"
                value={pegSearch}
                onChange={(e) => setPegSearch(e.target.value)}
                placeholder="Cari nama atau NIP pegawai..."
                className={inputCls}
                aria-label="Cari pegawai untuk IDP"
              />
            )}
            <select
              id="idp-peg"
              required
              disabled={isAsn || Boolean(editing)}
              value={form.pegawaiId}
              onChange={(e) => setForm({ ...form, pegawaiId: e.target.value })}
              className={selectCls}
            >
              <option value="">Pilih pegawai</option>
              {editing && !pegChoices.some((p) => p.id === editing.pegawaiId) && (
                <option value={editing.pegawaiId}>
                  {editing.nama} – {editing.opd}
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
            <label htmlFor="idp-komp" className="block text-xs font-semibold text-slate-700 mb-1">
              Kompetensi yang dikembangkan *
            </label>
            <input
              id="idp-komp"
              type="text"
              required
              value={form.kompetensi}
              onChange={(e) => setForm({ ...form, kompetensi: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label htmlFor="idp-ben" className="block text-xs font-semibold text-slate-700 mb-1">
              Bentuk / Aspek (Saran: {metodeSaran(form.bentuk)})
            </label>
            <select
              id="idp-ben"
              value={form.bentuk}
              onChange={(e) => setForm({ ...form, bentuk: e.target.value as AspekPengembangan })}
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
            <label htmlFor="idp-jp" className="block text-xs font-semibold text-slate-700 mb-1">
              Rencana JP
            </label>
            <input
              id="idp-jp"
              type="number"
              min="0"
              value={form.jp}
              onChange={(e) => setForm({ ...form, jp: Number(e.target.value) || 0 })}
              className={inputCls}
            />
          </div>
          <div>
            <label htmlFor="idp-tw" className="block text-xs font-semibold text-slate-700 mb-1">
              Triwulan
            </label>
            <select
              id="idp-tw"
              value={form.triwulan}
              onChange={(e) => setForm({ ...form, triwulan: e.target.value })}
              className={selectCls}
            >
              {['I', 'II', 'III', 'IV'].map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="idp-lvl" className="block text-xs font-semibold text-slate-700 mb-1">
              Level pembelajaran
            </label>
            <select
              id="idp-lvl"
              value={form.level}
              onChange={(e) => setForm({ ...form, level: e.target.value as LevelKompetensi })}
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
            <label htmlFor="idp-kel" className="block text-xs font-semibold text-slate-700 mb-1">
              Kelompok keahlian
            </label>
            <input
              id="idp-kel"
              type="text"
              value={form.kelompok}
              onChange={(e) => setForm({ ...form, kelompok: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label htmlFor="idp-for" className="block text-xs font-semibold text-slate-700 mb-1">
              Metode formal (10%)
            </label>
            <input
              id="idp-for"
              type="text"
              value={form.formal}
              onChange={(e) => setForm({ ...form, formal: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label htmlFor="idp-sos" className="block text-xs font-semibold text-slate-700 mb-1">
              Metode sosial (20%)
            </label>
            <input
              id="idp-sos"
              type="text"
              value={form.sosial}
              onChange={(e) => setForm({ ...form, sosial: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label htmlFor="idp-exp" className="block text-xs font-semibold text-slate-700 mb-1">
              Metode pengalaman (70%)
            </label>
            <input
              id="idp-exp"
              type="text"
              value={form.pengalaman}
              onChange={(e) => setForm({ ...form, pengalaman: e.target.value })}
              className={inputCls}
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="idp-skp" className="block text-xs font-semibold text-slate-700 mb-1">
              Penuangan ke SKP (sasaran / indikator kinerja)
            </label>
            <input
              id="idp-skp"
              type="text"
              value={form.skp}
              onChange={(e) => setForm({ ...form, skp: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label htmlFor="idp-rjp" className="block text-xs font-semibold text-slate-700 mb-1">
              Realisasi JP
            </label>
            <input
              id="idp-rjp"
              type="number"
              min="0"
              value={form.realJp}
              onChange={(e) =>
                setForm({ ...form, realJp: e.target.value === '' ? '' : Number(e.target.value) })
              }
              className={inputCls}
            />
          </div>
          <div>
            <label htmlFor="idp-sr" className="block text-xs font-semibold text-slate-700 mb-1">
              Status realisasi
            </label>
            <select
              id="idp-sr"
              value={form.statusReal}
              onChange={(e) => setForm({ ...form, statusReal: e.target.value })}
              className={selectCls}
            >
              <option value="">Belum dilaporkan</option>
              {['Selesai', 'Sebagian', 'Belum', 'Dibatalkan'].map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="idp-dmp" className="block text-xs font-semibold text-slate-700 mb-1">
              Dampak pada kinerja
            </label>
            <textarea
              id="idp-dmp"
              rows={2}
              value={form.dampak}
              onChange={(e) => setForm({ ...form, dampak: e.target.value })}
              className={textareaCls}
            />
          </div>
          <div>
            <label htmlFor="idp-tautan" className="block text-xs font-semibold text-slate-700 mb-1">
              Tautan Bukti Google Drive / URL Resmi (opsional)
            </label>
            <input
              id="idp-tautan"
              type="url"
              placeholder="https://drive.google.com/..."
              value={form.tautanBukti}
              onChange={(e) => setForm({ ...form, tautanBukti: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label htmlFor="idp-ketb" className="block text-xs font-semibold text-slate-700 mb-1">
              Keterangan Tautan Bukti (opsional)
            </label>
            <input
              id="idp-ketb"
              type="text"
              placeholder="Contoh: Sertifikat pelatihan / SK kegiatan"
              value={form.keteranganBukti}
              onChange={(e) => setForm({ ...form, keteranganBukti: e.target.value })}
              className={inputCls}
            />
          </div>

          <div>
            <label htmlFor="idp-kep" className="block text-xs font-semibold text-slate-700 mb-1">
              Hasil verifikasi (khusus Admin BKPSDM)
            </label>
            <select
              id="idp-kep"
              disabled={!isAdmin}
              value={form.keputusan}
              onChange={(e) => setForm({ ...form, keputusan: e.target.value })}
              className={selectCls}
            >
              {['Belum', 'Disetujui', 'Revisi', 'Ditolak'].map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="idp-catv" className="block text-xs font-semibold text-slate-700 mb-1">
              Catatan verifikator (khusus Admin BKPSDM)
            </label>
            <input
              id="idp-catv"
              type="text"
              disabled={!isAdmin}
              value={form.catatanV}
              onChange={(e) => setForm({ ...form, catatanV: e.target.value })}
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

      <ConfirmModal
        open={Boolean(deleting)}
        title="Hapus Rencana IDP?"
        message={`Hapus rencana IDP "${deleting?.kompetensi}" milik ${deleting?.nama}?`}
        busy={busy}
        onCancel={() => setDeleting(null)}
        onConfirm={async () => {
          if (!deleting) return;
          setBusy(true);
          try {
            await onDelete(deleting.id);
            setDeleting(null);
            onNotify('Rencana IDP dihapus.');
          } finally {
            setBusy(false);
          }
        }}
      />
    </div>
  );
}
