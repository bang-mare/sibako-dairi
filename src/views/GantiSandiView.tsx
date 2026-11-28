import React, { useState } from 'react';
import { KeyRound, ShieldCheck } from 'lucide-react';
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
            <label htmlFor="gs-cur" className="block text-xs font-semibold text-slate-700 mb-1">
              {forced ? 'Kata Sandi Sementara Saat Ini *' : 'Kata Sandi Saat Ini *'}
            </label>
            <input
              id="gs-cur"
              type="password"
              required
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Masukkan kata sandi saat ini"
              className={inputCls}
            />
          </div>

          <div>
            <label htmlFor="gs-new" className="block text-xs font-semibold text-slate-700 mb-1">
              Kata Sandi Baru (minimal 10 karakter) *
            </label>
            <input
              id="gs-new"
              type="password"
              required
              minLength={10}
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Minimal 10 karakter"
              className={inputCls}
            />
          </div>

          <div>
            <label htmlFor="gs-conf" className="block text-xs font-semibold text-slate-700 mb-1">
              Ulangi Kata Sandi Baru *
            </label>
            <input
              id="gs-conf"
              type="password"
              required
              minLength={10}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Ketik ulang kata sandi baru"
              className={inputCls}
            />
          </div>

          <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 text-xs text-slate-600 flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 text-blue-800 shrink-0 mt-0.5" />
            <span>
              Gunakan kombinasi huruf besar, huruf kecil, angka, dan simbol yang mudah Anda ingat tetapi sulit ditebak.
            </span>
          </div>

          <div className="flex justify-end pt-1">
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
