import React, { useState } from 'react';
import { Eye, EyeOff, KeyRound, ShieldCheck } from 'lucide-react';
import { CardPanel, NoticeBox, PageHeader, btnPrimary, inputCls } from '../components/Ui.js';
import { dataProvider } from '../services/dataProvider.js';
import type { AkunItem } from '../types/simKompetensi.js';

export function GantiSandiView({
  user,
  forced = false,
  onChanged,
  onNotify,
}: {
  user: AkunItem;
  forced?: boolean;
  onChanged: (updatedUser: AkunItem) => void;
  onNotify: (msg: string) => void;
}) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCur, setShowCur] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConf, setShowConf] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!currentPassword || !newPassword || !confirmPassword) {
      setErrorMsg('Semua kolom kata sandi wajib diisi.');
      return;
    }
    if (newPassword.length < 10) {
      setErrorMsg('Kata sandi baru minimal 10 karakter.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg('Konfirmasi kata sandi baru tidak cocok.');
      return;
    }
    if (newPassword === currentPassword) {
      setErrorMsg('Kata sandi baru harus berbeda dari kata sandi saat ini.');
      return;
    }

    setBusy(true);
    try {
      const res = await dataProvider.changePassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      onNotify('Kata sandi berhasil diperbarui.');
      onChanged(res.user);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal memperbarui kata sandi.';
      setErrorMsg(msg);
      onNotify(msg);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto">
      <PageHeader
        title="Ganti Kata Sandi"
        subtitle={`Pengaturan keamanan kata sandi untuk akun ${user.displayName} (${user.email})`}
      />

      {forced && (
        <NoticeBox tone="warn">
          <strong>Wajib Ganti Kata Sandi Sementara:</strong> Akun Anda menggunakan kata sandi sementara yang dibuat oleh Admin BKPSDM. Silakan buat kata sandi pribadi baru (minimal 10 karakter) sebelum mengakses modul SIBAKO lainnya.
        </NoticeBox>
      )}

      <CardPanel title="Formulir Perubahan Kata Sandi">
        <form onSubmit={handleSubmit} className="space-y-4">
          {errorMsg && (
            <div
              role="alert"
              className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-900"
            >
              {errorMsg}
            </div>
          )}

          <div>
            <label htmlFor="gs-cur" className="block text-xs font-semibold text-slate-700 mb-1.5">
              {forced ? 'Kata Sandi Sementara Saat Ini *' : 'Kata Sandi Saat Ini *'}
            </label>
            <div className="relative">
              <input
                id="gs-cur"
                type={showCur ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Masukkan kata sandi saat ini"
                className={`${inputCls} pr-11`}
              />
              <button
                type="button"
                onClick={() => setShowCur((v) => !v)}
                aria-label={showCur ? 'Sembunyikan kata sandi saat ini' : 'Tampilkan kata sandi saat ini'}
                className="absolute right-0 top-0 h-full w-11 inline-flex items-center justify-center text-slate-500 hover:text-slate-800 rounded-r-lg"
              >
                {showCur ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="gs-new" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Kata Sandi Baru (minimal 10 karakter) *
            </label>
            <div className="relative">
              <input
                id="gs-new"
                type={showNew ? 'text' : 'password'}
                required
                minLength={10}
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimal 10 karakter"
                className={`${inputCls} pr-11`}
              />
              <button
                type="button"
                onClick={() => setShowNew((v) => !v)}
                aria-label={showNew ? 'Sembunyikan kata sandi baru' : 'Tampilkan kata sandi baru'}
                className="absolute right-0 top-0 h-full w-11 inline-flex items-center justify-center text-slate-500 hover:text-slate-800 rounded-r-lg"
              >
                {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="gs-conf" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Ulangi Kata Sandi Baru *
            </label>
            <div className="relative">
              <input
                id="gs-conf"
                type={showConf ? 'text' : 'password'}
                required
                minLength={10}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Ketik ulang kata sandi baru"
                className={`${inputCls} pr-11`}
              />
              <button
                type="button"
                onClick={() => setShowConf((v) => !v)}
                aria-label={showConf ? 'Sembunyikan konfirmasi sandi' : 'Tampilkan konfirmasi sandi'}
                className="absolute right-0 top-0 h-full w-11 inline-flex items-center justify-center text-slate-500 hover:text-slate-800 rounded-r-lg"
              >
                {showConf ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 text-xs text-slate-600 flex items-start gap-2.5 leading-relaxed">
            <ShieldCheck className="w-4 h-4 text-blue-800 shrink-0 mt-0.5" />
            <span>
              Gunakan kombinasi huruf besar, huruf kecil, angka, dan simbol yang mudah Anda ingat tetapi sulit ditebak.
            </span>
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end pt-1">
            <button type="submit" disabled={busy} className={btnPrimary}>
              <KeyRound className="w-4 h-4" />
              {busy ? 'Menyimpan...' : 'Simpan Kata Sandi Baru'}
            </button>
          </div>
        </form>
      </CardPanel>
    </div>
  );
}
