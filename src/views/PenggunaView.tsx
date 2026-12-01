import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileSpreadsheet,
  KeyRound,
  Mail,
  RotateCcw,
  Save,
  Send,
  Upload,
  UserPlus,
} from 'lucide-react';
import {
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
} from '../components/Ui.js';
import { dataProvider } from '../services/dataProvider.js';
import type {
  AkunItem,
  AsnAccountImportResult,
  ConfItem,
  EmailConfigStatus,
  ScopedDataset,
  UserRole,
} from '../types/simKompetensi.js';
import { DEFAULT_CONF, ROLE_LABELS, mergeConf } from '../utils/calculations.js';
import {
  downloadAkunAsnTemplateXlsx,
  exportAkunKredensialXlsx,
  parseAkunAsnImportBuffer,
  type AkunAsnPreviewResult,
} from '../utils/excelImportExport.js';

export function PenggunaView({
  data,
  onCreateAkun,
  onImportAsnAkun,
  onResetAkunPassword,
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
    generateTempPassword: boolean;
    role: UserRole;
    opd?: string;
    nip?: string;
  }) => Promise<AkunItem & { tempPassword?: string }>;
  onImportAsnAkun: (rows: Array<{ nip: string; email: string; nama?: string }>) => Promise<AsnAccountImportResult>;
  onResetAkunPassword: (id: string) => Promise<{ user: AkunItem; tempPassword: string }>;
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
    role: 'opd' as UserRole,
    opd: '',
    nip: '',
  });
  const [editingAkun, setEditingAkun] = useState<AkunItem | null>(null);
  const [deletingAkun, setDeletingAkun] = useState<AkunItem | null>(null);
  const [resettingAkun, setResettingAkun] = useState<AkunItem | null>(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  // Kredensial sementara satu kali tampil
  const [tempCredModal, setTempCredModal] = useState<{
    title: string;
    displayName: string;
    email: string;
    tempPassword: string;
  } | null>(null);
  const [copiedCred, setCopiedCred] = useState(false);

  // Impor massal akun ASN (.xlsx)
  const importFileRef = useRef<HTMLInputElement>(null);
  const [importAsnOpen, setImportAsnOpen] = useState(false);
  const [importPreview, setImportPreview] = useState<AkunAsnPreviewResult | null>(null);
  const [importResult, setImportResult] = useState<AsnAccountImportResult | null>(null);

  // Status & pengirim email opsional
  const [emailStatus, setEmailStatus] = useState<EmailConfigStatus | null>(null);
  const [sendingEmail, setSendingEmail] = useState(false);
  const [emailLastResult, setEmailLastResult] = useState<string>('');

  const [akunForm, setAkunForm] = useState({
    displayName: '',
    role: 'belum' as UserRole,
    opd: '',
    nip: '',
  });

  const loadEmailStatus = useCallback(async () => {
    try {
      const st = await dataProvider.getEmailStatus();
      setEmailStatus(st);
    } catch {
      // Abaikan jika gagal memuat status email
    }
  }, []);

  useEffect(() => {
    loadEmailStatus();
  }, [loadEmailStatus]);

  useEffect(() => {
    setFormConf(mergeConf(data.conf[0]));
  }, [data.conf]);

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
      await loadEmailStatus();
      onNotify('Pengaturan sistem dan parameter aturan hitung tersimpan.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal menyimpan pengaturan.');
    } finally {
      setBusy(false);
    }
  };

  const handleCreateAkun = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const created = await onCreateAkun({
        ...newAkunForm,
        generateTempPassword: true,
      });
      setCreatingAkun(false);
      setNewAkunForm({ email: '', displayName: '', role: 'opd', opd: '', nip: '' });
      if (created.tempPassword) {
        setCopiedCred(false);
        setTempCredModal({
          title: 'Akun Baru Berhasil Dibuat',
          displayName: created.displayName,
          email: created.email,
          tempPassword: created.tempPassword,
        });
      }
      onNotify('Akun pengguna baru berhasil dibuat dengan kata sandi sementara.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal membuat akun baru.');
    } finally {
      setBusy(false);
    }
  };

  const handleResetUserPassword = async () => {
    if (!resettingAkun) return;
    setBusy(true);
    try {
      const res = await onResetAkunPassword(resettingAkun.id);
      setResettingAkun(null);
      setCopiedCred(false);
      setTempCredModal({
        title: 'Kata Sandi Berhasil Diatur Ulang',
        displayName: res.user.displayName,
        email: res.user.email,
        tempPassword: res.tempPassword,
      });
      onNotify(`Kata sandi ${res.user.email} diatur ulang dan seluruh sesi aktifnya dicabut.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal mengatur ulang kata sandi.');
    } finally {
      setBusy(false);
    }
  };

  const handlePickImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const buf = await file.arrayBuffer();
      const parsed = parseAkunAsnImportBuffer({
        buffer: buf,
        existingPegawai: data.pegawai,
        existingAkun: data.akun,
      });
      setImportPreview(parsed);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal membaca berkas impor akun ASN.');
    }
  };

  const handleConfirmImportAsn = async () => {
    if (!importPreview || importPreview.rows.length === 0) return;
    setBusy(true);
    try {
      const result = await onImportAsnAkun(
        importPreview.rows.map((r) => ({ nip: r.nip, email: r.email, nama: r.nama }))
      );
      setImportAsnOpen(false);
      setImportPreview(null);
      setImportResult(result);
      onNotify(`Impor akun ASN selesai: ${result.inserted} akun dibuat.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal mengimpor akun Pegawai ASN.');
    } finally {
      setBusy(false);
    }
  };

  const handleSendEmailSummary = async () => {
    setSendingEmail(true);
    setEmailLastResult('');
    try {
      const res = await dataProvider.sendNotificationEmail();
      setEmailLastResult(res.message);
      onNotify(res.message);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal memproses ringkasan email.';
      setEmailLastResult(msg);
      onNotify(msg);
    } finally {
      setSendingEmail(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Pengguna dan Pengaturan"
        subtitle="Penetapan peran akun (RBAC server), kata sandi sementara, impor akun ASN, dan parameter aturan hitung"
      />

      <NoticeBox tone="info">
        Pembatasan hak akses diberlakukan langsung di server untuk setiap permintaan API dan dicatat ke Jejak Audit. Parameter aturan hitung di bawah adalah <strong>usulan Tim BKPSDM (bukan ketentuan baku LAN)</strong> dan dapat disesuaikan kapan saja tanpa mengubah kode.
      </NoticeBox>

      <CardPanel
        title="Daftar Akun dan Pemetaan Peran"
        actions={
          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => {
                setImportPreview(null);
                setImportAsnOpen(true);
              }}
              className={`${btnSecondary} flex-1 sm:flex-none`}
            >
              <FileSpreadsheet className="w-4 h-4" />
              Impor Akun ASN (.xlsx)
            </button>
            <button type="button" onClick={() => setCreatingAkun(true)} className={`${btnPrimary} flex-1 sm:flex-none`}>
              <UserPlus className="w-4 h-4" />
              Tambah Akun
            </button>
          </div>
        }
      >
        {data.akun.length > 0 ? (
          <>
            <div className="md:hidden divide-y divide-slate-200 -mx-4">
              {data.akun.map((a) => (
                <div key={a.id} className="px-4 py-4 space-y-2.5 tabular-nums">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-semibold text-sm text-slate-900">{a.displayName}</div>
                      <div className="text-xs text-slate-600 break-all">{a.email}</div>
                    </div>
                    <StatusTag
                      label={ROLE_LABELS[a.role] || a.role}
                      tone={a.role === 'admin' ? 'info' : a.role === 'belum' ? 'warn' : 'ok'}
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-mono text-slate-700 bg-slate-50 border border-slate-200 rounded-md px-2 py-1">
                      {a.role === 'opd'
                        ? a.opd || '(OPD belum dipilih)'
                        : a.role === 'asn'
                        ? a.nip || '(NIP belum diisi)'
                        : 'Akses lintas OPD / menunggu peran'}
                    </span>
                    {a.mustChangePassword && <StatusTag label="Wajib ganti sandi" tone="warn" />}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    <button type="button" onClick={() => openEditAkun(a)} className={`${btnAltSm} flex-1`}>
                      Atur Peran
                    </button>
                    {a.id !== data.me.id && (
                      <>
                        <button
                          type="button"
                          onClick={() => setResettingAkun(a)}
                          className={`${btnAltSm} flex-1`}
                          title="Buat kata sandi sementara baru dan hentikan sesi aktif"
                        >
                          <KeyRound className="w-3.5 h-3.5" />
                          Reset Sandi
                        </button>
                        <button type="button" onClick={() => setDeletingAkun(a)} className={btnDangerSm}>
                          Hapus
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="hidden md:block">
              <TableScroll>
                <table className="w-full min-w-[760px] text-sm text-left tabular-nums">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                      <th className="py-2.5 px-3">Nama Tampilan</th>
                      <th className="py-2.5 px-3">Email</th>
                      <th className="py-2.5 px-3">Peran & Status Sandi</th>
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
                          <div className="flex flex-wrap items-center gap-1.5">
                            <StatusTag
                              label={ROLE_LABELS[a.role] || a.role}
                              tone={a.role === 'admin' ? 'info' : a.role === 'belum' ? 'warn' : 'ok'}
                            />
                            {a.mustChangePassword && (
                              <StatusTag label="Wajib ganti sandi" tone="warn" />
                            )}
                          </div>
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
                              <>
                                <button
                                  type="button"
                                  onClick={() => setResettingAkun(a)}
                                  className={btnAltSm}
                                  title="Buat kata sandi sementara baru dan hentikan sesi aktif"
                                >
                                  <KeyRound className="w-3.5 h-3.5" />
                                  Atur Ulang Sandi
                                </button>
                                <button type="button" onClick={() => setDeletingAkun(a)} className={btnDangerSm}>
                                  Hapus
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </TableScroll>
            </div>
          </>
        ) : (
          <EmptyState title="Belum ada akun terdaftar" />
        )}
      </CardPanel>

      <CardPanel
        title="Notifikasi Email Opsional (Resend / Brevo)"
        actions={
          <button
            type="button"
            disabled={sendingEmail}
            onClick={handleSendEmailSummary}
            className={btnSecondary}
          >
            <Send className="w-4 h-4" />
            {sendingEmail ? 'Memproses...' : 'Kirim Ringkasan Notifikasi Sekarang'}
          </button>
        }
      >
        <div className="flex flex-wrap items-center gap-2 mb-3">
          <Mail className="w-4 h-4 text-blue-900 shrink-0" />
          <span className="text-sm font-medium text-slate-800">Status Layanan Email Server:</span>
          {emailStatus ? (
            <StatusTag
              label={
                emailStatus.configured
                  ? `Aktif (${emailStatus.provider.toUpperCase()})`
                  : 'Hanya Notifikasi Dalam Aplikasi'
              }
              tone={emailStatus.configured ? 'ok' : 'neutral'}
            />
          ) : (
            <StatusTag label="Memeriksa..." tone="neutral" />
          )}
        </div>
        <p className="text-xs text-slate-600 leading-relaxed">
          Jika variabel lingkungan <span className="font-mono">EMAIL_PROVIDER</span>,{' '}
          <span className="font-mono">EMAIL_API_KEY</span>, dan <span className="font-mono">EMAIL_FROM</span> diatur di server beserta daftar penerima di bawah, Admin dapat mengirimkan ringkasan tahapan terlambat dan klarifikasi OPD terbuka melalui email. Jika tidak dikonfigurasi, sistem tetap berjalan normal dalam mode notifikasi dalam aplikasi.
        </p>
        {emailLastResult && (
          <div className="mt-3 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs text-blue-900">
            {emailLastResult}
          </div>
        )}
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
            <div className="sm:col-span-2 lg:col-span-3">
              <label htmlFor="cf-notif-email" className="block text-xs font-semibold text-slate-700 mb-1">
                Penerima Email Ringkasan Notifikasi (pisahkan koma, opsional)
              </label>
              <input
                id="cf-notif-email"
                type="text"
                value={formConf.notifEmailPenerima || ''}
                onChange={(e) => setFormConf({ ...formConf, notifEmailPenerima: e.target.value })}
                placeholder="Mis. kabid.bangkom@dairikab.go.id, sekretariat.corpu@dairikab.go.id"
                className={`${inputCls} font-mono`}
              />
            </div>
          </div>

          <div className="border-t border-slate-200 pt-4">
            <h3 className="text-sm font-bold text-slate-900 mb-3">
              Parameter Aturan Hitung (Usulan Tim BKPSDM)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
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

      {/* Modal Atur Peran */}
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

      {/* Modal Hapus Akun */}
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

      {/* Modal Konfirmasi Atur Ulang Sandi */}
      <ConfirmModal
        open={Boolean(resettingAkun)}
        title="Atur Ulang Kata Sandi Pengguna?"
        message={`Server akan membuat kata sandi sementara baru (12 karakter) untuk "${resettingAkun?.displayName}" (${resettingAkun?.email}), mengakhiri seluruh sesi masuknya saat ini, dan mewajibkannya mengganti kata sandi saat masuk kembali.`}
        confirmLabel="Ya, atur ulang sandi"
        busy={busy}
        onCancel={() => setResettingAkun(null)}
        onConfirm={handleResetUserPassword}
      />

      {/* Modal Tambah Akun Baru (dengan sandi sementara otomatis dari server) */}
      <ModalDialog
        open={creatingAkun}
        title="Tambah Akun Pengguna Baru"
        onClose={() => setCreatingAkun(false)}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleCreateAkun} className="space-y-3.5">
          <NoticeBox tone="info">
            Server akan membuatkan <strong>kata sandi sementara 12 karakter</strong> secara acak. Pengguna wajib mengganti kata sandi tersebut saat pertama kali masuk.
          </NoticeBox>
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
              {busy ? 'Membuat...' : 'Buat Akun'}
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Modal Tampil Kredensial Sementara (Sekali Tampil) */}
      <ModalDialog
        open={Boolean(tempCredModal)}
        title={tempCredModal?.title || 'Kredensial Sementara'}
        onClose={() => setTempCredModal(null)}
        maxWidth="max-w-md"
      >
        {tempCredModal && (
          <div className="space-y-3.5">
            <NoticeBox tone="warn">
              Salin atau catat kata sandi sementara di bawah ini sekarang. Demi keamanan, kata sandi sementara tidak disimpan dalam bentuk teks biasa dan tidak dapat dilihat lagi setelah jendela ini ditutup.
            </NoticeBox>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-2 text-sm">
              <div>
                <div className="text-xs text-slate-500">Nama Pengguna</div>
                <div className="font-semibold text-slate-900">{tempCredModal.displayName}</div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Email Masuk</div>
                <div className="font-mono text-slate-900">{tempCredModal.email}</div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Kata Sandi Sementara</div>
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mt-1">
                  <code className="px-2.5 py-2 rounded-lg bg-white border border-slate-300 font-mono text-base font-bold text-blue-950 select-all break-all text-center sm:text-left">
                    {tempCredModal.tempPassword}
                  </code>
                  <button
                    type="button"
                    onClick={async () => {
                      await navigator.clipboard.writeText(tempCredModal.tempPassword);
                      setCopiedCred(true);
                      onNotify('Kata sandi sementara disalin ke papan klip.');
                    }}
                    className={`${btnSecondary} w-full sm:w-auto`}
                  >
                    {copiedCred ? <Check className="w-4 h-4 text-emerald-700" /> : <Copy className="w-4 h-4" />}
                    {copiedCred ? 'Tersalin' : 'Salin'}
                  </button>
                </div>
              </div>
            </div>
            <div className="flex justify-end">
              <button type="button" onClick={() => setTempCredModal(null)} className={btnPrimary}>
                Tutup
              </button>
            </div>
          </div>
        )}
      </ModalDialog>

      {/* Modal Impor Massal Akun Pegawai ASN (.xlsx) */}
      <ModalDialog
        open={importAsnOpen}
        title="Impor Massal Akun Pegawai ASN (.xlsx)"
        onClose={() => setImportAsnOpen(false)}
        maxWidth="max-w-2xl"
      >
        <div className="space-y-4">
          <NoticeBox tone="info">
            Unggah berkas Excel berisi kolom <strong>NIP</strong> dan <strong>Email</strong>. Sistem akan mencocokkan NIP ke data Pegawai aktif, menetapkan peran <strong>Pegawai ASN</strong>, dan membuatkan kata sandi sementara acak untuk setiap akun baru.
          </NoticeBox>

          <input
            ref={importFileRef}
            type="file"
            accept=".xlsx,.xls"
            className="hidden"
            onChange={handlePickImportFile}
          />

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => downloadAkunAsnTemplateXlsx(data.pegawai)}
              className={btnSecondary}
            >
              <Download className="w-4 h-4" />
              Unduh Template (.xlsx)
            </button>
            <button
              type="button"
              onClick={() => importFileRef.current?.click()}
              className={btnPrimary}
            >
              <Upload className="w-4 h-4" />
              Pilih Berkas Excel (.xlsx)
            </button>
          </div>

          {importPreview && (
            <div className="space-y-3 pt-2 border-t border-slate-200">
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                <StatusTag label={`${importPreview.rows.length} akun siap dibuat`} tone="ok" />
                {importPreview.warns.length > 0 && (
                  <StatusTag label={`${importPreview.warns.length} dilewati (sudah punya akun)`} tone="warn" />
                )}
                {importPreview.errs.length > 0 && (
                  <StatusTag label={`${importPreview.errs.length} baris bermasalah`} tone="bad" />
                )}
              </div>

              {importPreview.errs.length > 0 && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-900 max-h-32 overflow-y-auto space-y-1">
                  {importPreview.errs.slice(0, 20).map((e, i) => (
                    <div key={i}>{e}</div>
                  ))}
                </div>
              )}

              {importPreview.warns.length > 0 && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 max-h-28 overflow-y-auto space-y-1">
                  {importPreview.warns.slice(0, 20).map((w, i) => (
                    <div key={i}>{w}</div>
                  ))}
                </div>
              )}

              {importPreview.rows.length > 0 && (
                <>
                  <div className="md:hidden divide-y divide-slate-200 border border-slate-200 rounded-lg max-h-60 overflow-y-auto">
                    {importPreview.rows.slice(0, 50).map((r) => (
                      <div key={r.nip} className="p-2.5 text-xs space-y-0.5">
                        <div className="font-semibold text-slate-900">{r.nama}</div>
                        <div className="font-mono text-slate-600">{r.nip} · {r.email}</div>
                        <div className="text-slate-500">{r.opd}</div>
                      </div>
                    ))}
                  </div>
                  <div className="hidden md:block">
                    <TableScroll>
                      <table className="w-full min-w-[540px] text-xs text-left">
                        <thead>
                          <tr className="border-b border-slate-200 bg-slate-50 font-semibold text-slate-600">
                            <th className="py-2 px-2.5">NIP</th>
                            <th className="py-2 px-2.5">Nama Pegawai</th>
                            <th className="py-2 px-2.5">OPD</th>
                            <th className="py-2 px-2.5">Email Masuk</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {importPreview.rows.slice(0, 50).map((r) => (
                            <tr key={r.nip}>
                              <td className="py-1.5 px-2.5 font-mono">{r.nip}</td>
                              <td className="py-1.5 px-2.5 font-medium text-slate-900">{r.nama}</td>
                              <td className="py-1.5 px-2.5 text-slate-600">{r.opd}</td>
                              <td className="py-1.5 px-2.5 font-mono text-slate-800">{r.email}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </TableScroll>
                  </div>
                </>
              )}

              <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
                <button type="button" onClick={() => setImportAsnOpen(false)} className={btnSecondary}>
                  Batal
                </button>
                <button
                  type="button"
                  disabled={busy || importPreview.rows.length === 0}
                  onClick={handleConfirmImportAsn}
                  className={btnPrimary}
                >
                  {busy ? 'Mengimpor...' : `Buat ${importPreview.rows.length} Akun ASN`}
                </button>
              </div>
            </div>
          )}
        </div>
      </ModalDialog>

      {/* Modal Hasil Impor Akun ASN & Unduh Kredensial */}
      <ModalDialog
        open={Boolean(importResult)}
        title="Hasil Impor Akun Pegawai ASN"
        onClose={() => setImportResult(null)}
        maxWidth="max-w-2xl"
      >
        {importResult && (
          <div className="space-y-4">
            <NoticeBox tone={importResult.inserted > 0 ? 'warn' : 'info'}>
              <strong>{importResult.inserted} akun berhasil dibuat</strong> ({importResult.skipped} dilewati). Unduh daftar kredensial di bawah sekarang karena kata sandi sementara hanya ditampilkan satu kali.
            </NoticeBox>

            {importResult.createdAccounts.length > 0 && (
              <>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => exportAkunKredensialXlsx(importResult.createdAccounts)}
                    className={`${btnPrimary} w-full sm:w-auto`}
                  >
                    <Download className="w-4 h-4" />
                    Unduh Kredensial (.xlsx)
                  </button>
                </div>
                <div className="md:hidden divide-y divide-slate-200 border border-slate-200 rounded-lg max-h-60 overflow-y-auto">
                  {importResult.createdAccounts.map((acc) => (
                    <div key={acc.id} className="p-2.5 text-xs space-y-1">
                      <div className="font-semibold text-slate-900">{acc.nama}</div>
                      <div className="font-mono text-slate-600">{acc.nip} · {acc.email}</div>
                      <div className="font-mono font-bold text-blue-950 bg-slate-50 border border-slate-200 rounded px-2 py-1 inline-block">
                        {acc.tempPassword}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="hidden md:block">
                  <TableScroll>
                    <table className="w-full min-w-[580px] text-xs text-left">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50 font-semibold text-slate-600">
                          <th className="py-2 px-2.5">NIP</th>
                          <th className="py-2 px-2.5">Nama</th>
                          <th className="py-2 px-2.5">Email</th>
                          <th className="py-2 px-2.5">Sandi Sementara</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {importResult.createdAccounts.map((acc) => (
                          <tr key={acc.id}>
                            <td className="py-1.5 px-2.5 font-mono">{acc.nip}</td>
                            <td className="py-1.5 px-2.5 font-medium text-slate-900">{acc.nama}</td>
                            <td className="py-1.5 px-2.5 font-mono">{acc.email}</td>
                            <td className="py-1.5 px-2.5 font-mono font-bold text-blue-950">{acc.tempPassword}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </TableScroll>
                </div>
              </>
            )}

            <div className="flex justify-end">
              <button type="button" onClick={() => setImportResult(null)} className={btnSecondary}>
                Tutup
              </button>
            </div>
          </div>
        )}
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
