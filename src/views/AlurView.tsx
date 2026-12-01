import React, { useMemo, useState } from 'react';
import { CalendarPlus, Download, Plus } from 'lucide-react';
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
import type { ScopedDataset, TimItem, TugasItem } from '../types/simKompetensi.js';
import {
  computeJadwalMundur,
  computeTujuhLangkah,
  DASAR_HUKUM_LIST,
  formatTanggalId,
  mergeConf,
  toIsoDate,
} from '../utils/calculations.js';
import { exportCsvFile, exportXlsxFile } from '../utils/excelImportExport.js';

export function AlurView({
  data,
  onSaveConf,
  onCreateTugas,
  onUpdateTugas,
  onDeleteTugas,
  onCreateTim,
  onUpdateTim,
  onDeleteTim,
  onSeedStandardTugas,
  onNotify,
}: {
  data: ScopedDataset;
  onSaveConf: (partial: Record<string, unknown>) => Promise<void>;
  onCreateTugas: (item: Partial<TugasItem>) => Promise<void>;
  onUpdateTugas: (id: string, item: Partial<TugasItem>) => Promise<void>;
  onDeleteTugas: (id: string) => Promise<void>;
  onCreateTim: (item: Partial<TimItem>) => Promise<void>;
  onUpdateTim: (id: string, item: Partial<TimItem>) => Promise<void>;
  onDeleteTim: (id: string) => Promise<void>;
  onSeedStandardTugas: () => Promise<void>;
  onNotify: (msg: string) => void;
}) {
  const role = data.me.role;
  const isAdmin = role === 'admin';
  const conf = mergeConf(data.conf[0]);

  const [targetSK, setTargetSK] = useState(conf.targetSK);
  const [libur, setLibur] = useState(conf.libur);
  const [busy, setBusy] = useState(false);

  // Tugas modal
  const [tugasOpen, setTugasOpen] = useState(false);
  const [editingTugas, setEditingTugas] = useState<TugasItem | null>(null);
  const [deletingTugas, setDeletingTugas] = useState<TugasItem | null>(null);
  const [tugasForm, setTugasForm] = useState({
    urut: 1,
    nama: '',
    pic: '',
    durasi: 5,
    status: 'Belum mulai',
    keluaran: '',
    catatan: '',
  });

  // Tim modal
  const [timOpen, setTimOpen] = useState(false);
  const [editingTim, setEditingTim] = useState<TimItem | null>(null);
  const [deletingTim, setDeletingTim] = useState<TimItem | null>(null);
  const [timForm, setTimForm] = useState({
    nama: '',
    jabatan: '',
    peran: 'Anggota',
    tugas: '',
    kontak: '',
  });

  const jadwal = useMemo(() => computeJadwalMundur(data.tugas, conf), [data.tugas, conf]);

  const tujuhLangkah = useMemo(
    () =>
      computeTujuhLangkah({
        tim: data.tim,
        opd: data.opd,
        pegawai: data.pegawai,
        profil: data.profil,
        program: data.program,
        dok: data.dok,
        idp: data.idp,
        f8: data.f8,
        f9: data.f9,
        conf,
        pegawaiTotal: data.pegawaiTotal ?? data.aggregate.pegawaiTotal,
        profilTotal: data.profilTotal ?? data.profil.length,
        idpTotal: data.idpTotal ?? data.aggregate.idpTotal,
        idpDisetujui: data.aggregate.idpDisetujui,
      }),
    [data, conf]
  );

  const handleSaveJadwalParam = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await onSaveConf({ targetSK, libur });
      onNotify('Target SK dan hari libur disimpan; jadwal kerja mundur dihitung ulang.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal menyimpan parameter jadwal.');
    } finally {
      setBusy(false);
    }
  };

  const openAddTugas = () => {
    setEditingTugas(null);
    setTugasForm({
      urut: data.tugas.length + 1,
      nama: '',
      pic: '',
      durasi: 5,
      status: 'Belum mulai',
      keluaran: '',
      catatan: '',
    });
    setTugasOpen(true);
  };

  const openEditTugas = (t: TugasItem) => {
    setEditingTugas(t);
    setTugasForm({
      urut: t.urut,
      nama: t.nama,
      pic: t.pic,
      durasi: t.durasi,
      status: t.status,
      keluaran: t.keluaran,
      catatan: t.catatan || '',
    });
    setTugasOpen(true);
  };

  const saveTugas = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tugasForm.nama.trim()) {
      onNotify('Nama tahapan wajib diisi.');
      return;
    }
    setBusy(true);
    try {
      if (editingTugas) {
        await onUpdateTugas(editingTugas.id, tugasForm);
        onNotify('Tahapan diperbarui.');
      } else {
        await onCreateTugas(tugasForm);
        onNotify('Tahapan ditambahkan.');
      }
      setTugasOpen(false);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal menyimpan tahapan.');
    } finally {
      setBusy(false);
    }
  };

  const openAddTim = () => {
    setEditingTim(null);
    setTimForm({ nama: '', jabatan: '', peran: 'Anggota', tugas: '', kontak: '' });
    setTimOpen(true);
  };

  const openEditTim = (m: TimItem) => {
    setEditingTim(m);
    setTimForm({
      nama: m.nama,
      jabatan: m.jabatan || '',
      peran: m.peran || '',
      tugas: m.tugas || '',
      kontak: m.kontak || '',
    });
    setTimOpen(true);
  };

  const saveTim = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!timForm.nama.trim()) {
      onNotify('Nama anggota tim wajib diisi.');
      return;
    }
    setBusy(true);
    try {
      if (editingTim) {
        await onUpdateTim(editingTim.id, timForm);
        onNotify('Anggota tim diperbarui.');
      } else {
        await onCreateTim(timForm);
        onNotify('Anggota tim ditambahkan.');
      }
      setTimOpen(false);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal menyimpan anggota tim.');
    } finally {
      setBusy(false);
    }
  };

  const jadwalHeads = ['No', 'Tahapan', 'PIC', 'Durasi (hari kerja)', 'Mulai', 'Selesai', 'Status', 'Keluaran'];
  const jadwalExportRows = () =>
    jadwal.rows.map((r) => [
      r.urut,
      r.nama,
      r.pic,
      r.durasi,
      r.mul ? toIsoDate(r.mul) : '',
      r.sel ? toIsoDate(r.sel) : '',
      r.terlambat ? 'Terlambat' : r.status,
      r.keluaran,
    ]);

  const jadwalMenuItems: ActionMenuItem[] = [
    ...(isAdmin && data.tugas.length === 0
      ? [
          {
            label: 'Buat jadwal standar (12 tahapan)',
            icon: <CalendarPlus className="w-4 h-4" />,
            onClick: onSeedStandardTugas,
          },
        ]
      : []),
    {
      label: 'Ekspor CSV',
      icon: <Download className="w-4 h-4" />,
      onClick: () => exportCsvFile('jadwal-kerja-mundur.csv', jadwalHeads, jadwalExportRows()),
    },
    {
      label: 'Ekspor Excel (.xlsx)',
      icon: <Download className="w-4 h-4" />,
      onClick: () => exportXlsxFile('jadwal-kerja-mundur.xlsx', 'Jadwal Mundur', jadwalHeads, jadwalExportRows()),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Alur dan Jadwal"
        subtitle="Status tujuh langkah penyusunan HCDP, jadwal kerja mundur, tim pelaksana, dan dasar hukum"
      />

      {role !== 'asn' && (
        <CardPanel title="Tujuh Langkah Penyusunan HCDP (Status Otomatis dari Data)">
          <div className="md:hidden divide-y divide-slate-200 -mx-4">
            {tujuhLangkah.steps.map((s) => (
              <div key={s.langkah} className="px-4 py-3.5 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-blue-900 uppercase tracking-wide">{s.langkah}</span>
                  <StatusTag label={s.status} />
                </div>
                <div className="text-sm font-semibold text-slate-900">{s.kegiatan}</div>
                <div className="text-xs text-slate-600 leading-relaxed">{s.ringkasan}</div>
              </div>
            ))}
          </div>

          <div className="hidden md:block">
            <TableScroll>
              <table className="w-full min-w-[540px] text-sm text-left tabular-nums">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="py-2.5 px-3">Langkah</th>
                    <th className="py-2.5 px-3">Kegiatan</th>
                    <th className="py-2.5 px-3">Ringkasan Data</th>
                    <th className="py-2.5 px-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {tujuhLangkah.steps.map((s) => (
                    <tr key={s.langkah}>
                      <td className="py-2.5 px-3 font-semibold text-slate-900 whitespace-nowrap">{s.langkah}</td>
                      <td className="py-2.5 px-3 text-slate-800">{s.kegiatan}</td>
                      <td className="py-2.5 px-3 text-slate-600">{s.ringkasan}</td>
                      <td className="py-2.5 px-3">
                        <StatusTag label={s.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableScroll>
          </div>
        </CardPanel>
      )}

      <CardPanel
        title="Jadwal Kerja Mundur dari Target SK Penetapan HCDP"
        actions={
          <>
            {isAdmin && (
              <button type="button" onClick={openAddTugas} className={btnPrimary}>
                <Plus className="w-4 h-4" />
                Tambah tahapan
              </button>
            )}
            <ActionMenu label="Ekspor & Lainnya" items={jadwalMenuItems} />
          </>
        }
      >
        <form onSubmit={handleSaveJadwalParam} className="grid grid-cols-1 md:grid-cols-[200px_1fr_auto] gap-3 mb-4 items-end">
          <div>
            <label htmlFor="tg-sk" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Target SK Penetapan HCDP
            </label>
            <input
              id="tg-sk"
              type="date"
              disabled={!isAdmin}
              value={targetSK}
              onChange={(e) => setTargetSK(e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label htmlFor="tg-libur" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Hari libur nasional / cuti bersama (YYYY-MM-DD, pisahkan spasi atau koma)
            </label>
            <input
              id="tg-libur"
              type="text"
              disabled={!isAdmin}
              value={libur}
              onChange={(e) => setLibur(e.target.value)}
              placeholder="Contoh: 2027-01-01, 2027-03-11"
              className={`${inputCls} font-mono`}
            />
          </div>
          {isAdmin && (
            <button type="submit" disabled={busy} className={btnPrimary}>
              Simpan & Hitung Ulang
            </button>
          )}
        </form>

        <NoticeBox tone={jadwal.overdueCount > 0 ? 'bad' : 'info'}>
          Tanggal dihitung mundur dalam <strong>hari kerja</strong> (Senin–Jumat, tanpa hari libur di atas). Durasi dan urutan tahapan adalah usulan Tim BKPSDM.
          {jadwal.firstStart && (
            <>
              {' '}
              Rangkaian paling lambat dimulai{' '}
              <strong>{formatTanggalId(jadwal.firstStart)}</strong> (
              {jadwal.diffDaysFromToday !== null
                ? jadwal.diffDaysFromToday >= 0
                  ? `${jadwal.diffDaysFromToday} hari lagi`
                  : `terlambat ${-jadwal.diffDaysFromToday} hari`
                : '–'}
              ).
            </>
          )}
        </NoticeBox>

        {jadwal.rows.length > 0 ? (
          <>
            <div className="md:hidden divide-y divide-slate-200 -mx-4">
              {jadwal.rows.map((r) => (
                <div key={r.id} className="px-4 py-3.5 space-y-2 tabular-nums">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="font-mono text-xs font-bold text-slate-400 mr-1.5">#{r.urut}</span>
                      <span className="font-semibold text-sm text-slate-900">{r.nama}</span>
                    </div>
                    <StatusTag label={r.terlambat ? 'Terlambat' : r.status || 'Belum mulai'} />
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs bg-slate-50 rounded-lg px-3 py-2">
                    <div>
                      <div className="text-slate-500">Mulai</div>
                      <div className="font-medium text-slate-800">{formatTanggalId(r.mul)}</div>
                    </div>
                    <div>
                      <div className="text-slate-500">Selesai ({r.durasi} HK)</div>
                      <div className="font-semibold text-slate-900">{formatTanggalId(r.sel)}</div>
                    </div>
                  </div>
                  <div className="text-xs text-slate-600 space-y-0.5">
                    <div>PIC: <span className="font-medium text-slate-800">{r.pic || '–'}</span></div>
                    {r.keluaran && <div>Keluaran: <span className="text-slate-700">{r.keluaran}</span></div>}
                  </div>
                  {isAdmin && (
                    <div className="flex items-center gap-2 pt-1">
                      <button type="button" onClick={() => openEditTugas(r)} className={`${btnAltSm} flex-1`}>
                        Ubah
                      </button>
                      <button type="button" onClick={() => setDeletingTugas(r)} className={`${btnDangerSm} flex-1`}>
                        Hapus
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="hidden md:block">
              <TableScroll>
                <table className="w-full min-w-[760px] text-sm text-left tabular-nums">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                      <th className="py-2.5 px-3">No</th>
                      <th className="py-2.5 px-3">Tahapan</th>
                      <th className="py-2.5 px-3">PIC</th>
                      <th className="py-2.5 px-3 text-right">Durasi (HK)</th>
                      <th className="py-2.5 px-3">Mulai</th>
                      <th className="py-2.5 px-3">Selesai</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 px-3">Keluaran</th>
                      {isAdmin && <th className="py-2.5 px-3 text-right">Aksi</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {jadwal.rows.map((r) => (
                      <tr key={r.id} className="hover:bg-slate-50">
                        <td className="py-2.5 px-3 font-semibold">{r.urut}</td>
                        <td className="py-2.5 px-3 font-medium text-slate-900">{r.nama}</td>
                        <td className="py-2.5 px-3 text-slate-700">{r.pic}</td>
                        <td className="py-2.5 px-3 text-right">{r.durasi}</td>
                        <td className="py-2.5 px-3 whitespace-nowrap">{formatTanggalId(r.mul)}</td>
                        <td className="py-2.5 px-3 whitespace-nowrap font-semibold">{formatTanggalId(r.sel)}</td>
                        <td className="py-2.5 px-3">
                          <StatusTag label={r.terlambat ? 'Terlambat' : r.status || 'Belum mulai'} />
                        </td>
                        <td className="py-2.5 px-3 text-slate-600">{r.keluaran}</td>
                        {isAdmin && (
                          <td className="py-2.5 px-3 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button type="button" onClick={() => openEditTugas(r)} className={btnAltSm}>
                                Ubah
                              </button>
                              <button type="button" onClick={() => setDeletingTugas(r)} className={btnDangerSm}>
                                Hapus
                              </button>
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
            title="Belum ada tahapan jadwal"
            description="Admin BKPSDM dapat membuat jadwal standar 12 tahapan atau menambah tahapan secara manual."
          />
        )}
      </CardPanel>

      {role !== 'asn' && (
        <CardPanel
          title="Susunan Tim Pengembangan Kompetensi"
          actions={
            isAdmin ? (
              <button type="button" onClick={openAddTim} className={btnPrimary}>
                <Plus className="w-4 h-4" />
                Tambah anggota tim
              </button>
            ) : undefined
          }
        >
          {data.tim.length > 0 ? (
            <>
              <div className="md:hidden divide-y divide-slate-200 -mx-4">
                {data.tim.map((m) => (
                  <div key={m.id} className="px-4 py-3.5 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-semibold text-sm text-slate-900">{m.nama}</div>
                        <div className="text-xs text-slate-600">{m.jabatan || '–'}</div>
                      </div>
                      <StatusTag label={m.peran || 'Anggota'} tone="info" />
                    </div>
                    {m.tugas && <p className="text-xs text-slate-700 leading-relaxed">{m.tugas}</p>}
                    {m.kontak && <div className="text-xs text-slate-500">Kontak: {m.kontak}</div>}
                    {isAdmin && (
                      <div className="flex items-center gap-2 pt-1">
                        <button type="button" onClick={() => openEditTim(m)} className={`${btnAltSm} flex-1`}>
                          Ubah
                        </button>
                        <button type="button" onClick={() => setDeletingTim(m)} className={`${btnDangerSm} flex-1`}>
                          Hapus
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              <div className="hidden md:block">
                <TableScroll>
                  <table className="w-full min-w-[640px] text-sm text-left">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                        <th className="py-2.5 px-3">Nama</th>
                        <th className="py-2.5 px-3">Jabatan</th>
                        <th className="py-2.5 px-3">Peran dalam Tim</th>
                        <th className="py-2.5 px-3">Tugas Utama</th>
                        <th className="py-2.5 px-3">Kontak</th>
                        {isAdmin && <th className="py-2.5 px-3 text-right">Aksi</th>}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {data.tim.map((m) => (
                        <tr key={m.id}>
                          <td className="py-2.5 px-3 font-semibold text-slate-900">{m.nama}</td>
                          <td className="py-2.5 px-3 text-slate-700">{m.jabatan}</td>
                          <td className="py-2.5 px-3 font-medium text-blue-900">{m.peran}</td>
                          <td className="py-2.5 px-3 text-slate-700">{m.tugas}</td>
                          <td className="py-2.5 px-3 text-slate-600">{m.kontak || '–'}</td>
                          {isAdmin && (
                            <td className="py-2.5 px-3 text-right">
                              <div className="inline-flex items-center gap-1.5">
                                <button type="button" onClick={() => openEditTim(m)} className={btnAltSm}>
                                  Ubah
                                </button>
                                <button type="button" onClick={() => setDeletingTim(m)} className={btnDangerSm}>
                                  Hapus
                                </button>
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
            <EmptyState title="Belum ada anggota tim tercatat" />
          )}
        </CardPanel>
      )}

      <CardPanel title="Dasar Hukum Rujukan">
        <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-700 leading-relaxed">
          {DASAR_HUKUM_LIST.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <p className="text-xs text-slate-500 mt-3 leading-relaxed">
          Catatan: Skala penilaian (1–3 / 1–4), ambang kategori, aturan saran prioritas, dan ambang status F7 pada aplikasi ini adalah parameter usulan Tim BKPSDM (bukan ketentuan baku LAN) yang dapat diubah oleh Admin melalui menu Pengaturan.
        </p>
      </CardPanel>

      {/* Modal Tugas */}
      <ModalDialog
        open={tugasOpen}
        title={editingTugas ? 'Ubah Tahapan Jadwal' : 'Tambah Tahapan Jadwal'}
        onClose={() => setTugasOpen(false)}
      >
        <form onSubmit={saveTugas} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label htmlFor="tg-urut" className="block text-xs font-semibold text-slate-700 mb-1">
              Urutan *
            </label>
            <input
              id="tg-urut"
              type="number"
              min="1"
              required
              value={tugasForm.urut}
              onChange={(e) => setTugasForm({ ...tugasForm, urut: Number(e.target.value) || 1 })}
              className={inputCls}
            />
          </div>
          <div>
            <label htmlFor="tg-dur" className="block text-xs font-semibold text-slate-700 mb-1">
              Durasi (hari kerja) *
            </label>
            <input
              id="tg-dur"
              type="number"
              min="1"
              required
              value={tugasForm.durasi}
              onChange={(e) => setTugasForm({ ...tugasForm, durasi: Number(e.target.value) || 1 })}
              className={inputCls}
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="tg-nama" className="block text-xs font-semibold text-slate-700 mb-1">
              Nama Tahapan *
            </label>
            <input
              id="tg-nama"
              type="text"
              required
              value={tugasForm.nama}
              onChange={(e) => setTugasForm({ ...tugasForm, nama: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label htmlFor="tg-pic" className="block text-xs font-semibold text-slate-700 mb-1">
              Penanggung jawab (PIC)
            </label>
            <input
              id="tg-pic"
              type="text"
              value={tugasForm.pic}
              onChange={(e) => setTugasForm({ ...tugasForm, pic: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label htmlFor="tg-st" className="block text-xs font-semibold text-slate-700 mb-1">
              Status
            </label>
            <select
              id="tg-st"
              value={tugasForm.status}
              onChange={(e) => setTugasForm({ ...tugasForm, status: e.target.value })}
              className={selectCls}
            >
              <option value="Belum mulai">Belum mulai</option>
              <option value="Berjalan">Berjalan</option>
              <option value="Selesai">Selesai</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="tg-kel" className="block text-xs font-semibold text-slate-700 mb-1">
              Keluaran
            </label>
            <input
              id="tg-kel"
              type="text"
              value={tugasForm.keluaran}
              onChange={(e) => setTugasForm({ ...tugasForm, keluaran: e.target.value })}
              className={inputCls}
            />
          </div>
          <div className="sm:col-span-2 flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2">
            <button type="button" onClick={() => setTugasOpen(false)} className={btnSecondary}>
              Batal
            </button>
            <button type="submit" disabled={busy} className={btnPrimary}>
              {busy ? 'Menyimpan...' : 'Simpan'}
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Modal Tim */}
      <ModalDialog
        open={timOpen}
        title={editingTim ? 'Ubah Anggota Tim' : 'Tambah Anggota Tim'}
        onClose={() => setTimOpen(false)}
      >
        <form onSubmit={saveTim} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label htmlFor="tm-nama" className="block text-xs font-semibold text-slate-700 mb-1">
              Nama *
            </label>
            <input
              id="tm-nama"
              type="text"
              required
              value={timForm.nama}
              onChange={(e) => setTimForm({ ...timForm, nama: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label htmlFor="tm-jab" className="block text-xs font-semibold text-slate-700 mb-1">
              Jabatan
            </label>
            <input
              id="tm-jab"
              type="text"
              value={timForm.jabatan}
              onChange={(e) => setTimForm({ ...timForm, jabatan: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label htmlFor="tm-peran" className="block text-xs font-semibold text-slate-700 mb-1">
              Peran dalam tim
            </label>
            <input
              id="tm-peran"
              type="text"
              value={timForm.peran}
              onChange={(e) => setTimForm({ ...timForm, peran: e.target.value })}
              placeholder="Ketua / Sekretaris / Anggota / Pengampu OPD"
              className={inputCls}
            />
          </div>
          <div>
            <label htmlFor="tm-kon" className="block text-xs font-semibold text-slate-700 mb-1">
              Kontak
            </label>
            <input
              id="tm-kon"
              type="text"
              value={timForm.kontak}
              onChange={(e) => setTimForm({ ...timForm, kontak: e.target.value })}
              className={inputCls}
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="tm-tug" className="block text-xs font-semibold text-slate-700 mb-1">
              Tugas utama
            </label>
            <textarea
              id="tm-tug"
              rows={3}
              value={timForm.tugas}
              onChange={(e) => setTimForm({ ...timForm, tugas: e.target.value })}
              className={textareaCls}
            />
          </div>
          <div className="sm:col-span-2 flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2">
            <button type="button" onClick={() => setTimOpen(false)} className={btnSecondary}>
              Batal
            </button>
            <button type="submit" disabled={busy} className={btnPrimary}>
              {busy ? 'Menyimpan...' : 'Simpan'}
            </button>
          </div>
        </form>
      </ModalDialog>

      <ConfirmModal
        open={Boolean(deletingTugas)}
        title="Hapus Tahapan Jadwal?"
        message={`Hapus tahapan "${deletingTugas?.nama}"?`}
        busy={busy}
        onCancel={() => setDeletingTugas(null)}
        onConfirm={async () => {
          if (!deletingTugas) return;
          setBusy(true);
          try {
            await onDeleteTugas(deletingTugas.id);
            setDeletingTugas(null);
            onNotify('Tahapan dihapus.');
          } finally {
            setBusy(false);
          }
        }}
      />

      <ConfirmModal
        open={Boolean(deletingTim)}
        title="Hapus Anggota Tim?"
        message={`Hapus anggota tim "${deletingTim?.nama}"?`}
        busy={busy}
        onCancel={() => setDeletingTim(null)}
        onConfirm={async () => {
          if (!deletingTim) return;
          setBusy(true);
          try {
            await onDeleteTim(deletingTim.id);
            setDeletingTim(null);
            onNotify('Anggota tim dihapus.');
          } finally {
            setBusy(false);
          }
        }}
      />
    </div>
  );
}
