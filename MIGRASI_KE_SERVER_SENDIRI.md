# Panduan Migrasi Basis Data dari Supabase ke Server Sendiri (Diskominfo Kab. Dairi)

Aplikasi **SIBAKO Dairi** dibangun dengan standar **PostgreSQL 14 ke atas** murni (tanpa fungsi khusus vendor seperti `auth.uid()`, tanpa Supabase Auth/Storage/Realtime). Karena itu, perpindahan dari Supabase ke server PostgreSQL mandiri di Diskominfo Kabupaten Dairi dapat dilakukan **tanpa mengubah satu baris kode aplikasi pun**.

---

## Ringkasan 6 Langkah Migrasi

### Langkah 1 — Cadangkan (Backup) Basis Data dari Supabase
Pastikan `postgresql-client` (`pg_dump` versi 14+) terpasang di komputer/server admin dan `DATABASE_URL` pada `.env` masih mengarah ke **Direct Connection / Session Pooler URI** proyek Supabase Anda (`PGSSLMODE="require"`).

Jalankan skrip pencadangan:
```bash
bash scripts/backup.sh
```
Berkas arsip terkompresi akan tersimpan di `backups/sibako_dairi_YYYYMMDD_HHMMSS.dump`.

*(Alternatif bila memakai `pg_dump` langsung: `pg_dump --format=custom --no-owner --no-acl -f sibako_backup.dump "$SUPABASE_DATABASE_URL"`.)*

---

### Langkah 2 — Siapkan PostgreSQL 14+ di Server Diskominfo Kabupaten Dairi
Pada server Linux Diskominfo (PostgreSQL 14 atau lebih baru):
1. Buat pengguna basis data aplikasi khusus (non-superuser) dan basis data baru, misalnya `sibako_app` dan `sibako_dairi`.
2. Catat string koneksi PostgreSQL lokal/intranet baru, misalnya:
   `postgresql://sibako_app:KATA_SANDI_KUAT@127.0.0.1:5432/sibako_dairi`
3. Pastikan akses jaringan hanya dibuka untuk server aplikasi Node.js/Express (bukan publik).

---

### Langkah 3 — Pasang Skema Standar & Kebijakan Keamanan (RLS)
Pada basis data kosong di server Diskominfo, Anda dapat memakai runner migrasi otomatis atau menjalankan berkas SQL langsung via `psql`:

- **Cara A (Melalui `scripts/migrate.ts`)**:
  Atur sementara `DATABASE_URL` ke server Diskominfo (dan `PGSSLMODE=""` untuk LAN lokal), lalu jalankan:
  ```bash
  npm run db:migrate -- --policies
  ```
- **Cara B (Melalui `psql` langsung)**:
  Jalankan berurutan:
  1. `db/schema.sql` (berisi skema lengkap migrasi `0001` s.d. `0004`)
  2. `db/policies/0001_rls_policies.sql` (mengaktifkan RLS di seluruh 21 tabel)

---

### Langkah 4 — Pulihkan (Restore) Data ke Server Diskominfo
Arahkan `DATABASE_URL` pada `.env` (atau variabel shell sementara) ke server PostgreSQL Diskominfo, lalu jalankan:
```bash
bash scripts/restore.sh backups/sibako_dairi_YYYYMMDD_HHMMSS.dump
```
Ketik `PULIHKAN` saat diminta konfirmasi.

*(Catatan: Berkas `db/policies/0001_rls_policies.sql` dapat dijalankan ulang setelah restore bila ingin memastikan kebijakan RLS aktif penuh.)*

---

### Langkah 5 — Ubah Konfigurasi `.env` (Tanpa Mengubah Kode Aplikasi)
Buka berkas `.env` di server produksi dan ubah bagian basis data menjadi:
```env
DB_DRIVER="postgres"
DATABASE_URL="postgresql://sibako_app:KATA_SANDI_KUAT@127.0.0.1:5432/sibako_dairi"
PGSSLMODE="disable"

# Kosongkan kredensial Supabase karena tidak lagi dipakai
SUPABASE_URL=""
SUPABASE_SERVICE_ROLE_KEY=""
```
Pastikan variabel keamanan lain tetap terisi (`SESSION_SECRET`, `APP_URL`, `ALLOWED_CORS_ORIGINS`, dll.).

---

### Langkah 6 — Mulai Ulang Server Aplikasi & Verifikasi Integritas Data
1. Bangun frontend dan jalankan ulang server Express (`npm run build && npm start`, atau `pm2 restart sibako-dairi` / `systemctl restart sibako-dairi`).
2. Jalankan pemeriksaan integritas seluruh 21 tabel:
   ```bash
   npm run db:verify
   ```
   atau jalankan `db/maintenance/verify.sql` melalui `psql`.
3. Pastikan hasil verifikasi menunjukkan:
   - Seluruh **21 tabel** memiliki jumlah baris yang sama dengan sebelum migrasi.
   - Pemeriksaan anomali (`pegawai_nip_duplikat`, `akun_email_duplikat`, `*_tanpa_pegawai`, `*_yatim`) semuanya bernilai **0**.
   - Pengujian login Admin BKPSDM, Admin OPD, dan Pegawai ASN berjalan normal.
