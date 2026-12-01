import React, { useEffect, useState } from 'react';
import { Eye, EyeOff, Landmark, ShieldCheck } from 'lucide-react';
import type { AuthPublicConfig, AuthSession } from '../types/simKompetensi.js';
import { dataProvider } from '../services/dataProvider.js';
import { btnPrimary, inputCls, NoticeBox } from '../components/Ui.js';

export function LoginView({ onSuccess }: { onSuccess: (session: AuthSession) => void }) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [adminPasscode, setAdminPasscode] = useState('');
  const [authConfig, setAuthConfig] = useState<AuthPublicConfig>({
    selfRegistrationOpen: false,
    allowedDomains: [],
    adminPasscodeEnabled: false,
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    dataProvider
      .getAuthConfig()
      .then((cfg) => {
        if (active) setAuthConfig(cfg);
      })
      .catch(() => {
        // Biarkan default tertutup bila server belum merespons
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (mode === 'register') {
      if (!authConfig.selfRegistrationOpen) {
        setError('Pendaftaran mandiri saat ini ditutup. Hubungi Admin BKPSDM untuk pembuatan akun.');
        return;
      }
      if (password.length < 10) {
        setError('Kata sandi minimal 10 karakter.');
        return;
      }
    }

    setBusy(true);
    try {
      const session =
        mode === 'login'
          ? await dataProvider.login(email, password)
          : await dataProvider.register({
              email,
              displayName,
              password,
              adminPasscode: authConfig.adminPasscodeEnabled ? adminPasscode : undefined,
            });
      onSuccess(session);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal masuk ke sistem.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between py-6 sm:py-10 px-3.5 sm:px-6">
      <div className="flex-1 flex items-center justify-center">
        <div className="max-w-md w-full">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-xs p-5 sm:p-7">
            <div className="flex items-start gap-3 mb-5">
              <div
                className="w-10 h-10 rounded-xl bg-blue-900 text-white flex items-center justify-center shrink-0 mt-0.5"
                aria-hidden="true"
              >
                <Landmark className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-semibold uppercase tracking-wider text-blue-900">
                  BKPSDM Kabupaten Dairi
                </div>
                <h1 className="text-2xl font-bold text-slate-900 mt-0.5 tracking-tight">SIBAKO Dairi</h1>
              </div>
            </div>

            <p className="text-sm text-slate-600 leading-relaxed mb-5">
              Sistem Informasi Pengembangan Kompetensi untuk penyusunan HCDP Instansi (5 Tahun) dan Individual Development Plan (IDP) ASN.
            </p>

            <div className="flex border-b border-slate-200 mb-5">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                }}
                className={`flex-1 sm:flex-none px-4 py-2.5 min-h-[44px] text-sm font-semibold border-b-2 -mb-px transition-colors ${
                  mode === 'login'
                    ? 'border-blue-900 text-blue-900'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                Masuk Akun
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError('');
                }}
                className={`flex-1 sm:flex-none px-4 py-2.5 min-h-[44px] text-sm font-semibold border-b-2 -mb-px transition-colors ${
                  mode === 'register'
                    ? 'border-blue-900 text-blue-900'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                Daftar Akun Baru
              </button>
            </div>

            {error && <NoticeBox tone="bad">{error}</NoticeBox>}

            {mode === 'register' && !authConfig.selfRegistrationOpen ? (
              <NoticeBox tone="warn">
                Pendaftaran akun mandiri saat ini <strong>ditutup</strong> oleh Admin BKPSDM. Silakan hubungi Analis SDMA / Admin BKPSDM Kabupaten Dairi untuk pembuatan akun atau aktivasi domain email instansi.
              </NoticeBox>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                {mode === 'register' && (
                  <>
                    <NoticeBox tone="info">
                      Pendaftaran mandiri terbuka untuk domain:{' '}
                      <span className="font-mono font-semibold">{authConfig.allowedDomains.join(', ')}</span>.
                    </NoticeBox>
                    <div>
                      <label htmlFor="auth-name" className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Nama Lengkap *
                      </label>
                      <input
                        id="auth-name"
                        type="text"
                        required
                        autoComplete="name"
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        className={inputCls}
                        placeholder="Mis. Analis SDMA"
                      />
                    </div>
                  </>
                )}

                <div>
                  <label htmlFor="auth-email" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Email Instansi / Akun *
                  </label>
                  <input
                    id="auth-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={inputCls}
                    placeholder="nama@dairi.go.id"
                  />
                </div>

                <div>
                  <label htmlFor="auth-pass" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Kata Sandi *
                  </label>
                  <div className="relative">
                    <input
                      id="auth-pass"
                      type={showPassword ? 'text' : 'password'}
                      required
                      autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                      minLength={mode === 'register' ? 10 : undefined}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className={`${inputCls} pr-11`}
                      placeholder={mode === 'register' ? 'Minimal 10 karakter' : 'Masukkan kata sandi'}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                      className="absolute right-0 top-0 h-full w-11 inline-flex items-center justify-center text-slate-500 hover:text-slate-800 rounded-r-lg"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {mode === 'register' && authConfig.adminPasscodeEnabled && (
                  <div>
                    <label htmlFor="auth-code" className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Kode Aktivasi Admin (opsional, khusus Admin BKPSDM)
                    </label>
                    <input
                      id="auth-code"
                      type="password"
                      value={adminPasscode}
                      onChange={(e) => setAdminPasscode(e.target.value)}
                      className={inputCls}
                      placeholder="Kosongkan jika bukan Admin awal"
                    />
                  </div>
                )}

                <button type="submit" disabled={busy} className={`${btnPrimary} w-full justify-center`}>
                  <ShieldCheck className="w-4 h-4" />
                  {busy ? 'Memproses...' : mode === 'login' ? 'Masuk ke Sistem' : 'Daftarkan Akun'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>

      <footer className="mt-6 text-center text-xs text-slate-500">
        Pemerintah Kabupaten Dairi · Badan Kepegawaian dan Pengembangan Sumber Daya Manusia
      </footer>
    </div>
  );
}
