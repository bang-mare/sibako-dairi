# Panduan Pemasangan SIBAKO Dairi (Untuk Tim IT Diskominfo)

Dokumen ini memandu tim pengelola server di **Dinas Komunikasi dan Informatika (Diskominfo) Kabupaten Dairi** untuk memasang, menjalankan, mencadangkan, dan memperbarui aplikasi **SIBAKO (Sistem Informasi Pengembangan Kompetensi)** di server mandiri maupun dengan Docker.

---

## 1. Kebutuhan Server Minimal

| Komponen | Spesifikasi Minimal | Rekomendasi |
| --- | --- | --- |
| Sistem Operasi | Ubuntu 22.04 LTS / Debian 12 (64-bit) | Ubuntu 24.04 LTS |
| CPU & Memori | 2 vCPU, 2 GB RAM | 2–4 vCPU, 4 GB RAM |
| Penyimpanan | 20 GB SSD | 40 GB SSD (untuk DB, cadangan, dan unggahan) |
| Runtime Node.js | Node.js 20 LTS + npm 10+ | Node.js 20 LTS atau 22 LTS |
| Basis Data | PostgreSQL 14 ke atas | PostgreSQL 16 |
| Web Proxy / SSL | Nginx atau Caddy + HTTPS (TLS) | Nginx + Let's Encrypt / SSL Pemerintah Daerah |
| Perkakas Tambahan | `git`, `postgresql-client` (`psql`, `pg_dump`, `pg_restore`), `openssl` | — |

> **Catatan:** Seluruh berkas SQL di folder `db/` memakai standar murni **PostgreSQL 14+** tanpa fungsi khusus vendor mana pun, sehingga dapat berjalan langsung di server PostgreSQL internal Diskominfo.

---

## 2. Daftar Variabel Lingkungan (`.env`)

Salin berkas contoh `.env.example` menjadi `.env`, lalu isi nilainya sesuai tabel berikut. **Jangan pernah mengunggah berkas `.env` yang berisi sandi ke Git.**

```bash
cp .env.example .env
```

| Nama Variabel | Wajib? | Fungsi & Contoh Nilai Aman |
| --- | --- | --- |
| `PORT` / `DEFAULT_APP_PORT` | Opsional | Port aplikasi Node.js (bawaan `3000`). |
| `APP_URL` | Ya (Produksi) | Alamat web resmi aplikasi untuk izin CORS, misalnya `https://sibako.dairikab.go.id`. |
| `ALLOWED_CORS_ORIGINS` | Opsional | Daftar alamat tambahan yang diizinkan mengakses API, dipisah koma (tanpa tanda `*`). |
| `DB_DRIVER` | Ya | Isi `postgres` untuk server PostgreSQL Diskominfo. |
| `DATABASE_URL` | Ya | Alamat koneksi PostgreSQL, contoh: `postgresql://sibako_app:KATA_SANDI_KUAT@127.0.0.1:5432/sibako_dairi`. |
| `PGSSLMODE` | Opsional | Isi `disable` (atau kosongkan) jika PostgreSQL berada di server lokal yang sama; isi `require` jika lewat jaringan terenkripsi/cloud. |
| `SESSION_SECRET` | **Wajib** | Kunci rahasia penandatangan sesi login (minimal 32 karakter acak). Server menolak berjalan di mode produksi jika kosong. |
| `ADMIN_EMAIL` | **Wajib saat awal** | Email akun Admin BKPSDM pertama saat basis data masih kosong, misalnya `admin.bkpsdm@dairikab.go.id`. |
| `ADMIN_INITIAL_PASSWORD` | **Wajib saat awal** | Kata sandi awal Admin pertama (minimal 10 karakter). Setelah masuk pertama kali, segera ganti sandi dari menu **Ganti Kata Sandi**. |
| `ADMIN_PASSCODE` | Opsional | Kode aktivasi jika pendaftaran mandiri Admin dibuka. Biarkan kosong `""` agar tidak ada yang bisa mendaftar jadi Admin sendiri. |
| `ALLOWED_REGISTER_DOMAINS` | Opsional | Domain email yang boleh mendaftar mandiri (misal `dairikab.go.id`). **Disarankan dikosongkan (`""`)** di produksi agar hanya Admin BKPSDM yang membuat akun. |
| `EMAIL_PROVIDER` | Opsional | Isi `resend` atau `brevo` jika ingin kirim ringkasan notifikasi lewat email; kosongkan jika cukup notifikasi di aplikasi. |
| `EMAIL_API_KEY` | Opsional | Kunci API Resend/Brevo (diisi hanya jika `EMAIL_PROVIDER` aktif). |
| `EMAIL_FROM` | Opsional | Alamat pengirim email resmi, misalnya `SIBAKO Dairi <no-reply@dairikab.go.id>`. |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY` | Tidak dipakai di mode PostgreSQL mandiri | Biarkan kosong `""`. |

Cara cepat membuat nilai `SESSION_SECRET` yang aman di terminal Linux:

```bash
openssl rand -hex 32
```

---

## 3. Urutan Menjalankan Berkas SQL (Sesuai `db/README_SQL.md`)

Seluruh kode basis data sudah tersedia di folder `db/` dan **harus dijalankan sesuai urutan** berikut:

| Urutan | Berkas SQL | Fungsi | Kapan Dijalankan |
| --- | --- | --- | --- |
| 1 | `db/migrations/0001_init_schema.sql` | Membuat 18 tabel inti, `schema_migrations`, dan pemicu `updated_at`. | Pertama kali |
| 2 | `db/migrations/0002_indexes_and_rls_helpers.sql` | Membuat indeks awal dan fungsi konteks sesi (`app_current_*`). | Setelah langkah 1 |
| 3 | `db/migrations/0003_security_sessions_and_registration.sql` | Menambah tabel pencabutan sesi dan kolom domain pendaftaran. | Setelah langkah 2 |
| 4 | `db/migrations/0004_supabase_evidence_links_and_indexes.sql` | Menambah tautan bukti Google Drive, batas lampiran 1 MB, tabel `sesi`, dan indeks pencarian. | Setelah langkah 3 |
| 5 | `db/migrations/0005_account_passwords_and_backups.sql` | Menambah `must_change_password`, penerima email notifikasi, dan tabel `riwayat_cadangan`. | Setelah langkah 4 |
| 6 | `db/migrations/0006_app_state_store.sql` | Menambah tabel `app_state` & `app_blobs` (keselarasan skema penuh). | Setelah langkah 5 |
| *(Alternatif 1–6)* | `db/schema.sql` | Menggantikan langkah 1–6 dalam satu langkah **jika basis data benar-benar masih kosong**. | Pengganti 1–6 pada DB baru |
| 7 | `db/policies/0001_rls_policies.sql` | Mengaktifkan penguncian keamanan baris (RLS) pada seluruh tabel. | Wajib setelah skema |
| 8 | `db/seed/0001_seed_conf_and_roles.sql` | Mengisi konfigurasi awal aplikasi (`conf.id = 'main'`). | Wajib untuk DB baru |
| 9 *(opsional)* | `db/seed/0002_seed_demo_fiktif.sql` | Mengisi data contoh fiktif untuk pelatihan/uji coba. | Hanya lingkungan latihan |
| 10 | `db/maintenance/verify.sql` | Mengecek jumlah baris 22 tabel operasional dan memastikan anomali = 0. | Setelah selesai / kapan saja |
| *(Sebelum resmi)* | `db/maintenance/clear_demo.sql` | Menghapus seluruh data contoh (`demo = TRUE`) tanpa menghapus akun & pengaturan. | Sebelum pemakaian nyata |

> **Rekomendasi praktis:** Gunakan skrip `npm run db:migrate` daripada menjalankan file migrasi secara manual satu per satu agar tabel `schema_migrations` mencatat versi yang sudah terpasang.

---

## 4. Pemasangan Langsung di Server Linux (Tanpa Docker)

### Langkah A — Siapkan Basis Data PostgreSQL
Masuk ke PostgreSQL sebagai pengguna `postgres` dan buat pengguna khusus aplikasi (`sibako_app`) serta basis data (`sibako_dairi`). Berikan hak akses seperlunya pada skema `public`.

### Langkah B — Unduh Kode, Pasang Paket & Bangun Aplikasi

```bash
git clone <URL_REPOSITORY_SIBAKO> /opt/sibako-dairi
cd /opt/sibako-dairi

# Pasang seluruh dependensi produksi & build
npm ci

# Salin dan edit berkas konfigurasi
cp .env.example .env
nano .env

# Jalankan migrasi skema, kebijakan RLS, dan pengaturan awal (wajib)
npm run db:migrate -- --policies --seed-base

# (Opsional, khusus uji coba) Tambahkan --seed-demo jika ingin mengisi data contoh fiktif:
# npm run db:migrate -- --policies --seed-base --seed-demo

# Verifikasi kesetaraan skema & integritas tabel
npm run db:verify-schema
npm run db:verify

# Bangun berkas antarmuka web (folder dist/)
npm run build
```

### Langkah C — Jalankan sebagai Layanan Sistem (`systemd`)

Buat berkas `/etc/systemd/system/sibako-dairi.service`:

```ini
[Unit]
Description=SIBAKO Dairi - Sistem Informasi Pengembangan Kompetensi
After=network.target postgresql.service

[Service]
Type=simple
User=www-data
WorkingDirectory=/opt/sibako-dairi
Environment=NODE_ENV=production
EnvironmentFile=/opt/sibako-dairi/.env
ExecStart=/usr/bin/npm start
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
```

Pastikan direktori `data/uploads` dan `backups` dapat ditulis oleh pengguna `www-data`, lalu aktifkan layanan:

```bash
sudo mkdir -p /opt/sibako-dairi/data/uploads /opt/sibako-dairi/backups
sudo chown -R www-data:www-data /opt/sibako-dairi/data /opt/sibako-dairi/backups
sudo systemctl daemon-reload
sudo systemctl enable --now sibako-dairi
sudo systemctl status sibako-dairi
```

### Langkah D — Pasang Reverse Proxy Nginx dengan HTTPS

Arahkan domain resmi (misal `sibako.dairikab.go.id`) ke `http://127.0.0.1:3000` menggunakan Nginx dengan sertifikat SSL/TLS aktif dan batas badan permintaan minimal `5m` (`client_max_body_size 5m;`) agar pengunggahan lampiran hingga 1 MB dan impor Excel lancar.

---

## 5. Pemasangan Menggunakan Docker & Docker Compose

Jika Diskominfo memilih kontainer Docker, buat dua berkas berikut di direktori utama projek (`/opt/sibako-dairi`):

### `Dockerfile`

```dockerfile
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
RUN apk add --no-cache postgresql-client bash \
  && addgroup -S sibako && adduser -S sibako -G sibako
COPY package*.json ./
RUN npm ci
COPY --from=builder /app/dist ./dist
COPY server.ts tsconfig.json ./
COPY server ./server
COPY src ./src
COPY db ./db
COPY scripts ./scripts
COPY private_assets ./private_assets
RUN mkdir -p /app/data/uploads /app/backups \
  && chown -R sibako:sibako /app
USER sibako
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/api/health || exit 1
CMD ["npm", "start"]
```

### `docker-compose.yml`

```yaml
services:
  postgres:
    image: postgres:16-alpine
    container_name: sibako-postgres
    restart: unless-stopped
    environment:
      POSTGRES_DB: ${POSTGRES_DB:-sibako_dairi}
      POSTGRES_USER: ${POSTGRES_USER:-sibako_app}
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD:?Isi POSTGRES_PASSWORD di .env}
    volumes:
      - sibako_pgdata:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U ${POSTGRES_USER:-sibako_app} -d ${POSTGRES_DB:-sibako_dairi}"]
      interval: 10s
      timeout: 5s
      retries: 5

  app:
    build: .
    container_name: sibako-app
    restart: unless-stopped
    depends_on:
      postgres:
        condition: service_healthy
    env_file:
      - .env
    environment:
      NODE_ENV: production
      PORT: 3000
      DB_DRIVER: postgres
      PGSSLMODE: disable
      DATABASE_URL: postgresql://${POSTGRES_USER:-sibako_app}:${POSTGRES_PASSWORD}@postgres:5432/${POSTGRES_DB:-sibako_dairi}
    ports:
      - "127.0.0.1:3000:3000"
    volumes:
      - ./data/uploads:/app/data/uploads
      - ./backups:/app/backups

volumes:
  sibako_pgdata:
```

### Menjalankan Docker Compose Pertama Kali

```bash
# 1. Jalankan PostgreSQL dan aplikasi
docker compose up -d --build

# 2. Jalankan migrasi skema, kebijakan RLS, dan pengaturan dasar
docker compose exec app npm run db:migrate -- --policies --seed-base

# 3. Verifikasi tabel & integritas
docker compose exec app npm run db:verify
```

---

## 6. Jadwal Cadangan (Backup) Harian Otomatis & Uji Pemulihan

Repository sudah menyediakan skrip `scripts/backup.sh` dan `scripts/restore.sh`.

### Menjadwalkan Backup Harian (`cron`)

Jalankan `crontab -e` dan tambahkan jadwal pencadangan setiap hari pukul **02.00 WIB**, serta pembersihan otomatis arsip yang lebih tua dari **30 hari**:

```cron
0 2 * * * cd /opt/sibako-dairi && /usr/bin/bash scripts/backup.sh /opt/sibako-dairi/backups >> /var/log/sibako-backup.log 2>&1
30 2 * * * find /opt/sibako-dairi/backups -name "sibako_dairi_*.dump" -type f -mtime +30 -delete
```

Jika menggunakan Docker Compose, buat perintah cron harian dengan `docker compose exec -T`:

```cron
0 2 * * * cd /opt/sibako-dairi && docker compose exec -T app bash scripts/backup.sh /app/backups >> /var/log/sibako-backup.log 2>&1
```

Selain basis data, jadwalkan pula salinan berkas unggahan di `/opt/sibako-dairi/data/uploads` ke penyimpanan cadangan terpisah setiap hari.

### Cara Memulihkan Data dari Arsip `.dump`

Uji pemulihan minimal sebulan sekali ke server cadangan/uji menggunakan perintah:

```bash
bash scripts/restore.sh /opt/sibako-dairi/backups/sibako_dairi_YYYYMMDD_HHMMSS.dump
npm run db:verify
```

---

## 7. Cara Memperbarui Aplikasi Tanpa Kehilangan Data

Setiap kali ada pembaruan kode aplikasi SIBAKO:

1. **Buat cadangan penuh terlebih dahulu:**
   ```bash
   cd /opt/sibako-dairi
   bash scripts/backup.sh
   ```
2. **Tarik pembaruan kode:**
   ```bash
   git pull origin main
   ```
3. **Mode Server Biasa:**
   ```bash
   npm ci
   npm run db:migrate
   npm run build
   sudo systemctl restart sibako-dairi
   npm run db:verify
   ```
   *(Atau jika memakai Docker Compose:)*
   ```bash
   docker compose up -d --build
   docker compose exec app npm run db:migrate
   docker compose exec app npm run db:verify
   ```
4. **Periksa status layanan** melalui `curl http://127.0.0.1:3000/api/health` dan pastikan keluar `{"ok":true,"driver":"postgres",...}`.
