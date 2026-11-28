# Deploy SIBAKO Dairi ke Vercel + Supabase

## Cara kerjanya
- **Frontend** (Vite) dibuild menjadi file statis oleh Vercel.
- **Backend** (Express, `server/app.ts`) berjalan sebagai **Vercel Function** lewat `api/index.ts`; `vercel.json` mengarahkan semua `/api/*` ke sana.
- **Data** disimpan di **Postgres Supabase** (tabel `app_state` dan `app_blobs`, dibuat otomatis, RLS aktif). Berkas JSON lokal (`data/`) hanya dipakai saat `npm run dev` di komputer sendiri.
- `server.ts` (root) hanya runner untuk dev/lokal; tidak dipakai di Vercel.

## Environment Variables (Vercel → Settings → Environment Variables)
| Nama | Wajib | Keterangan |
| --- | --- | --- |
| `DATABASE_URL` | Ya | Supabase → Connect → **Transaction pooler** (port 6543). Jangan pakai koneksi langsung `db.<ref>.supabase.co` (IPv6-only, tidak dapat dijangkau Vercel). Password di-URL-encode. |
| `SESSION_SECRET` | Ya | Minimal 32 karakter acak, mis. `openssl rand -hex 32`. |
| `ADMIN_EMAIL` | Ya (awal) | Email akun Admin BKPSDM pertama. |
| `ADMIN_INITIAL_PASSWORD` | Ya (awal) | Minimal 10 karakter. Dipakai hanya bila belum ada akun sama sekali. |
| `ADMIN_PASSCODE`, `ALLOWED_REGISTER_DOMAINS`, `GEMINI_API_KEY` | Opsional | Lihat `.env.example`. |

Setelah mengubah env var, lakukan **Redeploy** (env var hanya terbaca pada deployment baru).

## Catatan operasional
- Request pertama membuat tabel dan mengisi **data contoh fiktif** (berlabel demo). Hapus lewat menu Admin → "Hapus data contoh" sebelum dipakai data nyata.
- Bila deploy awal tanpa `ADMIN_EMAIL`/`ADMIN_INITIAL_PASSWORD`, cukup isi lalu Redeploy; admin dibuat otomatis selama belum ada akun.
- Batas unggah lampiran di Vercel **3 MB** (batas body fungsi 4,5 MB). Di lokal tetap 5 MB.
- `vercel.json` menempatkan fungsi di region `sin1` (Singapura). Samakan dengan region proyek Supabase Anda agar cepat.
- Pembatasan percobaan login (5x/15 menit) tersimpan di memori per instans fungsi, sehingga hanya penghambat dasar di lingkungan serverless.
- Pesan galat konfigurasi/DB tampil langsung di layar login (bukan 404). Detail teknis ada di Vercel → Logs.
