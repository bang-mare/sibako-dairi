import React, { useMemo, useState } from 'react';
import { Download, FileText, Plus, Sparkles } from 'lucide-react';
import {
  ActionMenu,
  CardPanel,
  ConfirmModal,
  EmptyState,
  ModalDialog,
  NoticeBox,
  PageHeader,
  StatusTag,
  TableScroll,
  btnAltSm,
  btnDangerSm,
  btnPrimary,
  btnSecondary,
  inputCls,
  selectCls,
  textareaCls,
  type ActionMenuItem,
} from '../components/Ui.js';
import type {
  JenisKompetensi,
  LevelKompetensi,
  ProgramItem,
  ScopedDataset,
} from '../types/simKompetensi.js';
import {
  computeF3,
  fmtN,
  fmtRp,
  JENIS_KOMPETENSI,
  LEVELS,
  mergeConf,
  num,
  progTotalAnggaran,
  progTotalPeserta,
} from '../utils/calculations.js';
import { exportCsvFile, exportXlsxFile } from '../utils/excelImportExport.js';
import { exportRingkasanHcdpPdf } from '../utils/pdfExport.js';

export function ProgramView({
  data,
  onCreate,
  onUpdate,
  onDelete,
  onGenerateFromF3,
  onNotify,
}: {
  data: ScopedDataset;
  onCreate: (item: Partial<ProgramItem>) => Promise<void>;
  onUpdate: (id: string, item: Partial<ProgramItem>) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onGenerateFromF3: () => Promise<{ created: number }>;
  onNotify: (msg: string) => void;
}) {
  const role = data.me.role;
  const conf = mergeConf(data.conf[0]);
  const isAdmin = role === 'admin';
  const isPimpinan = role === 'pimpinan';
  const canEdit = isAdmin || isPimpinan;

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ProgramItem | null>(null);
  const [deleting, setDeleting] = useState<ProgramItem | null>(null);
  const [busy, setBusy] = useState(false);

  const [form, setForm] = useState({
    kebutuhan: '',
    jenis: 'Teknis' as JenisKompetensi,
    level: 'Operasional' as LevelKompetensi,
    tujuan: '',
    sasaran: '',
    metode: 'Pengalaman',
    jalur: 'Pelatihan Nonklasikal',
    penyelenggara: 'BKPSDM',
    p1: 0,
    p2: 0,
    p3: 0,
    p4: 0,
    p5: 0,
    biaya: 0,
    statusCLO: 'Belum diperiksa',
    statusTetap: 'Belum',
    catatan: '',
  });

  const f3 = useMemo(
    () => data.f3Summary || computeF3(data.profil, data.opd, data.kebprio, conf),
    [data.f3Summary, data.profil, data.opd, data.kebprio, conf]
  );

  const missingHigh = useMemo(
    () =>
      f3.rows.filter(
        (r) => (r.final || r.saran) === 'Tinggi' && !data.program.some((p) => p.kebutuhan === r.kebutuhan)
      ),
    [f3.rows, data.program]
  );

  const ditetapkan = useMemo(
    () => data.program.filter((p) => p.statusTetap === 'Ditetapkan'),
    [data.program]
  );

  const skCorpu = useMemo(
    () => data.dok.find((d) => /struktur/i.test(d.nama || '')),
    [data.dok]
  );
  const skHcdp = useMemo(
    () => data.dok.find((d) => /penetapan hcdp/i.test(d.nama || '')),
    [data.dok]
  );
  const skCorpuTerbit = skCorpu?.status === 'Terbit';
  const skHcdpSubmitted = Boolean(
    skHcdp && ['Diajukan', 'Diparaf', 'Terbit'].includes(skHcdp.status)
  );

  const openAdd = () => {
    setEditing(null);
    setForm({
      kebutuhan: '',
      jenis: 'Teknis',
      level: 'Operasional',
      tujuan: '',
      sasaran: '',
      metode: 'Pengalaman',
      jalur: 'Pelatihan Nonklasikal',
      penyelenggara: 'BKPSDM',
      p1: 0,
      p2: 0,
      p3: 0,
      p4: 0,
      p5: 0,
      biaya: 0,
      statusCLO: 'Belum diperiksa',
      statusTetap: 'Belum',
      catatan: '',
    });
    setFormOpen(true);
  };

  const openEdit = (p: ProgramItem) => {
    setEditing(p);
    setForm({
      kebutuhan: p.kebutuhan,
      jenis: p.jenis,
      level: p.level,
      tujuan: p.tujuan || '',
      sasaran: p.sasaran || '',
      metode: p.metode || 'Pengalaman',
      jalur: p.jalur || 'Pelatihan Nonklasikal',
      penyelenggara: p.penyelenggara || 'BKPSDM',
      p1: num(p.p1),
      p2: num(p.p2),
      p3: num(p.p3),
      p4: num(p.p4),
      p5: num(p.p5),
      biaya: num(p.biaya),
      statusCLO: p.statusCLO || 'Belum diperiksa',
      statusTetap: p.statusTetap || 'Belum',
      catatan: p.catatan || '',
    });
    setFormOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.kebutuhan.trim()) {
      onNotify('Nama program / kebutuhan kompetensi wajib diisi.');
      return;
    }
    setBusy(true);
    try {
      if (editing) {
        const payload = isPimpinan
          ? {
              statusCLO: form.statusCLO,
              statusTetap: form.statusTetap,
              catatan: form.catatan,
            }
          : form;
        await onUpdate(editing.id, payload);
        onNotify('Program HCDP diperbarui.');
      } else {
        await onCreate(form);
        onNotify('Program HCDP ditambahkan.');
      }
      setFormOpen(false);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal menyimpan program.');
    } finally {
      setBusy(false);
    }
  };

  const handleGenerate = async () => {
    setBusy(true);
    try {
      const res = await onGenerateFromF3();
      onNotify(`${res.created} program dibuat dari prioritas Tinggi. Lengkapi peserta dan biaya.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal membuat program otomatis.');
    } finally {
      setBusy(false);
    }
  };

  const exportHeads = [
    'Program',
    'Jenis',
    'Level',
    'Metode',
    'Jalur',
    `P1 (${conf.tahunAwal})`,
    `P2 (${conf.tahunAwal + 1})`,
    `P3 (${conf.tahunAwal + 2})`,
    `P4 (${conf.tahunAwal + 3})`,
    `P5 (${conf.tahunAwal + 4})`,
    'Biaya/peserta',
    'Total anggaran',
    'Verifikasi CLO',
    'Penetapan',
  ];
  const exportRows = () =>
    data.program.map((p) => [
      p.kebutuhan,
      p.jenis,
      p.level,
      p.metode,
      p.jalur,
      num(p.p1),
      num(p.p2),
      num(p.p3),
      num(p.p4),
      num(p.p5),
      num(p.biaya),
      progTotalAnggaran(p),
      p.statusCLO,
      p.statusTetap,
    ]);

  const recapYears = [0, 1, 2, 3, 4].map((idx) => {
    const key = `p${idx + 1}` as 'p1' | 'p2' | 'p3' | 'p4' | 'p5';
    const peserta = ditetapkan.reduce((a, p) => a + num(p[key]), 0);
    const anggaran = ditetapkan.reduce((a, p) => a + num(p[key]) * num(p.biaya), 0);
    return { tahun: conf.tahunAwal + idx, peserta, anggaran };
  });

  const actionMenuItems: ActionMenuItem[] = [
    ...(isAdmin && missingHigh.length > 0
      ? [
          {
            label: `Buat dari ${missingHigh.length} prioritas Tinggi`,
            icon: <Sparkles className="w-4 h-4" />,
            disabled: busy,
            onClick: handleGenerate,
          },
        ]
      : []),
    {
      label: 'Ringkasan HCDP (PDF)',
      icon: <FileText className="w-4 h-4" />,
      dividerBefore: isAdmin && missingHigh.length > 0,
      onClick: () =>
        exportRingkasanHcdpPdf({
          opd: data.opd,
          pegawai: data.pegawai,
          profil: data.profil,
          f3Rows: f3.rows,
          program: data.program,
          idp: data.idp,
          f8: data.f8,
          f9: data.f9,
          conf,
          hasDemoData: data.aggregate.hasDemoData,
          pegawaiTotal: data.pegawaiTotal ?? data.aggregate.pegawaiTotal,
          pegawaiPns: data.aggregate.pegawaiPns,
          pegawaiPppk: data.aggregate.pegawaiPppk,
          profilTotal: data.profilTotal ?? data.profil.length,
          idpTotal: data.idpTotal ?? data.aggregate.idpTotal,
          idpDisetujui: data.aggregate.idpDisetujui,
          idpJpRencana: data.aggregate.idpJpRencana,
          idpJpRealisasi: data.aggregate.idpJpRealisasi,
        }),
    },
    {
      label: 'Ekspor CSV',
      icon: <Download className="w-4 h-4" />,
      onClick: () => exportCsvFile('program-hcdp.csv', exportHeads, exportRows()),
    },
    {
      label: 'Ekspor Excel (.xlsx)',
      icon: <Download className="w-4 h-4" />,
      onClick: () => exportXlsxFile('program-hcdp.xlsx', 'Program HCDP', exportHeads, exportRows()),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Program HCDP"
        subtitle={`Desain pembelajaran dan rencana anggaran 5 tahun (${conf.tahunAwal}–${conf.tahunAwal + 4})`}
        actions={
          <>
            {isAdmin && (
              <button type="button" onClick={openAdd} className={btnPrimary}>
                <Plus className="w-4 h-4" />
                Tambah program
              </button>
            )}
            <ActionMenu label="Ekspor & Aksi" items={actionMenuItems} />
          </>
        }
      />

      {!skCorpuTerbit && (
        <NoticeBox tone={skHcdpSubmitted ? 'bad' : 'warn'}>
          <strong>Prasyarat Penetapan HCDP:</strong>{' '}
          <strong>SK Struktur ASN Corpu</strong> wajib berstatus <strong>Terbit</strong> terlebih dahulu sebelum{' '}
          <strong>SK Penetapan HCDP</strong> diajukan atau ditetapkan (status SK Struktur ASN Corpu saat ini:{' '}
          <strong>{skCorpu?.status || 'Belum tercatat di Pelacak Dokumen'}</strong>).
          {skHcdpSubmitted
            ? ' Perhatian: SK Penetapan HCDP terdeteksi sudah diajukan/terbit sebelum SK Struktur ASN Corpu terbit.'
            : ' Pastikan proses SK Struktur ASN Corpu diselesaikan di menu Forum dan dokumen.'}
        </NoticeBox>
      )}

      <CardPanel title="Daftar Program Pembelajaran HCDP">
        {data.program.length > 0 ? (
          <>
            <div className="md:hidden divide-y divide-slate-200 -mx-4">
              {data.program.map((p) => (
                <div key={p.id} className="px-4 py-3.5 space-y-2.5 tabular-nums">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-semibold text-sm text-slate-900">{p.kebutuhan}</div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {p.jenis} · Level {p.level}
                        {p.sasaran ? ` · ${p.sasaran}` : ''}
                      </div>
                    </div>
                    <StatusTag label={p.statusTetap || 'Belum'} />
                  </div>
                  <div className="text-xs text-slate-600">
                    {p.metode} · {p.jalur}
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-xs bg-slate-50 rounded-lg px-3 py-2">
                    <div>
                      <div className="text-slate-500">Peserta 5 th</div>
                      <div className="font-bold text-slate-900">{fmtN(progTotalPeserta(p))}</div>
                    </div>
                    <div>
                      <div className="text-slate-500">Biaya/org</div>
                      <div className="font-semibold text-slate-800">{fmtRp(num(p.biaya))}</div>
                    </div>
                    <div>
                      <div className="text-slate-500">Total</div>
                      <div className="font-bold text-slate-900">{fmtRp(progTotalAnggaran(p))}</div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-slate-500">Verifikasi CLO:</span>
                    <StatusTag label={p.statusCLO || 'Belum diperiksa'} />
                  </div>
                  {canEdit && (
                    <div className="flex items-center gap-2 pt-0.5">
                      <button type="button" onClick={() => openEdit(p)} className={`${btnAltSm} flex-1`}>
                        {isPimpinan ? 'Verifikasi / Tetapkan' : 'Ubah'}
                      </button>
                      {isAdmin && (
                        <button type="button" onClick={() => setDeleting(p)} className={`${btnDangerSm} flex-1`}>
                          Hapus
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="hidden md:block">
              <TableScroll>
                <table className="w-full min-w-[780px] text-sm text-left tabular-nums">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                      <th className="py-2.5 px-3">Program / Kebutuhan</th>
                      <th className="py-2.5 px-3">Level</th>
                      <th className="py-2.5 px-3">Metode & Jalur</th>
                      <th className="py-2.5 px-3 text-right">Peserta 5 th</th>
                      <th className="py-2.5 px-3 text-right">Biaya/peserta</th>
                      <th className="py-2.5 px-3 text-right">Total anggaran</th>
                      <th className="py-2.5 px-3">Verifikasi CLO</th>
                      <th className="py-2.5 px-3">Penetapan</th>
                      {canEdit && <th className="py-2.5 px-3 text-right">Aksi</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.program.map((p) => (
                      <tr key={p.id} className="hover:bg-slate-50">
                        <td className="py-2.5 px-3">
                          <div className="font-semibold text-slate-900">{p.kebutuhan}</div>
                          <div className="text-xs text-slate-500">{p.jenis} · {p.sasaran || '–'}</div>
                        </td>
                        <td className="py-2.5 px-3">{p.level}</td>
                        <td className="py-2.5 px-3">
                          <div>{p.metode}</div>
                          <div className="text-xs text-slate-500">{p.jalur}</div>
                        </td>
                        <td className="py-2.5 px-3 text-right">{fmtN(progTotalPeserta(p))}</td>
                        <td className="py-2.5 px-3 text-right">{fmtRp(num(p.biaya))}</td>
                        <td className="py-2.5 px-3 text-right font-semibold">{fmtRp(progTotalAnggaran(p))}</td>
                        <td className="py-2.5 px-3">
                          <StatusTag label={p.statusCLO || 'Belum diperiksa'} />
                        </td>
                        <td className="py-2.5 px-3">
                          <StatusTag label={p.statusTetap || 'Belum'} />
                        </td>
                        {canEdit && (
                          <td className="py-2.5 px-3 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button type="button" onClick={() => openEdit(p)} className={btnAltSm}>
                                {isPimpinan ? 'Verifikasi / Tetapkan' : 'Ubah'}
                              </button>
                              {isAdmin && (
                                <button type="button" onClick={() => setDeleting(p)} className={btnDangerSm}>
                                  Hapus
                                </button>
                              )}
                            </div>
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
          <EmptyState
            title="Belum ada program HCDP"
            description="Tambahkan program secara manual atau buat otomatis dari kebutuhan prioritas Tinggi."
          />
        )}
      </CardPanel>

      <CardPanel title="Rekap Rencana 5 Tahun (Hanya Program Berstatus Ditetapkan)">
        <TableScroll>
          <table className="w-full min-w-[320px] text-sm text-left tabular-nums">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-2.5 px-3">Tahun</th>
                <th className="py-2.5 px-3 text-right">Jumlah Peserta</th>
                <th className="py-2.5 px-3 text-right">Anggaran</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recapYears.map((y) => (
                <tr key={y.tahun}>
                  <td className="py-2.5 px-3 font-medium text-slate-900">{y.tahun}</td>
                  <td className="py-2.5 px-3 text-right">{fmtN(y.peserta)}</td>
                  <td className="py-2.5 px-3 text-right">{fmtRp(y.anggaran)}</td>
                </tr>
              ))}
              <tr className="bg-slate-50 font-bold text-slate-900 border-t border-slate-200">
                <td className="py-2.5 px-3">Total (5 Tahun)</td>
                <td className="py-2.5 px-3 text-right">
                  {fmtN(ditetapkan.reduce((a, p) => a + progTotalPeserta(p), 0))}
                </td>
                <td className="py-2.5 px-3 text-right">
                  {fmtRp(ditetapkan.reduce((a, p) => a + progTotalAnggaran(p), 0))}
                </td>
              </tr>
            </tbody>
          </table>
        </TableScroll>
      </CardPanel>

      <ModalDialog
        open={formOpen}
        title={
          isPimpinan
            ? `Verifikasi & Penetapan Program`
            : editing
            ? 'Ubah Program HCDP'
            : 'Tambah Program HCDP'
        }
        onClose={() => setFormOpen(false)}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div className="sm:col-span-2">
            <label htmlFor="pr-keb" className="block text-xs font-semibold text-slate-700 mb-1">
              Program / kebutuhan kompetensi *
            </label>
            <input
              id="pr-keb"
              type="text"
              required
              disabled={isPimpinan}
              value={form.kebutuhan}
              onChange={(e) => setForm({ ...form, kebutuhan: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label htmlFor="pr-jenis" className="block text-xs font-semibold text-slate-700 mb-1">
              Jenis
            </label>
            <select
              id="pr-jenis"
              disabled={isPimpinan}
              value={form.jenis}
              onChange={(e) => setForm({ ...form, jenis: e.target.value as JenisKompetensi })}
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
            <label htmlFor="pr-lvl" className="block text-xs font-semibold text-slate-700 mb-1">
              Level penyelenggaraan
            </label>
            <select
              id="pr-lvl"
              disabled={isPimpinan}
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
          <div className="sm:col-span-2">
            <label htmlFor="pr-tuj" className="block text-xs font-semibold text-slate-700 mb-1">
              Tujuan pembelajaran
            </label>
            <input
              id="pr-tuj"
              type="text"
              disabled={isPimpinan}
              value={form.tujuan}
              onChange={(e) => setForm({ ...form, tujuan: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label htmlFor="pr-sas" className="block text-xs font-semibold text-slate-700 mb-1">
              Sasaran peserta
            </label>
            <input
              id="pr-sas"
              type="text"
              disabled={isPimpinan}
              value={form.sasaran}
              onChange={(e) => setForm({ ...form, sasaran: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label htmlFor="pr-pen" className="block text-xs font-semibold text-slate-700 mb-1">
              Penyelenggara / sumber belajar
            </label>
            <input
              id="pr-pen"
              type="text"
              disabled={isPimpinan}
              value={form.penyelenggara}
              onChange={(e) => setForm({ ...form, penyelenggara: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label htmlFor="pr-met" className="block text-xs font-semibold text-slate-700 mb-1">
              Metode
            </label>
            <select
              id="pr-met"
              disabled={isPimpinan}
              value={form.metode}
              onChange={(e) => setForm({ ...form, metode: e.target.value })}
              className={selectCls}
            >
              {['Formal', 'Sosial', 'Pengalaman', 'Kombinasi'].map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="pr-jal" className="block text-xs font-semibold text-slate-700 mb-1">
              Jalur pembelajaran
            </label>
            <select
              id="pr-jal"
              disabled={isPimpinan}
              value={form.jalur}
              onChange={(e) => setForm({ ...form, jalur: e.target.value })}
              className={selectCls}
            >
              {[
                'Pelatihan Klasikal',
                'Pelatihan Nonklasikal',
                'Pendidikan',
                'Rekognisi Pembelajaran Lampau',
                'Lainnya',
              ].map((j) => (
                <option key={j} value={j}>
                  {j}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2 grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-1">
            {[1, 2, 3, 4, 5].map((i) => {
              const key = `p${i}` as 'p1' | 'p2' | 'p3' | 'p4' | 'p5';
              return (
                <div key={i}>
                  <label htmlFor={`pr-${key}`} className="block text-xs font-semibold text-slate-700 mb-1">
                    Th-{i} ({conf.tahunAwal + i - 1})
                  </label>
                  <input
                    id={`pr-${key}`}
                    type="number"
                    min="0"
                    disabled={isPimpinan}
                    value={form[key]}
                    onChange={(e) => setForm({ ...form, [key]: Number(e.target.value) || 0 })}
                    className={inputCls}
                  />
                </div>
              );
            })}
            <div>
              <label htmlFor="pr-biaya" className="block text-xs font-semibold text-slate-700 mb-1">
                Biaya/org (Rp)
              </label>
              <input
                id="pr-biaya"
                type="number"
                min="0"
                disabled={isPimpinan}
                value={form.biaya}
                onChange={(e) => setForm({ ...form, biaya: Number(e.target.value) || 0 })}
                className={inputCls}
              />
            </div>
          </div>

          <div>
            <label htmlFor="pr-clo" className="block text-xs font-semibold text-slate-700 mb-1">
              Verifikasi CLO (Forum Operasional)
            </label>
            <select
              id="pr-clo"
              value={form.statusCLO}
              onChange={(e) => setForm({ ...form, statusCLO: e.target.value })}
              className={selectCls}
            >
              {['Belum diperiksa', 'Disetujui', 'Revisi', 'Ditolak'].map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="pr-tetap" className="block text-xs font-semibold text-slate-700 mb-1">
              Penetapan Forum Strategis
            </label>
            <select
              id="pr-tetap"
              value={form.statusTetap}
              onChange={(e) => setForm({ ...form, statusTetap: e.target.value })}
              className={selectCls}
            >
              {['Belum', 'Ditetapkan', 'Ditunda', 'Dicoret'].map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="pr-cat" className="block text-xs font-semibold text-slate-700 mb-1">
              Catatan forum / verifikasi
            </label>
            <textarea
              id="pr-cat"
              rows={2}
              value={form.catatan}
              onChange={(e) => setForm({ ...form, catatan: e.target.value })}
              className={textareaCls}
            />
          </div>
          {form.statusTetap === 'Ditetapkan' && !skCorpuTerbit && (
            <div className="sm:col-span-2">
              <NoticeBox tone="warn">
                Catatan: <strong>SK Struktur ASN Corpu</strong> saat ini berstatus{' '}
                <strong>{skCorpu?.status || 'Belum'}</strong>. Pastikan SK Struktur ASN Corpu berstatus{' '}
                <strong>Terbit</strong> terlebih dahulu sebelum SK Penetapan HCDP diajukan/ditetapkan.
              </NoticeBox>
            </div>
          )}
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
        title="Hapus Program HCDP?"
        message={`Hapus program "${deleting?.kebutuhan}"?`}
        busy={busy}
        onCancel={() => setDeleting(null)}
        onConfirm={async () => {
          if (!deleting) return;
          setBusy(true);
          try {
            await onDelete(deleting.id);
            setDeleting(null);
            onNotify('Program dihapus.');
          } finally {
            setBusy(false);
          }
        }}
      />
    </div>
  );
}
