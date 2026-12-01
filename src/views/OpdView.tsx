import React, { useState } from 'react';
import { Download, Plus } from 'lucide-react';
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
  textareaCls,
} from '../components/Ui.js';
import type { OpdItem, ScopedDataset } from '../types/simKompetensi.js';
import { mergeConf } from '../utils/calculations.js';
import { exportCsvFile, exportXlsxFile } from '../utils/excelImportExport.js';

export function OpdView({
  data,
  onCreate,
  onUpdate,
  onDelete,
  onNotify,
}: {
  data: ScopedDataset;
  onCreate: (item: Partial<OpdItem>) => Promise<void>;
  onUpdate: (id: string, item: Partial<OpdItem>) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onNotify: (msg: string) => void;
}) {
  const role = data.me.role;
  const conf = mergeConf(data.conf[0]);
  const [editing, setEditing] = useState<OpdItem | null>(null);
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<OpdItem | null>(null);
  const [busy, setBusy] = useState(false);

  const [form, setForm] = useState({
    nama: '',
    kontak: '',
    c1: false,
    c2: false,
    c3: false,
    c4: false,
    catatan: '',
  });

  const rows = data.opd.slice().sort((a, b) => a.nama.localeCompare(b.nama));

  const openAdd = () => {
    setForm({ nama: '', kontak: '', c1: false, c2: false, c3: false, c4: false, catatan: '' });
    setEditing(null);
    setCreating(true);
  };

  const openEdit = (item: OpdItem) => {
    setForm({
      nama: item.nama,
      kontak: item.kontak || '',
      c1: Boolean(item.c1),
      c2: Boolean(item.c2),
      c3: Boolean(item.c3),
      c4: Boolean(item.c4),
      catatan: item.catatan || '',
    });
    setEditing(item);
    setCreating(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.nama.trim()) {
      onNotify('Nama OPD wajib diisi.');
      return;
    }
    setBusy(true);
    try {
      if (editing) {
        await onUpdate(editing.id, form);
        onNotify('Data OPD berhasil diperbarui.');
      } else {
        await onCreate(form);
        onNotify('OPD baru berhasil ditambahkan.');
      }
      setCreating(false);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal menyimpan data OPD.');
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
      onNotify('OPD dihapus.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal menghapus OPD.');
    } finally {
      setBusy(false);
    }
  };

  const getOpdPegawaiCount = (opdNama: string) =>
    data.pegawaiCountByOpd?.[opdNama] ?? data.pegawai.filter((p) => p.opd === opdNama).length;

  const exportRows = () =>
    rows.map((o) => {
      const nPeg = getOpdPegawaiCount(o.nama);
      const doneCount = [o.c1, o.c2, o.c3, o.c4].filter(Boolean).length;
      return [
        o.nama,
        o.c1 ? 'Ya' : 'Belum',
        o.c2 ? 'Ya' : 'Belum',
        o.c3 ? 'Ya' : 'Belum',
        o.c4 ? 'Ya' : 'Belum',
        nPeg,
        `${Math.round((doneCount / 4) * 100)}%`,
        o.kontak || '',
        o.catatan || '',
      ];
    });

  const heads = ['OPD', 'Identitas', 'F1', 'F2', 'Data pegawai', 'Pegawai', '% lengkap', 'Kontak', 'Catatan'];

  return (
    <div>
      <PageHeader
        title="Data OPD"
        subtitle="Inventarisasi kelengkapan empat instrumen data dasar per Perangkat Daerah"
        actions={
          <>
            {role === 'admin' && (
              <button type="button" onClick={openAdd} className={btnPrimary}>
                <Plus className="w-4 h-4" />
                Tambah OPD
              </button>
            )}
            <ActionMenu
              label="Ekspor Data"
              items={[
                {
                  label: 'Unduh CSV',
                  icon: <Download className="w-4 h-4" />,
                  onClick: () => exportCsvFile('data-opd.csv', heads, exportRows()),
                },
                {
                  label: 'Unduh Excel (.xlsx)',
                  icon: <Download className="w-4 h-4" />,
                  onClick: () => exportXlsxFile('data-opd.xlsx', 'Data OPD', heads, exportRows()),
                },
              ]}
            />
          </>
        }
      />

      <NoticeBox tone="info">
        Batas pengisian data OPD: <strong>{conf.batas || 'belum ditetapkan'}</strong>
        {conf.kontak ? ` · Kontak Tim: ${conf.kontak}` : ''}. OPD dinyatakan lengkap apabila keempat instrumen (Identitas, F1, F2, dan Data pegawai) bernilai Ya.
      </NoticeBox>

      <CardPanel>
        {rows.length > 0 ? (
          <>
            <div className="md:hidden divide-y divide-slate-200 -mx-4">
              {rows.map((o) => {
                const nPeg = getOpdPegawaiCount(o.nama);
                const k = [o.c1, o.c2, o.c3, o.c4].filter(Boolean).length;
                const pct = Math.round((k / 4) * 100);
                const canEditRow = role === 'admin' || (role === 'opd' && o.nama === data.me.opd);
                return (
                  <div key={o.id} className="px-4 py-3.5 space-y-2.5 tabular-nums">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-semibold text-sm text-slate-900">{o.nama}</div>
                        {o.kontak && <div className="text-xs text-slate-500 mt-0.5">{o.kontak}</div>}
                      </div>
                      <span className="text-xs font-bold text-slate-800 bg-slate-100 px-2 py-1 rounded-md shrink-0">
                        {pct}% · {nPeg} peg.
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-1.5 text-xs">
                      <div className="flex items-center justify-between gap-1.5 bg-slate-50 rounded-md px-2.5 py-1.5">
                        <span className="text-slate-600">Identitas</span>
                        <StatusTag label={o.c1 ? 'Ya' : 'Belum'} />
                      </div>
                      <div className="flex items-center justify-between gap-1.5 bg-slate-50 rounded-md px-2.5 py-1.5">
                        <span className="text-slate-600">F1</span>
                        <StatusTag label={o.c2 ? 'Ya' : 'Belum'} />
                      </div>
                      <div className="flex items-center justify-between gap-1.5 bg-slate-50 rounded-md px-2.5 py-1.5">
                        <span className="text-slate-600">F2</span>
                        <StatusTag label={o.c3 ? 'Ya' : 'Belum'} />
                      </div>
                      <div className="flex items-center justify-between gap-1.5 bg-slate-50 rounded-md px-2.5 py-1.5">
                        <span className="text-slate-600">Pegawai</span>
                        <StatusTag label={o.c4 ? 'Ya' : 'Belum'} />
                      </div>
                    </div>

                    {o.catatan && (
                      <div className="text-xs text-slate-600 leading-relaxed">Catatan: {o.catatan}</div>
                    )}

                    {canEditRow && (
                      <div className="flex items-center gap-2 pt-0.5">
                        {canEditRow && (
                          <button type="button" onClick={() => openEdit(o)} className={`${btnAltSm} flex-1`}>
                            Ubah
                          </button>
                        )}
                        {role === 'admin' && (
                          <button type="button" onClick={() => setDeleting(o)} className={`${btnDangerSm} flex-1`}>
                            Hapus
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="hidden md:block">
              <TableScroll>
                <table className="w-full min-w-[740px] text-sm text-left tabular-nums">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                      <th className="py-2.5 px-3">OPD</th>
                      <th className="py-2.5 px-3">Identitas</th>
                      <th className="py-2.5 px-3">F1</th>
                      <th className="py-2.5 px-3">F2</th>
                      <th className="py-2.5 px-3">Data pegawai</th>
                      <th className="py-2.5 px-3 text-right">Pegawai</th>
                      <th className="py-2.5 px-3 text-right">% lengkap</th>
                      <th className="py-2.5 px-3">Catatan</th>
                      {(role === 'admin' || role === 'opd') && <th className="py-2.5 px-3 text-right">Aksi</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {rows.map((o) => {
                      const nPeg = getOpdPegawaiCount(o.nama);
                      const k = [o.c1, o.c2, o.c3, o.c4].filter(Boolean).length;
                      const canEditRow = role === 'admin' || (role === 'opd' && o.nama === data.me.opd);
                      return (
                        <tr key={o.id} className="hover:bg-slate-50">
                          <td className="py-2.5 px-3 font-semibold text-slate-900">
                            {o.nama}
                            {o.kontak && <div className="text-xs font-normal text-slate-500">{o.kontak}</div>}
                          </td>
                          <td className="py-2.5 px-3">
                            <StatusTag label={o.c1 ? 'Ya' : 'Belum'} />
                          </td>
                          <td className="py-2.5 px-3">
                            <StatusTag label={o.c2 ? 'Ya' : 'Belum'} />
                          </td>
                          <td className="py-2.5 px-3">
                            <StatusTag label={o.c3 ? 'Ya' : 'Belum'} />
                          </td>
                          <td className="py-2.5 px-3">
                            <StatusTag label={o.c4 ? 'Ya' : 'Belum'} />
                          </td>
                          <td className="py-2.5 px-3 text-right">{nPeg}</td>
                          <td className="py-2.5 px-3 text-right font-semibold">{Math.round((k / 4) * 100)}%</td>
                          <td className="py-2.5 px-3 text-slate-600 max-w-xs">{o.catatan || '–'}</td>
                          {(role === 'admin' || role === 'opd') && (
                            <td className="py-2.5 px-3 text-right">
                              <div className="inline-flex items-center gap-1.5">
                                {canEditRow && (
                                  <button type="button" onClick={() => openEdit(o)} className={btnAltSm}>
                                    Ubah
                                  </button>
                                )}
                                {role === 'admin' && (
                                  <button type="button" onClick={() => setDeleting(o)} className={btnDangerSm}>
                                    Hapus
                                  </button>
                                )}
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
            title="Belum ada OPD terdaftar"
            description="Admin BKPSDM menambahkan daftar Perangkat Daerah terlebih dahulu."
          />
        )}
      </CardPanel>

      <ModalDialog
        open={creating}
        title={editing ? `Ubah Data OPD: ${editing.nama}` : 'Tambah OPD'}
        onClose={() => setCreating(false)}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label htmlFor="opd-nama" className="block text-xs font-semibold text-slate-700 mb-1">
              Nama OPD *
            </label>
            <input
              id="opd-nama"
              type="text"
              required
              disabled={Boolean(editing && role === 'opd')}
              value={form.nama}
              onChange={(e) => setForm({ ...form, nama: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label htmlFor="opd-kontak" className="block text-xs font-semibold text-slate-700 mb-1">
              Kontak pengisi (nama dan nomor telepon)
            </label>
            <input
              id="opd-kontak"
              type="text"
              value={form.kontak}
              onChange={(e) => setForm({ ...form, kontak: e.target.value })}
              className={inputCls}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            <label className="flex items-center gap-2.5 p-2.5 min-h-[44px] rounded-lg border border-slate-200 hover:bg-slate-50 text-sm text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={form.c1}
                onChange={(e) => setForm({ ...form, c1: e.target.checked })}
                className="w-4 h-4 accent-blue-900 shrink-0"
              />
              <span>Identitas OPD lengkap</span>
            </label>
            <label className="flex items-center gap-2.5 p-2.5 min-h-[44px] rounded-lg border border-slate-200 hover:bg-slate-50 text-sm text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={form.c2}
                onChange={(e) => setForm({ ...form, c2: e.target.checked })}
                className="w-4 h-4 accent-blue-900 shrink-0"
              />
              <span>Formulir 1 Analisis Organisasi</span>
            </label>
            <label className="flex items-center gap-2.5 p-2.5 min-h-[44px] rounded-lg border border-slate-200 hover:bg-slate-50 text-sm text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={form.c3}
                onChange={(e) => setForm({ ...form, c3: e.target.checked })}
                className="w-4 h-4 accent-blue-900 shrink-0"
              />
              <span>Formulir 2 Kebutuhan Kompetensi</span>
            </label>
            <label className="flex items-center gap-2.5 p-2.5 min-h-[44px] rounded-lg border border-slate-200 hover:bg-slate-50 text-sm text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={form.c4}
                onChange={(e) => setForm({ ...form, c4: e.target.checked })}
                className="w-4 h-4 accent-blue-900 shrink-0"
              />
              <span>Data pegawai lengkap</span>
            </label>
          </div>
          <div>
            <label htmlFor="opd-cat" className="block text-xs font-semibold text-slate-700 mb-1">
              Catatan verifikasi
            </label>
            <textarea
              id="opd-cat"
              rows={3}
              value={form.catatan}
              onChange={(e) => setForm({ ...form, catatan: e.target.value })}
              className={textareaCls}
            />
          </div>
          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2">
            <button type="button" onClick={() => setCreating(false)} className={btnSecondary}>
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
        title="Hapus Data OPD?"
        message={`Data OPD "${deleting?.nama}" akan dihapus permanen.`}
        busy={busy}
        onCancel={() => setDeleting(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
