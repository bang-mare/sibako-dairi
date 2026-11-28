import React, { useEffect, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import type { AuthPublicConfig, AuthSession } from '../types/simKompetensi.js';
import { dataProvider } from '../services/dataProvider.js';
import { btnPrimary, inputCls, NoticeBox } from '../components/Ui.js';

export function LoginView({ onSuccess }: { onSuccess: (session: AuthSession) => void }) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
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
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-6 sm:py-10 px-3.5 sm:px-6">
      <div className="max-w-lg w-full mx-auto">
        <div className="bg-white border border-slate-200 rounded-xl shadow-xs p-4 sm:p-6">
          <div className="mb-5">
            <div className="text-xs font-semibold uppercase tracking-wider text-blue-900">
              BKPSDM Kabupaten Dairi
            </div>
            <h1 className="text-2xl font-bold text-slate-900 mt-1">SIBAKO Dairi</h1>
            <p className="text-sm text-slate-600 mt-1">
              Sistem Informasi Pengembangan Kompetensi (SIBAKO) untuk penyusunan HCDP Instansi (5 Tahun) dan Individual Development Plan (IDP) ASN.
            </p>
          </div>

          <NoticeBox tone="info">
            Layanan Firebase belum diaktifkan pada lingkungan ini. Sistem berjalan menggunakan{' '}
            <strong>lapisan penyimpanan lokal terotentikasi</strong> dengan token Bearer dan penegakan hak akses di server.
          </NoticeBox>

          <div className="flex border-b border-slate-200 mb-4">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`px-4 py-2 text-sm font-semibold border-b-2 -mb-px ${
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
              className={`px-4 py-2 text-sm font-semibold border-b-2 -mb-px ${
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
            <form onSubmit={handleSubmit} className="space-y-3.5">
              {mode === 'register' && (
                <>
                  <NoticeBox tone="info">
                    Pendaftaran mandiri hanya terbuka untuk domain:{' '}
                    <span className="font-mono font-semibold">{authConfig.allowedDomains.join(', ')}</span>.
                  </NoticeBox>
                  <div>
                    <label htmlFor="auth-name" className="block text-xs font-semibold text-slate-700 mb-1">
                      Nama Lengkap *
                    </label>
                    <input
                      id="auth-name"
                      type="text"
                      required
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      className={inputCls}
                      placeholder="Mis. Analis SDMA"
                    />
                  </div>
                </>
              )}

              <div>
                <label htmlFor="auth-email" className="block text-xs font-semibold text-slate-700 mb-1">
                  Email Instansi / Akun *
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={inputCls}
                  placeholder="nama@dairi.go.id"
                />
              </div>

              <div>
                <label htmlFor="auth-pass" className="block text-xs font-semibold text-slate-700 mb-1">
                  Kata Sandi *
                </label>
                <input
                  id="auth-pass"
                  type="password"
                  required
                  minLength={mode === 'register' ? 10 : undefined}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={inputCls}
                  placeholder={mode === 'register' ? 'Minimal 10 karakter' : 'Masukkan kata sandi'}
                />
              </div>

              {mode === 'register' && authConfig.adminPasscodeEnabled && (
                <div>
                  <label htmlFor="auth-code" className="block text-xs font-semibold text-slate-700 mb-1">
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
  );
}
