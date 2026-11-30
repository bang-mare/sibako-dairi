# Daftar API SIBAKO Dairi

Dokumen ini merangkum seluruh layanan API backend aplikasi **SIBAKO Dairi** (berjalan pada `server.ts`, bawaan port `3000`).

---

## Ketentuan Umum API

- **Format data:** JSON (`Content-Type: application/json`).
- **Autentikasi:** Hampir semua rute (kecuali `/api/health`, `/api/auth/config`, `/api/auth/login`, `/api/auth/register`) mewajibkan header:
  `Authorization: Bearer <token_sesi>`
- **Kewajiban ganti sandi awal:** Jika akun berstatus `mustChangePassword: true`, seluruh endpoint selain `/api/auth/me`, `/api/auth/change-password`, `/api/auth/logout`, `/api/auth/config`, dan `/api/health` akan mengembalikan `403` dengan kode `MUST_CHANGE_PASSWORD`.
- **Kode status HTTP utama:**
  - `200` / `201`: Berhasil / Data baru dibuat.
  - `400`: Data masukan tidak lengkap atau tidak valid.
  - `401`: Belum masuk, token tidak sah, kedaluwarsa, atau sudah dicabut.
  - `403`: Peran pengguna tidak diizinkan mengakses tindakan ini.
  - `404`: Data atau endpoint tidak ditemukan.
  - `409`: Duplikasi data (misal email atau NIP sudah terdaftar).
  - `429`: Terlalu banyak percobaan login gagal (tunggu 15 menit).
  - `500` / `503`: Kesalahan server atau basis data sedang tidak dapat dijangkau.

---

## 1. Pemeriksaan Kesehatan Sistem

| Metode | Alamat | Akses | Kegunaan |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Publik | Mengecek apakah aplikasi dan koneksi basis data berjalan normal. Mengembalikan `{ ok, driver, serverTime }`. |

---

## 2. Autentikasi & Kata Sandi

| Metode | Alamat | Akses | Ringkasan Permintaan & Respons |
| --- | --- | --- | --- |
| `GET` | `/api/auth/config` | Publik | Mengambil status apakah pendaftaran mandiri dibuka, daftar domain yang diizinkan, dan apakah kode aktivasi Admin aktif. |
| `POST` | `/api/auth/login` | Publik | Isi: `{ email, password }`. Maksimal 5 gagal per 15 menit (per email/IP). Respons: `{ token, user }`. |
| `POST` | `/api/auth/register` | Publik (jika dibuka) | Isi: `{ email, displayName, password, adminPasscode? }`. Ditolak (`403`) jika pendaftaran mandiri ditutup. |
| `POST` | `/api/auth/logout` | Semua pengguna | Mencabut token sesi aktif di database (`sesi` / `revoked_sessions`). Respons: `{ ok: true }`. |
| `GET` | `/api/auth/me` | Semua pengguna | Mengambil profil akun yang sedang masuk (`{ user }`). |
| `POST` | `/api/auth/change-password` | Semua pengguna | Isi: `{ currentPassword, newPassword }` (minimal 10 karakter). Mencabut sesi lain dan melepas status wajib ganti sandi. |

---

## 3. Pengelolaan Akun Pengguna (Khusus Admin BKPSDM)

| Metode | Alamat | Akses | Ringkasan Permintaan & Respons |
| --- | --- | --- | --- |
| `POST` | `/api/admin/akun` | Admin BKPSDM | Membuat akun baru. Isi: `{ email, displayName, role, opd?, nip?, password?, generateTempPassword? }`. Jika sandi kosong/sementara, server mengembalikan `tempPassword` dan `mustChangePassword: true`. |
| `POST` | `/api/admin/akun/import` | Admin BKPSDM | Impor massal akun Pegawai ASN (maks 3.000 baris). Isi: `{ rows: [{ nip, email, nama? }] }`. Mencocokkan NIP dengan data pegawai dan menghasilkan kata sandi sementara unik. Respons: `{ inserted, skipped, errors, createdAccounts }`. |
| `POST` | `/api/admin/akun/:id/reset-password` | Admin BKPSDM | Mengatur ulang sandi akun menjadi sandi acak sementara dan mencabut sesi aktif akun tersebut. Respons: `{ user, tempPassword }`. |

---

## 4. Data Terlingkup & Pencarian Berhalaman (Paginasi)

| Metode | Alamat | Akses | Kegunaan |
| --- | --- | --- | --- |
| `GET` | `/api/data` | Semua peran aktif | Memuat ringkasan dan daftar data sesuai ruang lingkup peran pengguna (termasuk rekap dasbor dan profil singkat). |
| `GET` | `/api/pegawai/lookup` | Admin, Pimpinan, OPD, ASN | Pencarian cepat pegawai (maks 50 baris). Query: `?search=&opd=&limit=`. |
| `GET` | `/api/pegawai` | Admin, Pimpinan, OPD, ASN | Daftar pegawai berhalaman di server. Query: `?opd=&nip=&status=&search=&page=&pageSize=`. |
| `GET` | `/api/profil` | Admin, Pimpinan, OPD | Daftar profil kesenjangan berhalaman. Query: `?opd=&search=&page=&pageSize=`. |
| `GET` | `/api/idp` | Admin, Pimpinan, OPD, ASN | Daftar rencana & realisasi IDP berhalaman. Query: `?opd=&level=&search=&page=&pageSize=`. |

---

## 5. Pengelolaan Koleksi Data (`/api/col/:col`)

Daftar nilai `:col` yang didukung:
`opd`, `pegawai`, `profil`, `kebprio`, `program`, `idp`, `f8`, `f9`, `tim`, `tugas`, `forum`, `dok`, `klar`, `akun`, `conf`.

| Metode | Alamat | Akses & Aturan Peran |
| --- | --- | --- |
| `GET` | `/api/col/:col` | **Admin**: semua koleksi.<br>**Pimpinan**: semua kecuali `akun`.<br>**Admin OPD**: hanya melihat data OPD sendiri (`opd`, `pegawai`, `profil`, `klar`, `idp`) + referensi umum (`kebprio`, `program`, `f8`, `f9`, `tim`, `tugas`, `forum`, `dok`, `conf`).<br>**Pegawai ASN**: hanya `pegawai` (diri sendiri), `idp` (diri sendiri), `tugas`, dan `conf`. |
| `GET` | `/api/col/:col/:id` | Mengambil satu baris data berdasarkan ID sesuai batasan ruang lingkup peran di atas. |
| `POST` | `/api/col/:col` | **Admin**: semua koleksi (kecuali `akun` gunakan `/api/admin/akun`).<br>**Pimpinan**: hanya `kebprio`.<br>**Admin OPD**: hanya `pegawai`, `profil`, `klar` untuk OPD miliknya.<br>**Pegawai ASN**: hanya `idp` untuk NIP miliknya sendiri. |
| `PUT` | `/api/col/:col/:id` | **Admin**: semua koleksi termasuk `conf`.<br>**Pimpinan**: `kebprio` dan status CLO/penetapan pada `program`.<br>**Admin OPD**: `opd` (miliknya), `pegawai`, `profil`, `klar` (miliknya).<br>**Pegawai ASN**: `idp` miliknya sendiri (tidak bisa mengubah `keputusan` / `catatanV` verifikator). |
| `DELETE` | `/api/col/:col/:id` | **Admin**: semua koleksi (tidak bisa menghapus akun sendiri yang sedang dipakai).<br>**Admin OPD**: `pegawai`, `profil`, `klar` miliknya.<br>**Pegawai ASN**: `idp` miliknya.<br>**Pimpinan**: tidak diizinkan menghapus. |

---

## 6. Impor Massal Pegawai & Aksi Khusus Admin

| Metode | Alamat | Akses | Kegunaan |
| --- | --- | --- | --- |
| `POST` | `/api/import/pegawai` | Admin, Admin OPD | Impor massal pegawai dari Excel (maks 3.000 baris per permintaan). Isi: `{ rows, addNewOpds?, newOpds? }`. Admin OPD terkunci hanya untuk OPD miliknya. |
| `POST` | `/api/actions/generate-programs` | Admin BKPSDM | Membuat program HCDP otomatis untuk setiap kebutuhan berprioritas efektif **Tinggi** yang belum memiliki program. Respons: `{ created }`. |
| `POST` | `/api/actions/seed-std/:col` | Admin BKPSDM | Mengisi daftar standar: `:col = tugas` (12 tahapan kerja mundur) atau `:col = dok` (8 dokumen standar). |
| `POST` | `/api/actions/clear-demo` | Admin BKPSDM | Menghapus seluruh baris berlabel `demo = true` di basis data. Respons: `{ removed }`. |
| `POST` | `/api/actions/reset-demo` | Admin BKPSDM | Memuat ulang data contoh fiktif dan pengaturan bawaan (hanya untuk pelatihan/uji coba). |

---

## 7. Lampiran Berkas, Tautan Bukti & Referensi

| Metode | Alamat | Akses | Kegunaan |
| --- | --- | --- | --- |
| `POST` | `/api/attachments/:targetType/:targetId/link` | Admin (`dok`, `idp`), ASN (`idp` milik sendiri) | Menyimpan **tautan bukti Google Drive / URL resmi** (`http://` atau `https://`, maks 1.000 karakter). Isi: `{ tautanBukti, fileName?, keterangan? }`. |
| `POST` | `/api/attachments/:targetType/:targetId` | Admin (`dok`, `idp`), ASN (`idp` milik sendiri) | Mengunggah berkas langsung (PDF, JPG, PNG, DOCX, XLSX, **maks 1 MB**). Isi: `{ fileName, mimeType, contentBase64, keterangan? }`. |
| `GET` | `/api/attachments/:id/download` | Admin, Pimpinan, Admin OPD (IDP OPD-nya / `dok`), ASN (IDP miliknya) | Mengunduh berkas fisik lampiran dari penyimpanan server. |
| `DELETE` | `/api/attachments/:id` | Admin (`dok`, `idp`), ASN (`idp` milik sendiri) | Menghapus metadata lampiran (dan berkas fisiknya jika ada). |
| `GET` | `/api/referensi/:fileName` | Semua pengguna masuk | Mengunduh dokumen panduan/referensi internal dari direktori `private_assets/aistudio`. |

---

## 8. Jejak Audit, Cadangan Data & Notifikasi Email

| Metode | Alamat | Akses | Kegunaan |
| --- | --- | --- | --- |
| `GET` | `/api/audit` | Admin BKPSDM | Mengambil riwayat catatan aktivitas pengguna (*audit log*). |
| `GET` | `/api/admin/backups` | Admin BKPSDM | Mengambil riwayat pembuatan dan pemulihan cadangan data (`riwayat_cadangan`). |
| `POST` | `/api/admin/backup/export` | Admin BKPSDM | Mengunduh seluruh data operasional SIBAKO (`{ format: "xlsx" \| "json", fileName? }`) dan mencatatnya di riwayat cadangan. |
| `POST` | `/api/admin/backup/restore` | Admin BKPSDM | Memulihkan seluruh koleksi operasional dari berkas cadangan `.json`/`.xlsx` tanpa menimpa akun pengguna (`{ data, fileName? }`). |
| `GET` | `/api/notifications/email-status` | Admin BKPSDM | Mengecek apakah pengirim email (`Resend` / `Brevo`) sudah dikonfigurasi di server dan daftar penerima email di `conf`. |
| `POST` | `/api/notifications/send-email` | Admin BKPSDM | Mengirim email ringkasan tugas mendekati tenggat dan log klarifikasi terbuka ke alamat di `conf.notifEmailPenerima`. |

---

> **Catatan Mode Serverless (`server/app.ts` / Vercel):** Jika aplikasi dijalankan sementara lewat adaptor serverless `api/index.ts`, rute-rute utama (`auth`, `admin`, `col`, `import`, `actions`, `attachments`, `audit`, `backups`, `notifications`) tersedia dengan perilaku yang sama, kecuali daftar berhalaman memakai data terlingkup `/api/data` dan tautan bukti Google Drive disimpan melalui kolom `tautanBukti` pada `/api/col/dok` dan `/api/col/idp`. Untuk server permanen Diskominfo, gunakan `server.ts` (`npm start`) sesuai Panduan Pemasangan.
