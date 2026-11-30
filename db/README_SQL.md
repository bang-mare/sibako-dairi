# Indeks Berkas SQL — SIBAKO Dairi (PostgreSQL 14+)

Seluruh kode SQL untuk basis data **SIBAKO (Sistem Informasi Pengembangan Kompetensi)** disimpan pada direktori `db/` menggunakan standar **PostgreSQL 14 ke atas** tanpa fungsi khusus Supabase, sehingga dapat dijalankan identik di **Supabase PostgreSQL** maupun server **PostgreSQL mandiri Diskominfo Kabupaten Dairi**.

---

## 1. Skema Utuh & Migrasi Berurutan

| Berkas | Fungsi | Urutan Jalankan | Siapa yang Boleh Menjalankan |
| --- | --- | --- | --- |
| `db/schema.sql` | Gabungan lengkap seluruh tabel (22 tabel inti + `app_state`/`app_blobs`), indeks pencarian/tanggal, pemicu `updated_at`, dan fungsi konteks sesi terkini (`0001` s.d. `0006`). Dipakai untuk membuat basis data baru dari kondisi kosong. | Alternatif 1 langkah pada DB kosong | DBA / Admin DB Diskominfo / Pemilik Proyek Supabase |
| `db/migrations/0001_init_schema.sql` | Membuat 18 tabel inti SIBAKO (`opd`, `pegawai`, `profil`, `kebprio`, `program`, `idp`, `f8`, `f9`, `tim`, `tugas`, `forum`, `dok`, `klar`, `akun`, `auth_credentials`, `conf`, `attachments`, `audit_logs`), `schema_migrations`, dan trigger `updated_at`. | Urutan 1 | DBA / Runner Migrasi (`scripts/migrate.ts`) |
| `db/migrations/0001_init_schema.down.sql` | Membatalkan migrasi `0001` (menghapus seluruh tabel inti dan trigger). | Hanya saat rollback penuh | DBA / Admin DB |
| `db/migrations/0002_indexes_and_rls_helpers.sql` | Menambahkan indeks kinerja awal (OPD, NIP, kebutuhan, audit) dan fungsi konteks sesi standar (`app_current_user_id()`, `app_current_role()`, `app_current_opd()`, `app_current_nip()`). | Urutan 2 | DBA / Runner Migrasi (`scripts/migrate.ts`) |
| `db/migrations/0002_indexes_and_rls_helpers.down.sql` | Membatalkan migrasi `0002`. | Hanya saat rollback `0002` | DBA / Admin DB |
| `db/migrations/0003_security_sessions_and_registration.sql` | Menambahkan tabel `revoked_sessions` untuk pencabutan token saat logout serta kolom `conf.allowed_register_domains` untuk pembatasan domain pendaftaran mandiri. | Urutan 3 | DBA / Runner Migrasi (`scripts/migrate.ts`) |
| `db/migrations/0003_security_sessions_and_registration.down.sql` | Membatalkan migrasi `0003`. | Hanya saat rollback `0003` | DBA / Admin DB |
| `db/migrations/0004_supabase_evidence_links_and_indexes.sql` | Menambahkan kolom `tautan_bukti` dan `keterangan_bukti`/`keterangan` pada `idp`, `dok`, dan `attachments`; memperketat batas ukuran unggahan lampiran maksimal **1 MB** (`1048576` byte); menambahkan tabel `sesi` serta indeks pencarian nama, status, level, dan tanggal. | Urutan 4 | DBA / Runner Migrasi (`scripts/migrate.ts`) |
| `db/migrations/0004_supabase_evidence_links_and_indexes.down.sql` | Membatalkan migrasi `0004`. | Hanya saat rollback `0004` | DBA / Admin DB |
| `db/migrations/0005_account_passwords_and_backups.sql` | Menambahkan kolom `akun.must_change_password` (kewajiban ganti sandi saat masuk pertama/reset), kolom `conf.notif_email_penerima` (daftar email penerima ringkasan notifikasi), serta tabel `riwayat_cadangan` & indeks `idx_riwayat_cadangan_created_at`. | Urutan 5 | DBA / Runner Migrasi (`scripts/migrate.ts`) |
| `db/migrations/0005_account_passwords_and_backups.down.sql` | Membatalkan migrasi `0005`. | Hanya saat rollback `0005` | DBA / Admin DB |
| `db/migrations/0006_app_state_store.sql` | Menambahkan tabel `app_state` & `app_blobs` beserta penguncian RLS khusus mode penyimpanan dokumen JSONB (serverless). | Urutan 6 | DBA / Runner Migrasi (`scripts/migrate.ts`) |
| `db/migrations/0006_app_state_store.down.sql` | Membatalkan migrasi `0006`. | Hanya saat rollback `0006` | DBA / Admin DB |

---

## 2. Kebijakan Keamanan (Row Level Security)

| Berkas | Fungsi | Urutan Jalankan | Siapa yang Boleh Menjalankan |
| --- | --- | --- | --- |
| `db/policies/0001_rls_policies.sql` | Mengaktifkan RLS pada **seluruh 22 tabel inti** (termasuk `auth_credentials`, `sesi`, `revoked_sessions`, `riwayat_cadangan`, `schema_migrations`) sehingga akses langsung dari peramban ditolak total, serta menegakkan matriks hak akses 4 peran (`admin`, `opd`, `asn`, `pimpinan`, `belum`) berbasis variabel sesi `app.current_*`. | Urutan 7 (setelah migrasi `0001` s.d. `0006`) | DBA / Admin DB Diskominfo / Supabase SQL Editor |

---

## 3. Data Awal & Data Contoh Fiktif

| Berkas | Fungsi | Urutan Jalankan | Siapa yang Boleh Menjalankan |
| --- | --- | --- | --- |
| `db/seed/0001_seed_conf_and_roles.sql` | Mengisi konfigurasi sistem bawaan (`conf.id = 'main'`, termasuk `allowed_register_domains = ''`) tanpa menyertakan akun bawaan atau kata sandi hardcoded. | Urutan 8 (wajib untuk DB baru) | DBA / Admin DB / Admin BKPSDM saat instalasi awal |
| `db/seed/0002_seed_demo_fiktif.sql` | Mengisi data simulasi contoh fiktif berlabel `demo = TRUE` sesuai `03_Data_Contoh_Fiktif.json` (mencakup 12 tahapan `tugas`, 8 dokumen `dok`, dan jabatan `Analis SDMA`). | Urutan 9 (opsional, khusus uji coba/pelatihan) | Admin DB / Tim Uji BKPSDM |

*(Jika melakukan migrasi satu kali dari `data/sim_kompetensi_db.json`, jalankan `npx tsx scripts/import_json_to_db.ts --write-sql` yang dapat menghasilkan berkas SQL `db/seed/0003_import_json_legacy.sql`.)*

---

## 4. Pemeliharaan & Verifikasi

| Berkas | Fungsi | Urutan Jalankan | Siapa yang Boleh Menjalankan |
| --- | --- | --- | --- |
| `db/maintenance/verify.sql` | Menghitung jumlah baris pada **22 tabel** dan memeriksa integritas relasi, duplikasi NIP pegawai, duplikasi email akun, serta jumlah data demo. | Kapan saja setelah migrasi/perubahan data | DBA / Analis SDMA Admin / Runner (`npm run db:verify`) |
| `db/maintenance/clear_demo.sql` | Menghapus seluruh data contoh berlabel `demo = TRUE` sebelum aplikasi dipakai dengan data nyata OPD (tidak menghapus akun dan konfigurasi). | Sebelum go-live data nyata | Admin BKPSDM / DBA |
| `db/maintenance/reset_all.sql` | Mengosongkan tabel operasional & simulasi (`TRUNCATE ... CASCADE`). **Jangan jalankan di produksi!** | Hanya lingkungan uji/dev | DBA / Pengembang |

---

## 5. Kueri Aplikasi (`db/queries/`)

Seluruh kueri SQL yang dijalankan aplikasi dimuat langsung dari berkas-berkas berikut melalui `server/sqlLoader.ts` (tidak ada SQL inline di TypeScript):

- **Kesehatan, Transaksi & Keep-Alive**: `health_check.sql`, `tx_begin.sql`, `tx_commit.sql`, `tx_rollback.sql`
- **Migrasi, Verifikasi Skema & Sesi**: `migrations_ensure_table.sql`, `migrations_list_applied.sql`, `migrations_insert_applied.sql`, `migrations_delete_applied.sql`, `schema_verify_prepare_schemas.sql`, `schema_verify_use_full.sql`, `schema_verify_use_mig.sql`, `schema_verify_columns.sql`, `schema_verify_cleanup_schemas.sql`, `session_set_context.sql`, `session_revoke_token.sql`, `session_is_revoked.sql`, `session_prune_revoked.sql`, `sesi_create.sql`, `sesi_revoke.sql`, `sesi_revoke_all_for_user.sql`, `sesi_is_revoked.sql`, `sesi_prune.sql`
- **Autentikasi, Kata Sandi & Akun**: `auth_find_credential_by_email.sql`, `auth_insert_akun.sql`, `auth_insert_credential.sql`, `auth_update_password.sql`, `auth_find_akun_by_id.sql`, `auth_find_akun_by_role.sql`, `akun_count.sql`, `akun_list.sql`, `akun_update.sql`, `akun_set_must_change_password.sql`, `akun_delete.sql`
- **Pencadangan, Impor Legacy & Pemulihan**: `backup_history_list.sql`, `backup_history_insert.sql`, `backup_restore_clear_operational.sql`, `legacy_import_akun.sql`, `legacy_import_credential.sql`, `legacy_import_attachment.sql`
- **Penyimpanan Serverless (`app_state`)**: `app_state_table_exists.sql`, `app_state_ensure_schema.sql`, `app_state_advisory_lock.sql`, `app_state_set_lock_timeout.sql`, `app_state_select.sql`, `app_state_select_lock.sql`, `app_state_insert_initial.sql`, `app_state_update.sql`, `app_state_update_if_version.sql`, `app_blob_upsert.sql`, `app_blob_get.sql`, `app_blob_delete.sql`
- **Data Master & Paginasi Pegawai/Profil/IDP**: `opd_list.sql`, `opd_upsert.sql`, `opd_insert_ignore.sql`, `opd_delete.sql`, `pegawai_list.sql`, `pegawai_list_paged.sql`, `pegawai_count_paged.sql`, `pegawai_count_by_opd.sql`, `pegawai_lookup.sql`, `pegawai_find_by_id.sql`, `pegawai_find_by_nip.sql`, `pegawai_upsert.sql`, `pegawai_upsert_by_nip.sql`, `pegawai_delete.sql`, `profil_list.sql`, `profil_list_paged.sql`, `profil_count_paged.sql`, `profil_find_by_id.sql`, `profil_upsert.sql`, `profil_delete.sql`, `kebprio_list.sql`, `kebprio_upsert.sql`, `kebprio_delete.sql`, `program_list.sql`, `program_upsert.sql`, `program_delete.sql`
- **IDP & Evaluasi**: `idp_list.sql`, `idp_list_paged.sql`, `idp_count_paged.sql`, `idp_recap_level.sql`, `idp_recap_kelompok.sql`, `idp_find_by_id.sql`, `idp_upsert.sql`, `idp_delete.sql`, `f8_list.sql`, `f8_upsert.sql`, `f8_delete.sql`, `f9_list.sql`, `f9_upsert.sql`, `f9_delete.sql`
- **Tata Kelola, Jadwal, Forum, Bukti & Audit**: `tim_list.sql`, `tim_upsert.sql`, `tim_delete.sql`, `tugas_list.sql`, `tugas_upsert.sql`, `tugas_delete.sql`, `forum_list.sql`, `forum_upsert.sql`, `forum_delete.sql`, `dok_list.sql`, `dok_find_by_id.sql`, `dok_upsert.sql`, `dok_delete.sql`, `klar_list.sql`, `klar_upsert.sql`, `klar_delete.sql`, `conf_get.sql`, `conf_upsert.sql`, `attachments_list.sql`, `attachments_find_by_id.sql`, `attachments_insert.sql`, `attachments_delete.sql`, `audit_list.sql`, `audit_insert.sql`
- **Agregasi Dasbor & Laporan Analitik**: `dashboard_aggregate_counts.sql`, `dashboard_jenis_gap_avg.sql`, `dashboard_program_5y_budget.sql`, `report_gap_f3_summary.sql`, `report_program_budget_5y.sql`, `report_idp_realization.sql`

---

## 6. Panduan Langkah demi Langkah (Untuk Pemula) di Supabase SQL Editor

Apabila Anda belum terbiasa memakai terminal, ikuti langkah berikut di dasbor **Supabase** melalui peramban:

1. Masuk ke proyek Supabase Anda -> klik menu **SQL Editor** di bilah kiri -> klik **New query**.
2. Salin dan tempel isi berkas berikut **satu per satu secara berurutan**, lalu klik **Run** pada setiap langkah:
   - Langkah 1: `db/migrations/0001_init_schema.sql`
   - Langkah 2: `db/migrations/0002_indexes_and_rls_helpers.sql`
   - Langkah 3: `db/migrations/0003_security_sessions_and_registration.sql`
   - Langkah 4: `db/migrations/0004_supabase_evidence_links_and_indexes.sql`
   - Langkah 5: `db/migrations/0005_account_passwords_and_backups.sql`
   - Langkah 6: `db/migrations/0006_app_state_store.sql` *(opsional jika memakai mode dokumen `app_state`)*
   *(Jika basis data masih benar-benar kosong, Anda juga bisa langsung menjalankan 1 berkas saja sebagai pengganti langkah 1–6, yaitu `db/schema.sql`.)*
3. Langkah 7: Jalankan `db/policies/0001_rls_policies.sql` untuk mengaktifkan penguncian keamanan baris (RLS).
4. Langkah 8: Jalankan `db/seed/0001_seed_conf_and_roles.sql` untuk mengisi pengaturan dasar sistem.
5. Langkah 9 *(opsional, hanya untuk uji coba/latihan)*: Jalankan `db/seed/0002_seed_demo_fiktif.sql` untuk mengisi data contoh fiktif berlabel `demo = TRUE`.
6. Langkah 10: Jalankan `db/maintenance/verify.sql` dan pastikan seluruh **22 tabel** muncul pada tabel hasil serta seluruh pemeriksaan anomali (`pegawai_nip_duplikat`, `akun_email_duplikat`, `*_tanpa_pegawai`, `*_yatim`) bernilai **0**.

### Cara Alternatif Melalui Terminal (`scripts/migrate.ts`)
Pastikan `DATABASE_URL` (dari Supabase *Settings -> Database -> Connection string -> URI*) dan `PGSSLMODE=require` sudah diatur pada `.env`, lalu jalankan:
```bash
npm run db:migrate -- --policies --seed-base --seed-demo
npm run db:verify
```
