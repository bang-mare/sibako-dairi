import React, { useState } from 'react';
import { RotateCcw, Save, UserPlus } from 'lucide-react';
import {
  CardPanel,
  ConfirmModal,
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
} from '../components/Ui.js';
import type { AkunItem, ConfItem, ScopedDataset, UserRole } from '../types/simKompetensi.js';
import { DEFAULT_CONF, ROLE_LABELS, mergeConf } from '../utils/calculations.js';

export function PenggunaView({
  data,
  onCreateAkun,
  onUpdateAkun,
  onDeleteAkun,
  onSaveConf,
  onResetDemo,
  onNotify,
}: {
  data: ScopedDataset;
  onCreateAkun: (payload: {
    email: string;
    displayName: string;
    password: string;
    role: UserRole;
    opd?: string;
    nip?: string;
  }) => Promise<void>;
  onUpdateAkun: (id: string, item: Partial<AkunItem>) => Promise<void>;
  onDeleteAkun: (id: string) => Promise<void>;
  onSaveConf: (conf: Partial<ConfItem>) => Promise<void>;
  onResetDemo: () => Promise<void>;
  onNotify: (msg: string) => void;
}) {
  const conf = mergeConf(data.conf[0]);
  const [formConf, setFormConf] = useState<ConfItem>(conf);
  const [creatingAkun, setCreatingAkun] = useState(false);
  const [newAkunForm, setNewAkunForm] = useState({
    email: '',
    displayName: '',
    password: '',
    role: 'opd' as UserRole,
    opd: '',
    nip: '',
  });
  const [editingAkun, setEditingAkun] = useState<AkunItem | null>(null);
  const [deletingAkun, setDeletingAkun] = useState<AkunItem | null>(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const [akunForm, setAkunForm] = useState({
    displayName: '',
    role: 'belum' as UserRole,
    opd: '',
    nip: '',
  });

  const openEditAkun = (a: AkunItem) => {
    setEditingAkun(a);
    setAkunForm({
      displayName: a.displayName,
      role: a.role,
      opd: a.opd || '',
      nip: a.nip || '',
    });
  };

  const handleSaveAkun = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAkun) return;
    setBusy(true);
    try {
      await onUpdateAkun(editingAkun.id, akunForm);
      setEditingAkun(null);
      onNotify('Peran dan kaitan akun diperbarui.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal memperbarui akun.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveConf = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await onSaveConf(formConf);
      onNotify('Pengaturan sistem dan parameter aturan hitung tersimpan.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal menyimpan pengaturan.');
    } finally {
      setBusy(false);
    }
  };

  const handleCreateAkun = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newAkunForm.password.length < 10) {
      onNotify('Kata sandi minimal 10 karakter.');
      return;
    }
    setBusy(true);
    try {
      await onCreateAkun(newAkunForm);
      setCreatingAkun(false);
      setNewAkunForm({ email: '', displayName: '', password: '', role: 'opd', opd: '', nip: '' });
      onNotify('Akun pengguna baru berhasil dibuat.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal membuat akun baru.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Pengguna dan Pengaturan"
        subtitle="Penetapan peran akun (RBAC server), parameter aturan hitung usulan Tim, dan pengaturan periode HCDP"
      />

      <NoticeBox tone="info">
        Pembatasan hak akses diberlakukan langsung di server untuk setiap permintaan API dan dicatat ke Jejak Audit. Parameter aturan hitung di bawah adalah <strong>usulan Tim BKPSDM (bukan ketentuan baku LAN)</strong> dan dapat disesuaikan kapan saja tanpa mengubah kode.
      </NoticeBox>

      <CardPanel
        title="Daftar Akun dan Pemetaan Peran"
        actions={
          <button type="button" onClick={() => setCreatingAkun(true)} className={btnPrimary}>
            <UserPlus className="w-4 h-4" />
            Tambah Akun
          </button>
        }
      >
        <TableScroll>
          <table className="w-full min-w-[680px] text-sm text-left tabular-nums">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-2.5 px-3">Nama Tampilan</th>
                <th className="py-2.5 px-3">Email</th>
                <th className="py-2.5 px-3">Peran</th>
                <th className="py-2.5 px-3">Kaitan OPD / NIP</th>
                <th className="py-2.5 px-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.akun.map((a) => (
                <tr key={a.id} className="hover:bg-slate-50">
                  <td className="py-2.5 px-3 font-semibold text-slate-900">{a.displayName}</td>
                  <td className="py-2.5 px-3 text-slate-600">{a.email}</td>
                  <td className="py-2.5 px-3">
                    <StatusTag
                      label={ROLE_LABELS[a.role] || a.role}
                      tone={a.role === 'admin' ? 'info' : a.role === 'belum' ? 'warn' : 'ok'}
                    />
                  </td>
                  <td className="py-2.5 px-3 text-xs text-slate-700 font-mono">
                    {a.role === 'opd' ? a.opd || '(OPD belum dipilih)' : a.role === 'asn' ? a.nip || '(NIP belum diisi)' : '–'}
                  </td>
                  <td className="py-2.5 px-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button type="button" onClick={() => openEditAkun(a)} className={btnAltSm}>
                        Atur Peran
                      </button>
                      {a.id !== data.me.id && (
                        <button type="button" onClick={() => setDeletingAkun(a)} className={btnDangerSm}>
                          Hapus
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableScroll>
      </CardPanel>

      <CardPanel
        title="Pengaturan Periode HCDP & Parameter Aturan Hitung"
        actions={
          <button
            type="button"
            onClick={() => setFormConf({ ...formConf, ...DEFAULT_CONF, targetSK: formConf.targetSK, libur: formConf.libur })}
            className={btnSecondary}
          >
            Kembalikan Parameter Bawaan
          </button>
        }
      >
        <form onSubmit={handleSaveConf} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            <div>
              <label htmlFor="cf-tahun" className="block text-xs font-semibold text-slate-700 mb-1">
                Tahun Awal HCDP (RPJMD)
              </label>
              <input
                id="cf-tahun"
                type="number"
                min="2020"
                max="2045"
                value={formConf.tahunAwal}
                onChange={(e) => setFormConf({ ...formConf, tahunAwal: Number(e.target.value) || 2027 })}
                className={inputCls}
              />
            </div>
            <div>
              <label htmlFor="cf-batas" className="block text-xs font-semibold text-slate-700 mb-1">
                Batas Waktu Pengisian Data OPD
              </label>
              <input
                id="cf-batas"
                type="text"
                value={formConf.batas}
                onChange={(e) => setFormConf({ ...formConf, batas: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label htmlFor="cf-alur" className="block text-xs font-semibold text-slate-700 mb-1">
                Alur Surat Permintaan Data
              </label>
              <select
                id="cf-alur"
                value={formConf.alurSurat}
                onChange={(e) => setFormConf({ ...formConf, alurSurat: e.target.value })}
                className={selectCls}
              >
                <option value="Kepala BKPSDM">Langsung Kepala BKPSDM</option>
                <option value="Sekda">Melalui Sekretaris Daerah</option>
              </select>
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <label htmlFor="cf-kontak" className="block text-xs font-semibold text-slate-700 mb-1">
                Kontak Tim Pengembangan Kompetensi
              </label>
              <input
                id="cf-kontak"
                type="text"
                value={formConf.kontak}
                onChange={(e) => setFormConf({ ...formConf, kontak: e.target.value })}
                className={inputCls}
              />
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <label htmlFor="cf-domains" className="block text-xs font-semibold text-slate-700 mb-1">
                Domain Email Pendaftaran Mandiri (pisahkan koma; kosongkan untuk menutup pendaftaran mandiri)
              </label>
              <input
                id="cf-domains"
                type="text"
                value={formConf.allowedRegisterDomains || ''}
                onChange={(e) => setFormConf({ ...formConf, allowedRegisterDomains: e.target.value })}
                placeholder="Kosong = pendaftaran mandiri ditutup (mis. dairi.go.id, bkpsdm.dairi.go.id)"
                className={`${inputCls} font-mono`}
              />
            </div>
          </div>

          <div className="border-t border-slate-200 pt-4">
            <h3 className="text-sm font-bold text-slate-900 mb-3">
              Parameter Aturan Hitung (Usulan Tim BKPSDM)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              <div>
                <label htmlFor="cf-jppns" className="block text-xs font-semibold text-slate-700 mb-1">
                  JP Minimum PNS / tahun (PP 11/2017)
                </label>
                <input
                  id="cf-jppns"
                  type="number"
                  min="1"
                  value={formConf.jpMinimumPns}
                  onChange={(e) => setFormConf({ ...formConf, jpMinimumPns: Number(e.target.value) || 20 })}
                  className={inputCls}
                />
              </div>
              <div>
                <label htmlFor="cf-jppppk" className="block text-xs font-semibold text-slate-700 mb-1">
                  Batas JP PPPK / tahun (kosong = belum dikonfirmasi)
                </label>
                <input
                  id="cf-jppppk"
                  type="number"
                  min="0"
                  placeholder="Belum dikonfirmasi"
                  value={formConf.jpBatasPppk ?? ''}
                  onChange={(e) =>
                    setFormConf({
                      ...formConf,
                      jpBatasPppk: e.target.value === '' ? null : Number(e.target.value),
                    })
                  }
                  className={inputCls}
                />
              </div>
              <div>
                <label htmlFor="cf-at" className="block text-xs font-semibold text-slate-700 mb-1">
                  Ambang Skor Tinggi (F3)
                </label>
                <input
                  id="cf-at"
                  type="number"
                  step="0.1"
                  min="1"
                  max="3"
                  value={formConf.ambangTinggi}
                  onChange={(e) => setFormConf({ ...formConf, ambangTinggi: Number(e.target.value) || 2.5 })}
                  className={inputCls}
                />
              </div>
              <div>
                <label htmlFor="cf-as" className="block text-xs font-semibold text-slate-700 mb-1">
                  Ambang Skor Sedang (F3)
                </label>
                <input
                  id="cf-as"
                  type="number"
                  step="0.1"
                  min="1"
                  max="3"
                  value={formConf.ambangSedang}
                  onChange={(e) => setFormConf({ ...formConf, ambangSedang: Number(e.target.value) || 1.5 })}
                  className={inputCls}
                />
              </div>
              <div>
                <label htmlFor="cf-pt" className="block text-xs font-semibold text-slate-700 mb-1">
                  Porsi OPD Prioritas Tinggi (desimal, 1/3 ≈ 0.333)
                </label>
                <input
                  id="cf-pt"
                  type="number"
                  step="0.01"
                  min="0.05"
                  max="1"
                  value={Number(formConf.porsiTinggi.toFixed(4))}
                  onChange={(e) => setFormConf({ ...formConf, porsiTinggi: Number(e.target.value) || 1 / 3 })}
                  className={inputCls}
                />
              </div>
              <div>
                <label htmlFor="cf-ps" className="block text-xs font-semibold text-slate-700 mb-1">
                  Porsi OPD Prioritas Sedang (desimal, 1/6 ≈ 0.167)
                </label>
                <input
                  id="cf-ps"
                  type="number"
                  step="0.01"
                  min="0.05"
                  max="1"
                  value={Number(formConf.porsiSedang.toFixed(4))}
                  onChange={(e) => setFormConf({ ...formConf, porsiSedang: Number(e.target.value) || 1 / 6 })}
                  className={inputCls}
                />
              </div>
              <div>
                <label htmlFor="cf-f7s" className="block text-xs font-semibold text-slate-700 mb-1">
                  Ambang F7 Sesuai (rasio min.)
                </label>
                <input
                  id="cf-f7s"
                  type="number"
                  step="0.05"
                  min="0.1"
                  max="1"
                  value={formConf.ambangF7Sesuai}
                  onChange={(e) => setFormConf({ ...formConf, ambangF7Sesuai: Number(e.target.value) || 0.8 })}
                  className={inputCls}
                />
              </div>
              <div>
                <label htmlFor="cf-f7t" className="block text-xs font-semibold text-slate-700 mb-1">
                  Ambang F7 Tidak Sesuai (bawah)
                </label>
                <input
                  id="cf-f7t"
                  type="number"
                  step="0.05"
                  min="0.1"
                  max="1"
                  value={formConf.ambangF7Tidak}
                  onChange={(e) => setFormConf({ ...formConf, ambangF7Tidak: Number(e.target.value) || 0.5 })}
                  className={inputCls}
                />
              </div>
              <div>
                <label htmlFor="cf-f7a" className="block text-xs font-semibold text-slate-700 mb-1">
                  Batas Rasio Anggaran F7 (maks.)
                </label>
                <input
                  id="cf-f7a"
                  type="number"
                  step="0.01"
                  min="0.5"
                  max="2"
                  value={formConf.batasAnggaranF7}
                  onChange={(e) => setFormConf({ ...formConf, batasAnggaranF7: Number(e.target.value) || 1.05 })}
                  className={inputCls}
                />
              </div>
              <div>
                <label htmlFor="cf-f8" className="block text-xs font-semibold text-slate-700 mb-1">
                  Ambang F8 Baik (skala 1–4)
                </label>
                <input
                  id="cf-f8"
                  type="number"
                  step="0.1"
                  min="1"
                  max="4"
                  value={formConf.ambangF8Baik}
                  onChange={(e) => setFormConf({ ...formConf, ambangF8Baik: Number(e.target.value) || 3.0 })}
                  className={inputCls}
                />
              </div>
              <div>
                <label htmlFor="cf-f9t" className="block text-xs font-semibold text-slate-700 mb-1">
                  Ambang F9 Dampak Tinggi
                </label>
                <input
                  id="cf-f9t"
                  type="number"
                  step="0.1"
                  min="1"
                  max="4"
                  value={formConf.ambangF9Tinggi}
                  onChange={(e) => setFormConf({ ...formConf, ambangF9Tinggi: Number(e.target.value) || 3.5 })}
                  className={inputCls}
                />
              </div>
              <div>
                <label htmlFor="cf-f9s" className="block text-xs font-semibold text-slate-700 mb-1">
                  Ambang F9 Dampak Sedang
                </label>
                <input
                  id="cf-f9s"
                  type="number"
                  step="0.1"
                  min="1"
                  max="4"
                  value={formConf.ambangF9Sedang}
                  onChange={(e) => setFormConf({ ...formConf, ambangF9Sedang: Number(e.target.value) || 2.5 })}
                  className={inputCls}
                />
              </div>
            </div>
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3 pt-2 border-t border-slate-200">
            <button
              type="button"
              onClick={() => setConfirmResetOpen(true)}
              className={btnSecondary}
            >
              <RotateCcw className="w-4 h-4" />
              Muat Ulang Data Contoh Fiktif
            </button>
            <button type="submit" disabled={busy} className={btnPrimary}>
              <Save className="w-4 h-4" />
              {busy ? 'Menyimpan...' : 'Simpan Pengaturan'}
            </button>
          </div>
        </form>
      </CardPanel>

      <ModalDialog
        open={Boolean(editingAkun)}
        title={`Atur Peran: ${editingAkun?.displayName || ''}`}
        onClose={() => setEditingAkun(null)}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSaveAkun} className="space-y-3.5">
          <div>
            <label htmlFor="ak-name" className="block text-xs font-semibold text-slate-700 mb-1">
              Nama Tampilan
            </label>
            <input
              id="ak-name"
              type="text"
              value={akunForm.displayName}
              onChange={(e) => setAkunForm({ ...akunForm, displayName: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label htmlFor="ak-role" className="block text-xs font-semibold text-slate-700 mb-1">
              Peran
            </label>
            <select
              id="ak-role"
              value={akunForm.role}
              onChange={(e) => setAkunForm({ ...akunForm, role: e.target.value as UserRole })}
              className={selectCls}
            >
              <option value="admin">Admin BKPSDM</option>
              <option value="opd">Admin OPD</option>
              <option value="asn">Pegawai ASN</option>
              <option value="pimpinan">Pimpinan / CLO</option>
              <option value="belum">Belum diatur</option>
            </select>
          </div>
          {akunForm.role === 'opd' && (
            <div>
              <label htmlFor="ak-opd" className="block text-xs font-semibold text-slate-700 mb-1">
                Kaitkan ke OPD *
              </label>
              <select
                id="ak-opd"
                value={akunForm.opd}
                onChange={(e) => setAkunForm({ ...akunForm, opd: e.target.value })}
                className={selectCls}
              >
                <option value="">Pilih OPD</option>
                {data.opd.map((o) => (
                  <option key={o.id} value={o.nama}>
                    {o.nama}
                  </option>
                ))}
              </select>
            </div>
          )}
          {akunForm.role === 'asn' && (
            <div>
              <label htmlFor="ak-nip" className="block text-xs font-semibold text-slate-700 mb-1">
                Kaitkan ke NIP Pegawai *
              </label>
              <input
                id="ak-nip"
                type="text"
                value={akunForm.nip}
                onChange={(e) => setAkunForm({ ...akunForm, nip: e.target.value })}
                placeholder="18 digit NIP atau CTH000000000000001"
                className={`${inputCls} font-mono`}
              />
            </div>
          )}
          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2">
            <button type="button" onClick={() => setEditingAkun(null)} className={btnSecondary}>
              Batal
            </button>
            <button type="submit" disabled={busy} className={btnPrimary}>
              {busy ? 'Menyimpan...' : 'Simpan'}
            </button>
          </div>
        </form>
      </ModalDialog>

      <ConfirmModal
        open={Boolean(deletingAkun)}
        title="Hapus Akun Pengguna?"
        message={`Hapus akun "${deletingAkun?.displayName}" (${deletingAkun?.email})?`}
        busy={busy}
        onCancel={() => setDeletingAkun(null)}
        onConfirm={async () => {
          if (!deletingAkun) return;
          setBusy(true);
          try {
            await onDeleteAkun(deletingAkun.id);
            setDeletingAkun(null);
            onNotify('Akun dihapus.');
          } finally {
            setBusy(false);
          }
        }}
      />

      <ModalDialog
        open={creatingAkun}
        title="Tambah Akun Pengguna Baru"
        onClose={() => setCreatingAkun(false)}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleCreateAkun} className="space-y-3.5">
          <div>
            <label htmlFor="new-ak-name" className="block text-xs font-semibold text-slate-700 mb-1">
              Nama Tampilan *
            </label>
            <input
              id="new-ak-name"
              type="text"
              required
              value={newAkunForm.displayName}
              onChange={(e) => setNewAkunForm({ ...newAkunForm, displayName: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label htmlFor="new-ak-email" className="block text-xs font-semibold text-slate-700 mb-1">
              Email Instansi *
            </label>
            <input
              id="new-ak-email"
              type="email"
              required
              value={newAkunForm.email}
              onChange={(e) => setNewAkunForm({ ...newAkunForm, email: e.target.value })}
              placeholder="nama@dairi.go.id"
              className={inputCls}
            />
          </div>
          <div>
            <label htmlFor="new-ak-pass" className="block text-xs font-semibold text-slate-700 mb-1">
              Kata Sandi Awal (min. 10 karakter) *
            </label>
            <input
              id="new-ak-pass"
              type="password"
              required
              minLength={10}
              value={newAkunForm.password}
              onChange={(e) => setNewAkunForm({ ...newAkunForm, password: e.target.value })}
              placeholder="Minimal 10 karakter"
              className={inputCls}
            />
          </div>
          <div>
            <label htmlFor="new-ak-role" className="block text-xs font-semibold text-slate-700 mb-1">
              Peran *
            </label>
            <select
              id="new-ak-role"
              value={newAkunForm.role}
              onChange={(e) => setNewAkunForm({ ...newAkunForm, role: e.target.value as UserRole })}
              className={selectCls}
            >
              <option value="admin">Admin BKPSDM</option>
              <option value="opd">Admin OPD</option>
              <option value="asn">Pegawai ASN</option>
              <option value="pimpinan">Pimpinan / CLO</option>
              <option value="belum">Belum diatur</option>
            </select>
          </div>
          {newAkunForm.role === 'opd' && (
            <div>
              <label htmlFor="new-ak-opd" className="block text-xs font-semibold text-slate-700 mb-1">
                Kaitkan ke OPD *
              </label>
              <select
                id="new-ak-opd"
                required
                value={newAkunForm.opd}
                onChange={(e) => setNewAkunForm({ ...newAkunForm, opd: e.target.value })}
                className={selectCls}
              >
                <option value="">Pilih OPD</option>
                {data.opd.map((o) => (
                  <option key={o.id} value={o.nama}>
                    {o.nama}
                  </option>
                ))}
              </select>
            </div>
          )}
          {newAkunForm.role === 'asn' && (
            <div>
              <label htmlFor="new-ak-nip" className="block text-xs font-semibold text-slate-700 mb-1">
                Kaitkan ke NIP Pegawai *
              </label>
              <input
                id="new-ak-nip"
                type="text"
                required
                value={newAkunForm.nip}
                onChange={(e) => setNewAkunForm({ ...newAkunForm, nip: e.target.value })}
                placeholder="18 digit NIP"
                className={`${inputCls} font-mono`}
              />
            </div>
          )}
          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2">
            <button type="button" onClick={() => setCreatingAkun(false)} className={btnSecondary}>
              Batal
            </button>
            <button type="submit" disabled={busy} className={btnPrimary}>
              {busy ? 'Menyimpan...' : 'Buat Akun'}
            </button>
          </div>
        </form>
      </ModalDialog>

      <ConfirmModal
        open={confirmResetOpen}
        title="Muat Ulang Data Contoh Fiktif?"
        message="Data contoh fiktif dan parameter awal akan dimuat ulang dari 03_Data_Contoh_Fiktif.json (akun pengguna tetap dipertahankan)."
        confirmLabel="Ya, muat ulang data contoh"
        busy={busy}
        onCancel={() => setConfirmResetOpen(false)}
        onConfirm={async () => {
          setBusy(true);
          try {
            await onResetDemo();
            setConfirmResetOpen(false);
            onNotify('Data contoh berhasil dimuat ulang.');
          } finally {
            setBusy(false);
          }
        }}
      />
    </div>
  );
}
