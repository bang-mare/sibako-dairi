import React, { useEffect, useMemo, useState } from 'react';
import { Download, Plus } from 'lucide-react';
import {
  ActionMenu,
  CardPanel,
  ConfirmModal,
  EmptyState,
  HorizontalBars,
  ModalDialog,
  NoticeBox,
  PageHeader,
  StatusTag,
  TabStrip,
  TableScroll,
  btnAltSm,
  btnDangerSm,
  btnPrimary,
  btnSecondary,
  inputCls,
  selectCls,
  textareaCls,
} from '../components/Ui.js';
import { dataProvider } from '../services/dataProvider.js';
import type { F8Item, F9Item, PegawaiItem, ProgramItem, ScopedDataset } from '../types/simKompetensi.js';
import { computeF7, computeF8Avg, computeF9Avg, mergeConf, num } from '../utils/calculations.js';
import { exportCsvFile, exportXlsxFile } from '../utils/excelImportExport.js';

export function EvaluasiView({
  data,
  onUpdateProgram,
  onCreateF8,
  onUpdateF8,
  onDeleteF8,
  onCreateF9,
  onUpdateF9,
  onDeleteF9,
  onNotify,
}: {
  data: ScopedDataset;
  onUpdateProgram: (id: string, item: Partial<ProgramItem>) => Promise<void>;
  onCreateF8: (item: Partial<F8Item>) => Promise<void>;
  onUpdateF8: (id: string, item: Partial<F8Item>) => Promise<void>;
  onDeleteF8: (id: string) => Promise<void>;
  onCreateF9: (item: Partial<F9Item>) => Promise<void>;
  onUpdateF9: (id: string, item: Partial<F9Item>) => Promise<void>;
  onDeleteF9: (id: string) => Promise<void>;
  onNotify: (msg: string) => void;
}) {
  const isAdmin = data.me.role === 'admin';
  const conf = mergeConf(data.conf[0]);
  const [tab, setTab] = useState<'f7' | 'f8' | 'f9' | 'rk'>('f7');
  const [busy, setBusy] = useState(false);

  // F7 modal
  const [f7Target, setF7Target] = useState<ProgramItem | null>(null);
  const [f7Form, setF7Form] = useState({
    realPeserta: 0,
    jpRencana: 0,
    jpReal: 0,
    angRencana: 0,
    angReal: 0,
    waktuOk: 'Ya' as '' | 'Ya' | 'Tidak',
    metodeOk: 'Ya' as '' | 'Ya' | 'Tidak',
    kendala: '',
    rek: '',
  });

  // F8 modal
  const [f8Open, setF8Open] = useState(false);
  const [editingF8, setEditingF8] = useState<F8Item | null>(null);
  const [deletingF8, setDeletingF8] = useState<F8Item | null>(null);
  const [f8Form, setF8Form] = useState({
    program: '',
    tanggal: new Date().toISOString().slice(0, 10),
    penilai: 'Peserta',
    a1: '3',
    a2: '3',
    a3: '3',
    a4: '3',
    a5: '3',
    a6: '3',
    saran: '',
  });

  // F9 modal
  const [f9Open, setF9Open] = useState(false);
  const [editingF9, setEditingF9] = useState<F9Item | null>(null);
  const [deletingF9, setDeletingF9] = useState<F9Item | null>(null);
  const [pegSearchF9, setPegSearchF9] = useState('');
  const [pegChoicesF9, setPegChoicesF9] = useState<PegawaiItem[]>(data.pegawai);
  const [f9Form, setF9Form] = useState({
    pegawaiId: '',
    program: '',
    model: 'Kirkpatrick',
    l1: '3',
    l2: '3',
    l3: '3',
    l4: '3',
    bukti: '',
    persepsi: 'Meningkat',
    tindak: '',
  });

  useEffect(() => {
    if (!f9Open) return;
    const q = pegSearchF9.trim();
    if (!q) {
      setPegChoicesF9(data.pegawai);
      return;
    }
    let cancelled = false;
    const t = setTimeout(() => {
      dataProvider
        .lookupPegawai({ search: q, limit: 50 })
        .then((items) => {
          if (!cancelled) setPegChoicesF9(items);
        })
        .catch(() => {
          // keep current options
        });
    }, 200);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [f9Open, pegSearchF9, data.pegawai]);

  const evalPrograms = useMemo(
    () => data.program.filter((p) => p.statusTetap === 'Ditetapkan' || computeF7(p, conf) !== null),
    [data.program, conf]
  );

  const f8ProgramBars = useMemo(() => {
    const grouped = new Map<string, number[]>();
    for (const r of data.f8) {
      const avg = computeF8Avg(r);
      if (avg > 0) {
        const list = grouped.get(r.program) || [];
        list.push(avg);
        grouped.set(r.program, list);
      }
    }
    return Array.from(grouped.entries()).map(([label, vals]) => ({
      label,
      value: vals.reduce((a, b) => a + b, 0) / vals.length,
    }));
  }, [data.f8]);

  const openF7 = (p: ProgramItem) => {
    setF7Target(p);
    setF7Form({
      realPeserta: num(p.realPeserta),
      jpRencana: num(p.jpRencana),
      jpReal: num(p.jpReal),
      angRencana: num(p.angRencana) || num(p.p1) * num(p.biaya),
      angReal: num(p.angReal),
      waktuOk: (p.waktuOk as '' | 'Ya' | 'Tidak') || 'Ya',
      metodeOk: (p.metodeOk as '' | 'Ya' | 'Tidak') || 'Ya',
      kendala: p.kendala || '',
      rek: p.rek || '',
    });
  };

  const saveF7 = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!f7Target) return;
    setBusy(true);
    try {
      await onUpdateProgram(f7Target.id, f7Form);
      setF7Target(null);
      onNotify('Evaluasi F7 disimpan.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal menyimpan F7.');
    } finally {
      setBusy(false);
    }
  };

  const openAddF8 = () => {
    setEditingF8(null);
    setF8Form({
      program: data.program[0]?.kebutuhan || '',
      tanggal: new Date().toISOString().slice(0, 10),
      penilai: 'Peserta',
      a1: '3',
      a2: '3',
      a3: '3',
      a4: '3',
      a5: '3',
      a6: '3',
      saran: '',
    });
    setF8Open(true);
  };

  const openEditF8 = (r: F8Item) => {
    setEditingF8(r);
    setF8Form({
      program: r.program,
      tanggal: r.tanggal || '',
      penilai: r.penilai || 'Peserta',
      a1: String(r.a1 || '3'),
      a2: String(r.a2 || '3'),
      a3: String(r.a3 || '3'),
      a4: String(r.a4 || '3'),
      a5: String(r.a5 || '3'),
      a6: String(r.a6 || '3'),
      saran: r.saran || '',
    });
    setF8Open(true);
  };

  const saveF8 = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!f8Form.program) {
      onNotify('Program wajib dipilih.');
      return;
    }
    setBusy(true);
    try {
      if (editingF8) {
        await onUpdateF8(editingF8.id, f8Form);
        onNotify('Penilaian F8 diperbarui.');
      } else {
        await onCreateF8(f8Form);
        onNotify('Penilaian F8 ditambahkan.');
      }
      setF8Open(false);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal menyimpan F8.');
    } finally {
      setBusy(false);
    }
  };

  const openAddF9 = () => {
    setEditingF9(null);
    setPegSearchF9('');
    setPegChoicesF9(data.pegawai);
    setF9Form({
      pegawaiId: data.pegawai[0]?.id || '',
      program: data.program[0]?.kebutuhan || '',
      model: 'Kirkpatrick',
      l1: '3',
      l2: '3',
      l3: '3',
      l4: '3',
      bukti: '',
      persepsi: 'Meningkat',
      tindak: '',
    });
    setF9Open(true);
  };

  const openEditF9 = (r: F9Item) => {
    setEditingF9(r);
    setPegSearchF9('');
    setPegChoicesF9(data.pegawai);
    setF9Form({
      pegawaiId: r.pegawaiId,
      program: r.program,
      model: r.model || 'Kirkpatrick',
      l1: String(r.l1 || '3'),
      l2: String(r.l2 || '3'),
      l3: String(r.l3 || '3'),
      l4: String(r.l4 || '3'),
      bukti: r.bukti || '',
      persepsi: r.persepsi || 'Meningkat',
      tindak: r.tindak || '',
    });
    setF9Open(true);
  };

  const saveF9 = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!f9Form.pegawaiId || !f9Form.program) {
      onNotify('Pegawai dan program wajib dipilih.');
      return;
    }
    setBusy(true);
    try {
      if (editingF9) {
        await onUpdateF9(editingF9.id, f9Form);
        onNotify('Evaluasi F9 diperbarui.');
      } else {
        await onCreateF9(f9Form);
        onNotify('Evaluasi F9 ditambahkan.');
      }
      setF9Open(false);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal menyimpan F9.');
    } finally {
      setBusy(false);
    }
  };

  const rekapHeads = ['Program', 'Status F7', '% peserta', '% JP', '% anggaran', 'F8 rata-rata', 'F9 responden', 'F9 rata-rata', 'Rekomendasi'];
  const rekapRows = () =>
    evalPrograms.map((p) => {
      const f7 = computeF7(p, conf);
      const a8 = data.f8.filter((r) => r.program === p.kebutuhan).map(computeF8Avg).filter((v) => v > 0);
      const a9 = data.f9.filter((r) => r.program === p.kebutuhan).map(computeF9Avg).filter((v) => v > 0);
      const avg = (arr: number[]) => (arr.length ? (arr.reduce((x, y) => x + y, 0) / arr.length).toFixed(2) : '–');
      return [
        p.kebutuhan,
        f7 ? f7.status : 'Belum dinilai',
        f7 ? `${Math.round(f7.rasioPeserta * 100)}%` : '–',
        f7 ? `${Math.round(f7.rasioJp * 100)}%` : '–',
        f7 ? `${Math.round(f7.rasioAnggaran * 100)}%` : '–',
        avg(a8),
        a9.length,
        avg(a9),
        p.rek || '',
      ];
    });

  return (
    <div>
      <PageHeader
        title="Evaluasi Pengembangan Kompetensi"
        subtitle="F7 kesesuaian rencana, F8 desain pembelajaran, F9 dampak pasca-program, dan rekap revisi HCDP"
        actions={
          <>
            {tab === 'f8' && isAdmin && (
              <button type="button" onClick={openAddF8} className={btnPrimary}>
                <Plus className="w-4 h-4" />
                Tambah penilaian F8
              </button>
            )}
            {tab === 'f9' && isAdmin && (
              <button type="button" onClick={openAddF9} className={btnPrimary}>
                <Plus className="w-4 h-4" />
                Tambah evaluasi F9
              </button>
            )}
            {tab === 'rk' && (
              <ActionMenu
                label="Ekspor Rekap"
                items={[
                  {
                    label: 'Ekspor CSV',
                    icon: <Download className="w-4 h-4" />,
                    onClick: () => exportCsvFile('rekap-evaluasi.csv', rekapHeads, rekapRows()),
                  },
                  {
                    label: 'Ekspor Excel (.xlsx)',
                    icon: <Download className="w-4 h-4" />,
                    onClick: () => exportXlsxFile('rekap-evaluasi.xlsx', 'Rekap Evaluasi', rekapHeads, rekapRows()),
                  },
                ]}
              />
            )}
          </>
        }
      />

      <TabStrip
        active={tab}
        onChange={setTab}
        tabs={[
          { id: 'f7', label: 'F7 Kesesuaian rencana' },
          { id: 'f8', label: `F8 Desain pembelajaran · ${data.f8.length}` },
          { id: 'f9', label: `F9 Pasca-program · ${data.f9.length}` },
          { id: 'rk', label: 'Rekap evaluasi' },
        ]}
      />

      {tab === 'f7' && (
        <>
          <NoticeBox tone="info">
            Status F7: <strong>Sesuai</strong> bila rasio peserta & JP ≥{Math.round(conf.ambangF7Sesuai * 100)}%, rasio anggaran ≤{Math.round(conf.batasAnggaranF7 * 100)}%, waktu dan metode sesuai; <strong>Tidak sesuai</strong> bila peserta atau JP &lt;{Math.round(conf.ambangF7Tidak * 100)}%; selain itu <strong>Sebagian</strong> (parameter usulan Tim BKPSDM).
          </NoticeBox>
          <CardPanel>
            {evalPrograms.length > 0 ? (
              <>
                <div className="md:hidden divide-y divide-slate-200 -mx-4">
                  {evalPrograms.map((p) => {
                    const e = computeF7(p, conf);
                    return (
                      <div key={p.id} className="px-4 py-4 space-y-2.5 tabular-nums">
                        <div className="flex items-start justify-between gap-2">
                          <div className="font-semibold text-sm text-slate-900">{p.kebutuhan}</div>
                          <StatusTag label={e ? e.status : 'Belum dinilai'} />
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-slate-50 rounded-lg p-2.5 text-xs">
                          <div>
                            <div className="text-slate-500">Peserta</div>
                            <div className="font-semibold text-slate-900 mt-0.5">
                              {e ? `${p.realPeserta} / ${p.p1}` : `0 / ${p.p1}`}
                            </div>
                          </div>
                          <div>
                            <div className="text-slate-500">% Peserta</div>
                            <div className="font-semibold text-slate-900 mt-0.5">
                              {e ? `${Math.round(e.rasioPeserta * 100)}%` : '–'}
                            </div>
                          </div>
                          <div>
                            <div className="text-slate-500">% JP</div>
                            <div className="font-semibold text-slate-900 mt-0.5">
                              {e ? `${Math.round(e.rasioJp * 100)}%` : '–'}
                            </div>
                          </div>
                          <div>
                            <div className="text-slate-500">% Anggaran</div>
                            <div className="font-semibold text-slate-900 mt-0.5">
                              {e ? `${Math.round(e.rasioAnggaran * 100)}%` : '–'}
                            </div>
                          </div>
                        </div>
                        {p.kendala && (
                          <p className="text-xs text-slate-600 leading-relaxed">
                            <span className="font-semibold text-slate-700">Kendala: </span>
                            {p.kendala}
                          </p>
                        )}
                        {isAdmin && (
                          <div className="pt-0.5">
                            <button type="button" onClick={() => openF7(p)} className={`${btnAltSm} w-full`}>
                              Isi evaluasi
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
                <div className="hidden md:block">
                  <TableScroll>
                    <table className="w-full min-w-[760px] text-sm text-left tabular-nums">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                          <th className="py-2.5 px-3">Program</th>
                          <th className="py-2.5 px-3 text-right">Peserta Rencana</th>
                          <th className="py-2.5 px-3 text-right">Realisasi</th>
                          <th className="py-2.5 px-3 text-right">% Peserta</th>
                          <th className="py-2.5 px-3 text-right">% JP</th>
                          <th className="py-2.5 px-3 text-right">% Anggaran</th>
                          <th className="py-2.5 px-3">Status</th>
                          <th className="py-2.5 px-3">Kendala</th>
                          {isAdmin && <th className="py-2.5 px-3 text-right">Aksi</th>}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {evalPrograms.map((p) => {
                          const e = computeF7(p, conf);
                          return (
                            <tr key={p.id} className="hover:bg-slate-50">
                              <td className="py-2.5 px-3 font-semibold text-slate-900">{p.kebutuhan}</td>
                              <td className="py-2.5 px-3 text-right">{p.p1}</td>
                              <td className="py-2.5 px-3 text-right">{e ? p.realPeserta : '–'}</td>
                              <td className="py-2.5 px-3 text-right">{e ? `${Math.round(e.rasioPeserta * 100)}%` : '–'}</td>
                              <td className="py-2.5 px-3 text-right">{e ? `${Math.round(e.rasioJp * 100)}%` : '–'}</td>
                              <td className="py-2.5 px-3 text-right">{e ? `${Math.round(e.rasioAnggaran * 100)}%` : '–'}</td>
                              <td className="py-2.5 px-3">
                                <StatusTag label={e ? e.status : 'Belum dinilai'} />
                              </td>
                              <td className="py-2.5 px-3 text-slate-600 text-xs">{p.kendala || '–'}</td>
                              {isAdmin && (
                                <td className="py-2.5 px-3 text-right">
                                  <button type="button" onClick={() => openF7(p)} className={btnAltSm}>
                                    Isi evaluasi
                                  </button>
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
              <EmptyState title="Belum ada program ditetapkan untuk dievaluasi" />
            )}
          </CardPanel>
        </>
      )}

      {tab === 'f8' && (
        <>
          <CardPanel title="Rata-rata Penilaian Desain per Program (Skala 1–4)">
            {f8ProgramBars.length > 0 ? (
              <HorizontalBars items={f8ProgramBars} formatValue={(v) => v.toFixed(2)} />
            ) : (
              <EmptyState title="Belum ada penilaian F8" />
            )}
          </CardPanel>
          <CardPanel title="Daftar Penilaian F8">
            {data.f8.length > 0 ? (
              <>
                <div className="md:hidden divide-y divide-slate-200 -mx-4">
                  {data.f8.map((r) => {
                    const avg = computeF8Avg(r);
                    const kat = avg >= conf.ambangF8Baik ? 'Baik' : 'Perlu perbaikan';
                    return (
                      <div key={r.id} className="px-4 py-4 space-y-2.5 tabular-nums">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="font-semibold text-sm text-slate-900">{r.program}</div>
                            <div className="text-xs text-slate-500 mt-0.5">
                              {r.tanggal || '–'} · Penilai: {r.penilai}
                            </div>
                          </div>
                          <StatusTag label={kat} tone={kat === 'Baik' ? 'ok' : 'warn'} />
                        </div>
                        <div className="flex items-center justify-between bg-slate-50 rounded-lg px-3 py-2 text-xs">
                          <span className="text-slate-500">Rata-rata skor desain</span>
                          <span className="font-bold text-slate-900 text-sm">{avg.toFixed(2)} / 4</span>
                        </div>
                        {r.saran && (
                          <p className="text-xs text-slate-600 leading-relaxed">
                            <span className="font-semibold text-slate-700">Saran: </span>
                            {r.saran}
                          </p>
                        )}
                        {isAdmin && (
                          <div className="flex items-center gap-2 pt-0.5">
                            <button type="button" onClick={() => openEditF8(r)} className={`${btnAltSm} flex-1`}>
                              Ubah
                            </button>
                            <button type="button" onClick={() => setDeletingF8(r)} className={`${btnDangerSm} flex-1`}>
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
                    <table className="w-full min-w-[640px] text-sm text-left tabular-nums">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                          <th className="py-2.5 px-3">Program</th>
                          <th className="py-2.5 px-3">Tanggal</th>
                          <th className="py-2.5 px-3">Penilai</th>
                          <th className="py-2.5 px-3 text-right">Rata-rata</th>
                          <th className="py-2.5 px-3">Kategori</th>
                          <th className="py-2.5 px-3">Saran</th>
                          {isAdmin && <th className="py-2.5 px-3 text-right">Aksi</th>}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {data.f8.map((r) => {
                          const avg = computeF8Avg(r);
                          const kat = avg >= conf.ambangF8Baik ? 'Baik' : 'Perlu perbaikan';
                          return (
                            <tr key={r.id} className="hover:bg-slate-50">
                              <td className="py-2.5 px-3 font-semibold text-slate-900">{r.program}</td>
                              <td className="py-2.5 px-3 whitespace-nowrap">{r.tanggal}</td>
                              <td className="py-2.5 px-3">{r.penilai}</td>
                              <td className="py-2.5 px-3 text-right font-semibold">{avg.toFixed(2)}</td>
                              <td className="py-2.5 px-3">
                                <StatusTag label={kat} tone={kat === 'Baik' ? 'ok' : 'warn'} />
                              </td>
                              <td className="py-2.5 px-3 text-slate-600 text-xs">{r.saran || '–'}</td>
                              {isAdmin && (
                                <td className="py-2.5 px-3 text-right">
                                  <div className="inline-flex items-center gap-1.5">
                                    <button type="button" onClick={() => openEditF8(r)} className={btnAltSm}>
                                      Ubah
                                    </button>
                                    <button type="button" onClick={() => setDeletingF8(r)} className={btnDangerSm}>
                                      Hapus
                                    </button>
                                  </div>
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
              <EmptyState
                title="Belum ada penilaian desain F8"
                action={
                  isAdmin ? (
                    <button type="button" onClick={openAddF8} className={btnPrimary}>
                      <Plus className="w-4 h-4" />
                      Tambah penilaian F8
                    </button>
                  ) : undefined
                }
              />
            )}
          </CardPanel>
        </>
      )}

      {tab === 'f9' && (
        <CardPanel title="Evaluasi Dampak Pasca-Program (F9)">
          {data.f9.length > 0 ? (
            <>
              <div className="md:hidden divide-y divide-slate-200 -mx-4">
                {data.f9.map((r) => {
                  const avg = computeF9Avg(r);
                  const kat =
                    avg >= conf.ambangF9Tinggi ? 'Tinggi' : avg >= conf.ambangF9Sedang ? 'Sedang' : 'Rendah';
                  const tone = kat === 'Tinggi' ? 'ok' : kat === 'Sedang' ? 'warn' : 'bad';
                  return (
                    <div key={r.id} className="px-4 py-4 space-y-2.5 tabular-nums">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-semibold text-sm text-slate-900">{r.nama}</div>
                          <div className="text-xs text-slate-500">{r.opd}</div>
                        </div>
                        <StatusTag label={`Dampak ${kat}`} tone={tone} />
                      </div>
                      <div className="text-xs text-slate-700">
                        <span className="font-semibold text-slate-900">{r.program}</span>
                        <span className="text-slate-500"> · {r.model} · Atasan: {r.persepsi}</span>
                      </div>
                      <div className="grid grid-cols-5 gap-1.5 bg-slate-50 rounded-lg p-2.5 text-center text-xs">
                        <div>
                          <div className="text-slate-500">L1</div>
                          <div className="font-semibold text-slate-900">{r.l1}</div>
                        </div>
                        <div>
                          <div className="text-slate-500">L2</div>
                          <div className="font-semibold text-slate-900">{r.l2}</div>
                        </div>
                        <div>
                          <div className="text-slate-500">L3</div>
                          <div className="font-semibold text-slate-900">{r.l3}</div>
                        </div>
                        <div>
                          <div className="text-slate-500">L4</div>
                          <div className="font-semibold text-slate-900">{r.l4}</div>
                        </div>
                        <div>
                          <div className="text-slate-500">Rata</div>
                          <div className="font-bold text-blue-900">{avg.toFixed(2)}</div>
                        </div>
                      </div>
                      {isAdmin && (
                        <div className="flex items-center gap-2 pt-0.5">
                          <button type="button" onClick={() => openEditF9(r)} className={`${btnAltSm} flex-1`}>
                            Ubah
                          </button>
                          <button type="button" onClick={() => setDeletingF9(r)} className={`${btnDangerSm} flex-1`}>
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
                  <table className="w-full min-w-[820px] text-sm text-left tabular-nums">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                        <th className="py-2.5 px-3">Pegawai</th>
                        <th className="py-2.5 px-3">Program</th>
                        <th className="py-2.5 px-3">Model</th>
                        <th className="py-2.5 px-3 text-right">L1</th>
                        <th className="py-2.5 px-3 text-right">L2</th>
                        <th className="py-2.5 px-3 text-right">L3</th>
                        <th className="py-2.5 px-3 text-right">L4</th>
                        <th className="py-2.5 px-3 text-right">Rata-rata</th>
                        <th className="py-2.5 px-3">Dampak</th>
                        <th className="py-2.5 px-3">Persepsi Atasan</th>
                        {isAdmin && <th className="py-2.5 px-3 text-right">Aksi</th>}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {data.f9.map((r) => {
                        const avg = computeF9Avg(r);
                        const kat =
                          avg >= conf.ambangF9Tinggi ? 'Tinggi' : avg >= conf.ambangF9Sedang ? 'Sedang' : 'Rendah';
                        const tone = kat === 'Tinggi' ? 'ok' : kat === 'Sedang' ? 'warn' : 'bad';
                        return (
                          <tr key={r.id} className="hover:bg-slate-50">
                            <td className="py-2.5 px-3 font-semibold text-slate-900">
                              {r.nama}
                              <div className="text-xs font-normal text-slate-500">{r.opd}</div>
                            </td>
                            <td className="py-2.5 px-3 text-slate-900">{r.program}</td>
                            <td className="py-2.5 px-3">{r.model}</td>
                            <td className="py-2.5 px-3 text-right">{r.l1}</td>
                            <td className="py-2.5 px-3 text-right">{r.l2}</td>
                            <td className="py-2.5 px-3 text-right">{r.l3}</td>
                            <td className="py-2.5 px-3 text-right">{r.l4}</td>
                            <td className="py-2.5 px-3 text-right font-semibold">{avg.toFixed(2)}</td>
                            <td className="py-2.5 px-3">
                              <StatusTag label={kat} tone={tone} />
                            </td>
                            <td className="py-2.5 px-3">{r.persepsi}</td>
                            {isAdmin && (
                              <td className="py-2.5 px-3 text-right">
                                <div className="inline-flex items-center gap-1.5">
                                  <button type="button" onClick={() => openEditF9(r)} className={btnAltSm}>
                                    Ubah
                                  </button>
                                  <button type="button" onClick={() => setDeletingF9(r)} className={btnDangerSm}>
                                    Hapus
                                  </button>
                                </div>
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
            <EmptyState
              title="Belum ada evaluasi dampak F9"
              action={
                isAdmin ? (
                  <button type="button" onClick={openAddF9} className={btnPrimary}>
                    <Plus className="w-4 h-4" />
                    Tambah evaluasi F9
                  </button>
                ) : undefined
              }
            />
          )}
        </CardPanel>
      )}

      {tab === 'rk' && (
        <>
          <CardPanel title="Rekap Evaluasi per Program">
            {evalPrograms.length > 0 ? (
              <>
                <div className="md:hidden divide-y divide-slate-200 -mx-4">
                  {evalPrograms.map((p) => {
                    const e = computeF7(p, conf);
                    const a8 = data.f8
                      .filter((r) => r.program === p.kebutuhan)
                      .map(computeF8Avg)
                      .filter((v) => v > 0);
                    const a9 = data.f9
                      .filter((r) => r.program === p.kebutuhan)
                      .map(computeF9Avg)
                      .filter((v) => v > 0);
                    const avgStr = (arr: number[]) =>
                      arr.length ? (arr.reduce((x, y) => x + y, 0) / arr.length).toFixed(2) : '–';
                    return (
                      <div key={p.id} className="px-4 py-4 space-y-2.5 tabular-nums">
                        <div className="flex items-start justify-between gap-2">
                          <div className="font-semibold text-sm text-slate-900">{p.kebutuhan}</div>
                          <StatusTag label={e ? e.status : 'Belum dinilai'} />
                        </div>
                        <div className="grid grid-cols-3 gap-2 bg-slate-50 rounded-lg p-2.5 text-xs">
                          <div>
                            <div className="text-slate-500">F7 Peserta / JP</div>
                            <div className="font-semibold text-slate-900 mt-0.5">
                              {e ? `${Math.round(e.rasioPeserta * 100)}% / ${Math.round(e.rasioJp * 100)}%` : '–'}
                            </div>
                          </div>
                          <div>
                            <div className="text-slate-500">F7 Anggaran</div>
                            <div className="font-semibold text-slate-900 mt-0.5">
                              {e ? `${Math.round(e.rasioAnggaran * 100)}%` : '–'}
                            </div>
                          </div>
                          <div>
                            <div className="text-slate-500">F8 / F9</div>
                            <div className="font-semibold text-slate-900 mt-0.5">
                              {avgStr(a8)} / {avgStr(a9)} ({a9.length})
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className="hidden md:block">
                  <TableScroll>
                    <table className="w-full min-w-[720px] text-sm text-left tabular-nums">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                          <th className="py-2.5 px-3">Program</th>
                          <th className="py-2.5 px-3">Status F7</th>
                          <th className="py-2.5 px-3 text-right">% Peserta</th>
                          <th className="py-2.5 px-3 text-right">% JP</th>
                          <th className="py-2.5 px-3 text-right">% Anggaran</th>
                          <th className="py-2.5 px-3 text-right">F8 Rata-rata</th>
                          <th className="py-2.5 px-3 text-right">F9 Responden</th>
                          <th className="py-2.5 px-3 text-right">F9 Rata-rata</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {evalPrograms.map((p) => {
                          const e = computeF7(p, conf);
                          const a8 = data.f8
                            .filter((r) => r.program === p.kebutuhan)
                            .map(computeF8Avg)
                            .filter((v) => v > 0);
                          const a9 = data.f9
                            .filter((r) => r.program === p.kebutuhan)
                            .map(computeF9Avg)
                            .filter((v) => v > 0);
                          const avgStr = (arr: number[]) =>
                            arr.length ? (arr.reduce((x, y) => x + y, 0) / arr.length).toFixed(2) : '–';
                          return (
                            <tr key={p.id}>
                              <td className="py-2.5 px-3 font-semibold text-slate-900">{p.kebutuhan}</td>
                              <td className="py-2.5 px-3">
                                <StatusTag label={e ? e.status : 'Belum dinilai'} />
                              </td>
                              <td className="py-2.5 px-3 text-right">
                                {e ? `${Math.round(e.rasioPeserta * 100)}%` : '–'}
                              </td>
                              <td className="py-2.5 px-3 text-right">
                                {e ? `${Math.round(e.rasioJp * 100)}%` : '–'}
                              </td>
                              <td className="py-2.5 px-3 text-right">
                                {e ? `${Math.round(e.rasioAnggaran * 100)}%` : '–'}
                              </td>
                              <td className="py-2.5 px-3 text-right font-semibold">{avgStr(a8)}</td>
                              <td className="py-2.5 px-3 text-right">{a9.length}</td>
                              <td className="py-2.5 px-3 text-right font-semibold">{avgStr(a9)}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </TableScroll>
                </div>
              </>
            ) : (
              <EmptyState title="Belum ada program untuk direkap" />
            )}
          </CardPanel>

          <CardPanel title="Rekomendasi Perbaikan dan Revisi HCDP">
            {evalPrograms.some((p) => p.rek) ? (
              <>
                <div className="md:hidden divide-y divide-slate-200 -mx-4">
                  {evalPrograms
                    .filter((p) => p.rek)
                    .map((p) => (
                      <div key={p.id} className="px-4 py-3.5 space-y-1.5 text-sm">
                        <div className="font-semibold text-slate-900">{p.kebutuhan}</div>
                        <p className="text-xs text-slate-800 leading-relaxed">{p.rek}</p>
                        {p.kendala && (
                          <p className="text-xs text-slate-500">
                            <span className="font-medium">Kendala: </span>
                            {p.kendala}
                          </p>
                        )}
                      </div>
                    ))}
                </div>
                <div className="hidden md:block">
                  <TableScroll>
                    <table className="w-full min-w-[540px] text-sm text-left">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                          <th className="py-2 px-3">Program</th>
                          <th className="py-2 px-3">Rekomendasi</th>
                          <th className="py-2 px-3">Kendala</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {evalPrograms
                          .filter((p) => p.rek)
                          .map((p) => (
                            <tr key={p.id}>
                              <td className="py-2 px-3 font-semibold text-slate-900">{p.kebutuhan}</td>
                              <td className="py-2 px-3 text-slate-800">{p.rek}</td>
                              <td className="py-2 px-3 text-slate-600">{p.kendala || '–'}</td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </TableScroll>
                </div>
              </>
            ) : (
              <EmptyState title="Belum ada rekomendasi tercatat" />
            )}
          </CardPanel>
        </>
      )}

      {/* Modal F7 */}
      <ModalDialog
        open={Boolean(f7Target)}
        title={`Evaluasi F7: ${f7Target?.kebutuhan || ''}`}
        onClose={() => setF7Target(null)}
        maxWidth="max-w-xl"
      >
        <form onSubmit={saveF7} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label htmlFor="f7-rp" className="block text-xs font-semibold text-slate-700 mb-1">
              Peserta realisasi (tahun 1) *
            </label>
            <input
              id="f7-rp"
              type="number"
              min="0"
              required
              value={f7Form.realPeserta}
              onChange={(e) => setF7Form({ ...f7Form, realPeserta: Number(e.target.value) || 0 })}
              className={inputCls}
            />
          </div>
          <div>
            <label htmlFor="f7-jpr" className="block text-xs font-semibold text-slate-700 mb-1">
              JP rencana
            </label>
            <input
              id="f7-jpr"
              type="number"
              min="0"
              value={f7Form.jpRencana}
              onChange={(e) => setF7Form({ ...f7Form, jpRencana: Number(e.target.value) || 0 })}
              className={inputCls}
            />
          </div>
          <div>
            <label htmlFor="f7-jpl" className="block text-xs font-semibold text-slate-700 mb-1">
              JP realisasi
            </label>
            <input
              id="f7-jpl"
              type="number"
              min="0"
              value={f7Form.jpReal}
              onChange={(e) => setF7Form({ ...f7Form, jpReal: Number(e.target.value) || 0 })}
              className={inputCls}
            />
          </div>
          <div>
            <label htmlFor="f7-ar" className="block text-xs font-semibold text-slate-700 mb-1">
              Anggaran rencana (Rp)
            </label>
            <input
              id="f7-ar"
              type="number"
              min="0"
              value={f7Form.angRencana}
              onChange={(e) => setF7Form({ ...f7Form, angRencana: Number(e.target.value) || 0 })}
              className={inputCls}
            />
          </div>
          <div>
            <label htmlFor="f7-al" className="block text-xs font-semibold text-slate-700 mb-1">
              Anggaran realisasi (Rp)
            </label>
            <input
              id="f7-al"
              type="number"
              min="0"
              value={f7Form.angReal}
              onChange={(e) => setF7Form({ ...f7Form, angReal: Number(e.target.value) || 0 })}
              className={inputCls}
            />
          </div>
          <div>
            <label htmlFor="f7-w" className="block text-xs font-semibold text-slate-700 mb-1">
              Waktu sesuai?
            </label>
            <select
              id="f7-w"
              value={f7Form.waktuOk}
              onChange={(e) => setF7Form({ ...f7Form, waktuOk: e.target.value as 'Ya' | 'Tidak' })}
              className={selectCls}
            >
              <option value="Ya">Ya</option>
              <option value="Tidak">Tidak</option>
            </select>
          </div>
          <div>
            <label htmlFor="f7-m" className="block text-xs font-semibold text-slate-700 mb-1">
              Metode sesuai?
            </label>
            <select
              id="f7-m"
              value={f7Form.metodeOk}
              onChange={(e) => setF7Form({ ...f7Form, metodeOk: e.target.value as 'Ya' | 'Tidak' })}
              className={selectCls}
            >
              <option value="Ya">Ya</option>
              <option value="Tidak">Tidak</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="f7-ken" className="block text-xs font-semibold text-slate-700 mb-1">
              Kendala
            </label>
            <textarea
              id="f7-ken"
              rows={2}
              value={f7Form.kendala}
              onChange={(e) => setF7Form({ ...f7Form, kendala: e.target.value })}
              className={textareaCls}
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="f7-rek" className="block text-xs font-semibold text-slate-700 mb-1">
              Rekomendasi / revisi HCDP
            </label>
            <textarea
              id="f7-rek"
              rows={2}
              value={f7Form.rek}
              onChange={(e) => setF7Form({ ...f7Form, rek: e.target.value })}
              className={textareaCls}
            />
          </div>
          <div className="sm:col-span-2 flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2">
            <button type="button" onClick={() => setF7Target(null)} className={btnSecondary}>
              Batal
            </button>
            <button type="submit" disabled={busy} className={btnPrimary}>
              {busy ? 'Menyimpan...' : 'Simpan'}
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Modal F8 */}
      <ModalDialog
        open={f8Open}
        title={editingF8 ? 'Ubah Penilaian F8' : 'Tambah Penilaian Desain (F8)'}
        onClose={() => setF8Open(false)}
      >
        <form onSubmit={saveF8} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div className="sm:col-span-2">
            <label htmlFor="f8-prog" className="block text-xs font-semibold text-slate-700 mb-1">
              Program *
            </label>
            <select
              id="f8-prog"
              required
              value={f8Form.program}
              onChange={(e) => setF8Form({ ...f8Form, program: e.target.value })}
              className={selectCls}
            >
              <option value="">Pilih program</option>
              {data.program.map((p) => (
                <option key={p.id} value={p.kebutuhan}>
                  {p.kebutuhan}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="f8-tgl" className="block text-xs font-semibold text-slate-700 mb-1">
              Tanggal
            </label>
            <input
              id="f8-tgl"
              type="date"
              value={f8Form.tanggal}
              onChange={(e) => setF8Form({ ...f8Form, tanggal: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label htmlFor="f8-pen" className="block text-xs font-semibold text-slate-700 mb-1">
              Penilai
            </label>
            <select
              id="f8-pen"
              value={f8Form.penilai}
              onChange={(e) => setF8Form({ ...f8Form, penilai: e.target.value })}
              className={selectCls}
            >
              {['Peserta', 'Penyelenggara', 'Atasan'].map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
          {[
            ['a1', 'a1 Kejelasan tujuan (1–4)'],
            ['a2', 'a2 Relevansi materi (1–4)'],
            ['a3', 'a3 Kesesuaian metode (1–4)'],
            ['a4', 'a4 Narasumber (1–4)'],
            ['a5', 'a5 Sarana dan waktu (1–4)'],
            ['a6', 'a6 Dukungan penerapan (1–4)'],
          ].map(([k, label]) => (
            <div key={k}>
              <label htmlFor={`f8-${k}`} className="block text-xs font-semibold text-slate-700 mb-1">
                {label}
              </label>
              <select
                id={`f8-${k}`}
                value={f8Form[k as 'a1' | 'a2' | 'a3' | 'a4' | 'a5' | 'a6']}
                onChange={(e) => setF8Form({ ...f8Form, [k]: e.target.value })}
                className={selectCls}
              >
                {['1', '2', '3', '4'].map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
          ))}
          <div className="sm:col-span-2">
            <label htmlFor="f8-sar" className="block text-xs font-semibold text-slate-700 mb-1">
              Saran perbaikan
            </label>
            <textarea
              id="f8-sar"
              rows={2}
              value={f8Form.saran}
              onChange={(e) => setF8Form({ ...f8Form, saran: e.target.value })}
              className={textareaCls}
            />
          </div>
          <div className="sm:col-span-2 flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2">
            <button type="button" onClick={() => setF8Open(false)} className={btnSecondary}>
              Batal
            </button>
            <button type="submit" disabled={busy} className={btnPrimary}>
              {busy ? 'Menyimpan...' : 'Simpan'}
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Modal F9 */}
      <ModalDialog
        open={f9Open}
        title={editingF9 ? 'Ubah Evaluasi F9' : 'Tambah Evaluasi Dampak (F9)'}
        onClose={() => setF9Open(false)}
      >
        <form onSubmit={saveF9} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div className="sm:col-span-2 space-y-2">
            <label htmlFor="f9-peg" className="block text-xs font-semibold text-slate-700">
              Pegawai *
            </label>
            <input
              type="search"
              value={pegSearchF9}
              onChange={(e) => setPegSearchF9(e.target.value)}
              placeholder="Cari nama atau NIP pegawai..."
              className={inputCls}
              aria-label="Cari pegawai untuk evaluasi F9"
            />
            <select
              id="f9-peg"
              required
              value={f9Form.pegawaiId}
              onChange={(e) => setF9Form({ ...f9Form, pegawaiId: e.target.value })}
              className={selectCls}
            >
              <option value="">Pilih pegawai</option>
              {editingF9 && !pegChoicesF9.some((p) => p.id === editingF9.pegawaiId) && (
                <option value={editingF9.pegawaiId}>
                  {editingF9.nama} – {editingF9.opd}
                </option>
              )}
              {pegChoicesF9.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nama} ({p.nip}) – {p.opd}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="f9-prog" className="block text-xs font-semibold text-slate-700 mb-1">
              Program *
            </label>
            <select
              id="f9-prog"
              required
              value={f9Form.program}
              onChange={(e) => setF9Form({ ...f9Form, program: e.target.value })}
              className={selectCls}
            >
              <option value="">Pilih program</option>
              {data.program.map((p) => (
                <option key={p.id} value={p.kebutuhan}>
                  {p.kebutuhan}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="f9-mod" className="block text-xs font-semibold text-slate-700 mb-1">
              Model evaluasi
            </label>
            <select
              id="f9-mod"
              value={f9Form.model}
              onChange={(e) => setF9Form({ ...f9Form, model: e.target.value })}
              className={selectCls}
            >
              {['Kirkpatrick', 'RoTI', 'CIPPO'].map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>
          {[
            ['l1', 'L1 Reaksi (1–4)'],
            ['l2', 'L2 Pembelajaran (1–4)'],
            ['l3', 'L3 Perilaku (1–4)'],
            ['l4', 'L4 Hasil (1–4)'],
          ].map(([k, label]) => (
            <div key={k}>
              <label htmlFor={`f9-${k}`} className="block text-xs font-semibold text-slate-700 mb-1">
                {label}
              </label>
              <select
                id={`f9-${k}`}
                value={f9Form[k as 'l1' | 'l2' | 'l3' | 'l4']}
                onChange={(e) => setF9Form({ ...f9Form, [k]: e.target.value })}
                className={selectCls}
              >
                {['1', '2', '3', '4'].map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
          ))}
          <div className="sm:col-span-2">
            <label htmlFor="f9-buk" className="block text-xs font-semibold text-slate-700 mb-1">
              Bukti perubahan (SKP / kinerja)
            </label>
            <input
              id="f9-buk"
              type="text"
              value={f9Form.bukti}
              onChange={(e) => setF9Form({ ...f9Form, bukti: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label htmlFor="f9-per" className="block text-xs font-semibold text-slate-700 mb-1">
              Persepsi atasan
            </label>
            <select
              id="f9-per"
              value={f9Form.persepsi}
              onChange={(e) => setF9Form({ ...f9Form, persepsi: e.target.value })}
              className={selectCls}
            >
              {['Meningkat', 'Tetap', 'Menurun'].map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="f9-tin" className="block text-xs font-semibold text-slate-700 mb-1">
              Tindak lanjut
            </label>
            <input
              id="f9-tin"
              type="text"
              value={f9Form.tindak}
              onChange={(e) => setF9Form({ ...f9Form, tindak: e.target.value })}
              className={inputCls}
            />
          </div>
          <div className="sm:col-span-2 flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2">
            <button type="button" onClick={() => setF9Open(false)} className={btnSecondary}>
              Batal
            </button>
            <button type="submit" disabled={busy} className={btnPrimary}>
              {busy ? 'Menyimpan...' : 'Simpan'}
            </button>
          </div>
        </form>
      </ModalDialog>

      <ConfirmModal
        open={Boolean(deletingF8)}
        title="Hapus Penilaian F8?"
        message={`Hapus penilaian F8 untuk program "${deletingF8?.program}"?`}
        busy={busy}
        onCancel={() => setDeletingF8(null)}
        onConfirm={async () => {
          if (!deletingF8) return;
          setBusy(true);
          try {
            await onDeleteF8(deletingF8.id);
            setDeletingF8(null);
            onNotify('Penilaian F8 dihapus.');
          } finally {
            setBusy(false);
          }
        }}
      />

      <ConfirmModal
        open={Boolean(deletingF9)}
        title="Hapus Evaluasi F9?"
        message={`Hapus evaluasi F9 milik ${deletingF9?.nama}?`}
        busy={busy}
        onCancel={() => setDeletingF9(null)}
        onConfirm={async () => {
          if (!deletingF9) return;
          setBusy(true);
          try {
            await onDeleteF9(deletingF9.id);
            setDeletingF9(null);
            onNotify('Evaluasi F9 dihapus.');
          } finally {
            setBusy(false);
          }
        }}
      />
    </div>
  );
}
