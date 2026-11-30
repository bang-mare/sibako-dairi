# Daftar Periksa Keamanan SIBAKO Dairi

Gunakan daftar periksa ini sebelum aplikasi **SIBAKO Dairi** dibuka untuk seluruh OPD (*go-live*), dan ulangi pemeriksaannya setiap bulan atau setelah pembaruan besar.

---

## A. Akun, Kata Sandi, dan Pendaftaran

- [ ] **`SESSION_SECRET` kuat dan unik:** Sudah diisi minimal 32 karakter acak (`openssl rand -hex 32`) pada `.env` server produksi dan tidak pernah dimasukkan ke Git.
- [ ] **Kata sandi awal Admin kuat:** `ADMIN_INITIAL_PASSWORD` minimal 10 karakter acak (campuran huruf besar, kecil, angka, dan simbol).
- [ ] **Ganti kata sandi setelah login pertama:** Admin BKPSDM pertama sudah masuk dan langsung mengganti kata sandi awal di menu **Ganti Kata Sandi**.
- [ ] **Pendaftaran mandiri tertutup (`ALLOWED_REGISTER_DOMAINS=""`):** Kosongkan nilai ini di `.env` dan di menu **Pengguna & Pengaturan** agar pihak luar tidak bisa mendaftarkan akun sendiri. Semua akun OPD dan Pegawai ASN dibuat resmi oleh Admin BKPSDM.
- [ ] **Kode aktivasi Admin dinonaktifkan (`ADMIN_PASSCODE=""`):** Pastikan bernilai kosong di server produksi.
- [ ] **Kebijakan kata sandi sementara aktif:** Pembuatan akun baru dan fitur **Reset Sandi** oleh Admin memakai sandi acak sementara yang mewajibkan pengguna mengganti sandinya sendiri sebelum bisa membuka menu lain (`mustChangePassword`).

---

## B. Basis Data dan Pembersihan Data Contoh

- [ ] **Data contoh fiktif sudah dihapus:** Sebelum data ASN nyata diimpor, jalankan tombol **Hapus Data Contoh** di antarmuka Admin atau jalankan skrip `db/maintenance/clear_demo.sql`.
- [ ] **Pengguna database bukan superuser:** Aplikasi terhubung ke PostgreSQL menggunakan pengguna terbatas (misal `sibako_app`), bukan akun `postgres` superuser.
- [ ] **Kebijakan RLS sudah diterapkan:** Berkas `db/policies/0001_rls_policies.sql` sudah dijalankan sehingga seluruh tabel inti menerapkan aturan akses per peran (`admin`, `opd`, `asn`, `pimpinan`).
- [ ] **Port PostgreSQL (5432) tertutup dari internet publik:** Firewall hanya mengizinkan koneksi ke port 5432 dari alamat server aplikasi (`127.0.0.1` atau jaringan privat internal Diskominfo).
- [ ] **Tidak ada SQL di luar `db/`:** Seluruh kueri, migrasi, dan skrip perbaikan tersimpan resmi di folder `db/` dan sudah diverifikasi dengan `npm run db:verify-schema` dan `npm run db:verify`.

---

## C. Jaringan, HTTPS, dan Kebijakan Akses Web

- [ ] **Wajib HTTPS (TLS):** Aplikasi hanya diakses melalui `https://...` lewat Nginx/reverse proxy dengan sertifikat SSL aktif; akses HTTP biasa otomatis dialihkan ke HTTPS.
- [ ] **CORS dibatasi ke domain resmi:** `APP_URL` dan `ALLOWED_CORS_ORIGINS` hanya mencantumkan domain resmi SIBAKO (misal `https://sibako.dairikab.go.id`), tanpa karakter `*`.
- [ ] **Header keamanan HTTP aktif:** Server Express sudah mengaktifkan `helmet` (*Content Security Policy*, `X-Content-Type-Options: nosniff`, `x-powered-by` dimatikan). Pastikan Nginx tidak menimpa header keamanan ini dengan aturan yang lebih longgar.

---

## D. Perlindungan Sesi, Unggahan Berkas, dan Audit

- [ ] **Pembatasan percobaan masuk (Rate Limit) berjalan:** 5 kali gagal login berturut-turut dari email atau IP yang sama otomatis ditahan selama 15 menit (HTTP `429`).
- [ ] **Logout mencabut sesi di server:** Token yang sudah dipakai keluar (`logout`) atau akun yang baru diganti/direset sandinya otomatis masuk tabel `sesi` / `revoked_sessions` sehingga tidak dapat dipakai ulang.
- [ ] **Batas unggahan berkas 1 MB dipatuhi:** Unggahan fisik ke server hanya menerima format PDF, JPG, PNG, DOCX, dan XLSX maksimal **1 MB** dan disimpan dengan nama acak aman di luar folder web publik. Berkas besar diarahkan ke **Tautan Bukti Google Drive** (`https://` atau `http://`).
- [ ] **Jejak Audit diperiksa berkala:** Admin BKPSDM memeriksa menu **Jejak Audit** minimal seminggu sekali untuk memantau impor massal, reset sandi, perubahan prioritas/status program, dan pemulihan data.

---

## E. Pencadangan dan Pemulihan Bencana

- [ ] **Cron backup harian aktif:** `scripts/backup.sh` berjalan otomatis setiap malam ke folder `/opt/sibako-dairi/backups` dan disalin ke penyimpanan terpisah (server cadangan Diskominfo).
- [ ] **Folder `data/uploads/` ikut dicadangkan:** Lampiran fisik yang tersimpan di server ikut disalin setiap hari bersamaan dengan cadangan basis data.
- [ ] **Cadangan operator mingguan:** Admin BKPSDM mengunduh arsip `.xlsx` atau `.json` dari menu **Cadangan Data** minimal 1 kali setiap 7 hari.
- [ ] **Uji pemulihan berkala:** Tim IT Diskominfo menguji pemulihan dengan `scripts/restore.sh` pada server uji minimal 1 kali setiap bulan untuk memastikan berkas cadangan tidak rusak.
