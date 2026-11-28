# Indeks Berkas SQL — SIBAKO Dairi (PostgreSQL 14+)

Seluruh kode SQL untuk basis data **SIBAKO (Sistem Informasi Pengembangan Kompetensi)** disimpan pada direktori `db/` menggunakan standar **PostgreSQL 14 ke atas** tanpa fungsi khusus Supabase, sehingga dapat dijalankan identik di **Supabase PostgreSQL** maupun server **PostgreSQL mandiri Diskominfo Kabupaten Dairi**.

---

## 1. Skema Utuh & Migrasi Berurutan

| Berkas | Fungsi | Urutan Jalankan | Siapa yang Boleh Menjalankan |
| --- | --- | --- | --- |
| `db/schema.sql` | Gabungan lengkap seluruh tabel, indeks, pemicu `updated_at`, dan fungsi konteks sesi terkini (`0001` s.d. `0003`). Dipakai untuk membuat basis data baru dari kondisi kosong. | Alternatif 1 langkah pada DB kosong | DBA / Admin DB Diskominfo / Pemilik Proyek Supabase |
| `db/migrations/0001_init_schema.sql` | Membuat 18 tabel inti SIBAKO (`opd`, `pegawai`, `profil`, `kebprio`, `program`, `idp`, `f8`, `f9`, `tim`, `tugas`, `forum`, `dok`, `klar`, `akun`, `auth_credentials`, `conf`, `attachments`, `audit_logs`), `schema_migrations`, dan trigger `updated_at`. | Urutan 1 (via `npm run db:migrate` atau SQL Editor) | DBA / Runner Migrasi (`scripts/migrate.ts`) |
| `db/migrations/0001_init_schema.down.sql` | Membatalkan migrasi `0001` (menghapus seluruh tabel inti dan trigger). | Hanya saat rollback penuh | DBA / Admin DB |
| `db/migrations/0002_indexes_and_rls_helpers.sql` | Menambahkan indeks kinerja (OPD, NIP, kebutuhan, audit) dan fungsi konteks sesi standar (`app_current_user_id()`, `app_current_role()`, `app_current_opd()`, `app_current_nip()`). | Urutan 2 | DBA / Runner Migrasi (`scripts/migrate.ts`) |
| `db/migrations/0002_indexes_and_rls_helpers.down.sql` | Membatalkan migrasi `0002` (menghapus indeks tambahan dan fungsi pembantu). | Hanya saat rollback `0002` | DBA / Admin DB |
| `db/migrations/0003_security_sessions_and_registration.sql` | Menambahkan tabel `revoked_sessions` untuk pencabutan token saat logout serta kolom `conf.allowed_register_domains` untuk pembatasan domain pendaftaran mandiri. | Urutan 3 | DBA / Runner Migrasi (`scripts/migrate.ts`) |
| `db/migrations/0003_security_sessions_and_registration.down.sql` | Membatalkan migrasi `0003` (menghapus `revoked_sessions` dan kolom `allowed_register_domains`). | Hanya saat rollback `0003` | DBA / Admin DB |
| `db/migrations/0004_app_state_store.sql` | Membuat `app_state` (dokumen JSONB seluruh data aplikasi + kolom `version`) dan `app_blobs` (isi lampiran), keduanya dengan RLS aktif tanpa kebijakan. **Dipakai backend saat ini.** Aplikasi membuatnya otomatis bila belum ada (idempoten). | Urutan 4 | DBA / Runner Migrasi (`scripts/migrate.ts`) |
| `db/migrations/0004_app_state_store.down.sql` | Membatalkan migrasi `0004` (**menghapus seluruh data aplikasi & lampiran**). | Hanya saat rollback `0004` | DBA / Admin DB |

---

## 2. Kebijakan Keamanan (Row Level Security)

| Berkas | Fungsi | Urutan Jalankan | Siapa yang Boleh Menjalankan |
| --- | --- | --- | --- |
| `db/policies/0001_rls_policies.sql` | Mengaktifkan RLS dan menegakkan matriks hak akses 4 peran (`admin`, `opd`, `asn`, `pimpinan`, `belum`) termasuk tabel `revoked_sessions` berbasis variabel sesi `app.current_*`. | Urutan 4 (setelah migrasi `0001` s.d. `0003`) | DBA / Admin DB Diskominfo / Supabase SQL Editor |

---

## 3. Data Awal & Data Contoh Fiktif

| Berkas | Fungsi | Urutan Jalankan | Siapa yang Boleh Menjalankan |
| --- | --- | --- | --- |
| `db/seed/0001_seed_conf_and_roles.sql` | Mengisi konfigurasi sistem bawaan (`conf.id = 'main'`, termasuk `allowed_register_domains = ''`) tanpa menyertakan akun bawaan atau kata sandi hardcoded. | Urutan 5 (wajib untuk DB baru) | DBA / Admin DB / Admin BKPSDM saat instalasi awal |
| `db/seed/0002_seed_demo_fiktif.sql` | Mengisi data simulasi contoh fiktif berlabel `demo = TRUE` sesuai `03_Data_Contoh_Fiktif.json` (jabatan contoh sudah memakai `Analis SDMA`). | Urutan 6 (opsional, khusus uji coba/pelatihan) | Admin DB / Tim Uji BKPSDM |

---

## 4. Pemeliharaan & Verifikasi

| Berkas | Fungsi | Urutan Jalankan | Siapa yang Boleh Menjalankan |
| --- | --- | --- | --- |
| `db/maintenance/verify.sql` | Menghitung jumlah baris pada 20 tabel (termasuk `revoked_sessions`) dan memeriksa integritas relasi (tanpa baris yatim/anomali). | Kapan saja setelah migrasi/perubahan data | DBA / Analis SDMA Admin / Runner (`npm run db:verify`) |
| `db/maintenance/clear_demo.sql` | Menghapus seluruh data contoh berlabel `demo = TRUE` sebelum aplikasi dipakai dengan data nyata OPD. | Sebelum go-live data nyata | Admin BKPSDM / DBA |
| `db/maintenance/reset_all.sql` | Mengosongkan tabel operasional & simulasi (`TRUNCATE ... CASCADE`). **Jangan jalankan di produksi!** | Hanya lingkungan uji/dev | DBA / Pengembang |

---

## 5. Kueri Aplikasi (`db/queries/`)

Seluruh kueri SQL yang dijalankan aplikasi dimuat langsung dari berkas-berkas berikut melalui `server/sqlLoader.ts` (tidak ada SQL inline di TypeScript):

- **Status Aplikasi & Lampiran**: `app_state_table_exists.sql`, `app_state_ensure_schema.sql`, `app_state_select.sql`, `app_state_select_lock.sql`, `app_state_insert_initial.sql`, `app_state_update.sql`, `app_state_update_if_version.sql`, `app_blob_get.sql`, `app_blob_upsert.sql`, `app_blob_delete.sql`
- **Migrasi & Sesi**: `migrations_ensure_table.sql`, `migrations_list_applied.sql`, `migrations_insert_applied.sql`, `migrations_delete_applied.sql`, `session_set_context.sql`, `session_revoke_token.sql`, `session_is_revoked.sql`, `session_prune_revoked.sql`
- **Autentikasi & Akun**: `auth_find_credential_by_email.sql`, `auth_insert_akun.sql`, `auth_insert_credential.sql`, `auth_find_akun_by_id.sql`, `auth_find_akun_by_role.sql`, `akun_count.sql`, `akun_list.sql`, `akun_update.sql`, `akun_delete.sql`
- **Data Master & Penyusunan HCDP**: `opd_list.sql`, `opd_upsert.sql`, `opd_delete.sql`, `pegawai_list.sql`, `pegawai_upsert.sql`, `pegawai_delete.sql`, `profil_list.sql`, `profil_upsert.sql`, `profil_delete.sql`, `kebprio_list.sql`, `kebprio_upsert.sql`, `kebprio_delete.sql`, `program_list.sql`, `program_upsert.sql`, `program_delete.sql`
- **IDP & Evaluasi**: `idp_list.sql`, `idp_upsert.sql`, `idp_delete.sql`, `f8_list.sql`, `f8_upsert.sql`, `f8_delete.sql`, `f9_list.sql`, `f9_upsert.sql`, `f9_delete.sql`
- **Tata Kelola, Jadwal, Forum & Audit**: `tim_list.sql`, `tim_upsert.sql`, `tim_delete.sql`, `tugas_list.sql`, `tugas_upsert.sql`, `tugas_delete.sql`, `forum_list.sql`, `forum_upsert.sql`, `forum_delete.sql`, `dok_list.sql`, `dok_upsert.sql`, `dok_delete.sql`, `klar_list.sql`, `klar_upsert.sql`, `klar_delete.sql`, `conf_get.sql`, `conf_upsert.sql`, `attachments_list.sql`, `attachments_insert.sql`, `attachments_delete.sql`, `audit_list.sql`, `audit_insert.sql`
- **Laporan Analitik**: `report_gap_f3_summary.sql`, `report_program_budget_5y.sql`, `report_idp_realization.sql`

---

## 6. Cara Menjalankan di Lingkungan Anda

### Opsi A — Runner Otomatis (`scripts/migrate.ts`)
Pastikan `DATABASE_URL` telah diatur di `.env`, lalu jalankan berurutan:
```bash
npm run db:migrate -- --policies --seed-base --seed-demo
npm run db:verify
```

### Opsi B — Manual lewat Supabase SQL Editor atau `psql` Diskominfo
1. Jalankan `db/migrations/0001_init_schema.sql`
2. Jalankan `db/migrations/0002_indexes_and_rls_helpers.sql`
3. Jalankan `db/migrations/0003_security_sessions_and_registration.sql`
4. Jalankan `db/policies/0001_rls_policies.sql`
5. Jalankan `db/seed/0001_seed_conf_and_roles.sql`
6. *(Opsional untuk uji coba)* Jalankan `db/seed/0002_seed_demo_fiktif.sql`
7. Jalankan `db/maintenance/verify.sql` untuk memastikan seluruh 20 tabel terbentuk dan terverifikasi.
