# Panduan Pengguna SIBAKO Dairi (Untuk Operator BKPSDM & OPD)

Selamat datang di **SIBAKO (Sistem Informasi Pengembangan Kompetensi)** Pemerintah Kabupaten Dairi. Panduan ini ditulis dengan bahasa sehari-hari agar mudah diikuti oleh operator BKPSDM (termasuk **Analis SDMA**), Admin OPD, Pegawai ASN, dan Pimpinan tanpa memerlukan latar belakang IT.

---

## 1. Mengenal Peran Pengguna di SIBAKO

Setiap pengguna yang masuk ke SIBAKO memiliki salah satu dari empat peran berikut:

1. **Admin BKPSDM (Analis SDMA / Operator Utama):**
   Mengelola seluruh data OPD, mengimpor pegawai & akun ASN, menyusun program HCDP 5 tahun, mengelola forum & dokumen SK, memverifikasi IDP, mengisi evaluasi, membuat cadangan data, dan mengatur akun pengguna serta parameter hitung.
2. **Admin OPD:**
   Mengelola daftar pegawai, profil kesenjangan kompetensi, dan log klarifikasi khusus untuk OPD-nya sendiri.
3. **Pegawai ASN:**
   Melihat data pribadinya dan jadwal kerja mundur, serta mengisi rencana IDP dan melampirkan bukti pelaksanaan (tautan Google Drive atau sertifikat).
4. **Pimpinan / CLO:**
   Memantau dasbor kabupaten, meninjau & menetapkan prioritas kebutuhan kompetensi (F3), serta memberi status persetujuan CLO / penetapan pada program HCDP.

---

## 2. Cara Masuk Pertama Kali & Ganti Kata Sandi

1. Buka alamat web SIBAKO di peramban (Chrome/Edge/Firefox).
2. Masukkan **Email** dan **Kata Sandi Sementara** yang diberikan oleh Admin BKPSDM, lalu klik **Masuk**.
3. Jika Anda masuk menggunakan akun baru atau akun yang baru direset sandinya, sistem akan langsung mengarahkan Anda ke halaman **Ganti Kata Sandi**.
4. Buat kata sandi baru minimal **10 karakter** (kombinasi huruf, angka, dan simbol), lalu simpan. Setelah itu, seluruh menu sesuai peran Anda otomatis terbuka.

---

## 3. Gambaran Umum 7 Langkah Alur Kerja HCDP

SIBAKO menyusun pekerjaan tahunan dalam **7 langkah berurutan**:
- **Langkah 1–2 (`Alur dan jadwal`):** Menetapkan tim pelaksana dan menghitung **jadwal kerja mundur** untuk 12 tahapan hingga tanggal target terbit SK HCDP.
- **Langkah 3 (`Data OPD`, `Pegawai`, `Kesenjangan`):** Melengkapi daftar OPD, mengimpor data pegawai PNS/PPPK, mencatat profil kesenjangan kompetensi pegawai, dan menghitung rekap kebutuhan **Tabel F3**.
- **Langkah 4 (`Program HCDP`):** Menyusun program pengembangan kompetensi 5 tahun (`T1`–`T5`), rencana anggaran, dan penetapan CLO.
- **Langkah 5 (`Forum dan dokumen`):** Mencatat pelaksanaan Forum OPD / Forum CLO dan melacak penerbitan 8 dokumen wajib (termasuk SK Struktur ASN Corpu dan SK Penetapan HCDP).
- **Langkah 6 (`IDP`):** Pegawai ASN/OPD mengisi rencana pengembangan individu (`Formal`, `Sosial`, `Pengalaman`), diverifikasi Admin BKPSDM, lalu mengisi realisasi JP dan bukti dukung.
- **Langkah 7 (`Evaluasi`):** Mengisi **F7** (kesesuaian realisasi program vs rencana), **F8** (penilaian pelaksanaan oleh peserta), dan **F9** (dampak kinerja oleh atasan), lalu meninjau hasil ringkasannya di **Dasbor**.

---

## 4. Memulai Pekerjaan: OPD, Impor Pegawai, dan Akun ASN

### A. Menghapus Data Contoh Sebelum Mulai Data Resmi
Jika aplikasi baru dipasang dengan data latihan/contoh, masuk sebagai **Admin BKPSDM** -> buka **Pengguna & Pengaturan** -> klik **Hapus Data Contoh**. Semua data latihan fiktif akan bersih tanpa menghapus akun Admin.

### B. Menyiapkan Data OPD & Mengimpor Pegawai dari Excel
1. Buka menu **Data OPD** untuk memastikan nama OPD sudah sesuai tata naskah resmi dan lengkapi kotak centang kelengkapan (`C1`–`C4`).
2. Buka menu **Pegawai** -> klik tombol **Unduh Templat Excel (.xlsx)**.
3. Isi data pegawai (`Nama`, `NIP`, `OPD`, `Status PNS/PPPK`, `Jabatan`, `Pendidikan`, `JP Tahun Lalu`).
   > **Penting:** Pastikan kolom **NIP** di Excel berformat **Teks** (bukan angka ilmiah seperti `1,98E+17`). Anda juga dapat menambahkan tanda petik tunggal di depan atau memilih *Format Cells -> Text*.
4. Klik **Impor Pegawai (.xlsx)**, periksa pratinjau barisnya, lalu klik **Simpan Impor**.

### C. Membuat Akun ASN Secara Massal
Setelah pegawai masuk ke sistem:
1. Buka menu **Pengguna & Pengaturan**.
2. Untuk membuat satu per satu, klik **Tambah Pengguna** dan pilih peran (`Admin OPD`, `Pegawai ASN`, `Pimpinan / CLO`, atau `Admin BKPSDM`), lalu centang pembuatan kata sandi sementara.
3. Untuk membuat banyak akun Pegawai ASN sekaligus, klik **Impor Akun ASN (.xlsx)**, siapkan kolom `NIP` dan `Email`, lalu unggah berkasnya.
4. Sistem akan otomatis menghasilkan daftar kata sandi sementara untuk dibagikan kepada masing-masing pegawai.

---

## 5. Mengisi Kesenjangan Kompetensi (Profil & Tabel F3)

1. Buka menu **Kesenjangan**.
2. Di tab **Profil Pegawai**, klik **Tambah Profil Kesenjangan** untuk mencatat kebutuhan kompetensi pegawai beserta skor kompetensi (`1–3`) dan skor kinerja (`1–3`), jenis kompetensi, aspek, dan levelnya.
   - Jika memakai menu **Klarifikasi**, catat pula pertanyaan atau temuan yang perlu dikonfirmasi ke OPD.
3. Di tab **Rekap F3 & Prioritas**, sistem otomatis menghitung **Rata-rata Skor Gabungan**, **Persentase Pegawai Terdampak**, dan **Prioritas Saran** (`Tinggi`, `Sedang`, `Rendah`).
4. Admin BKPSDM atau Pimpinan dapat mengubah kolom **Prioritas Final** dan **Level** bila hasil forum menghendaki penyesuaian.

---

## 6. Menyusun Program HCDP 5 Tahun

1. Buka menu **Program HCDP**.
2. Klik **Buat Program Otomatis (Prioritas Tinggi)** untuk langsung membuat kerangka program bagi semua kebutuhan yang berprioritas `Tinggi`, atau klik **Tambah Program** secara manual.
3. Lengkapi metode/jalur (`Formal`, `Sosial`, `Pengalaman`), penyelenggara, perkiraan peserta untuk Tahun 1 s.d. Tahun 5 (`P1`–`P5`), dan perkiraan biaya (`Rp`).
4. Pimpinan/CLO mengubah status pada kolom **Status CLO** (`Disetujui` / `Perlu revisi`) dan **Penetapan** (`Ditetapkan` / `Ditunda` / `Ditolak`). Hanya program berstatus **Ditetapkan** yang dihitung ke total anggaran resmi.

---

## 7. Forum Perangkat Daerah, Pelacak Dokumen, dan Cetak PDF

1. Buka menu **Forum dan dokumen**.
2. Pada **Jadwal & Notula Forum**, catat rencana rapat forum (`Operasional CLO` atau `Forum Perangkat Daerah`), peserta, dan keputusannya.
3. Gunakan tombol **Cetak Paket Forum (PDF)** untuk mengunduh ringkasan siap bawa ke rapat, atau tombol cetak ringkasan HCDP di menu **Dasbor**.
4. Pada **Pelacak Dokumen**:
   - Jika belum ada daftar dokumen, klik **Muat 8 Dokumen Standar**.
   - **Perhatian Urutan SK:** Pastikan **SK Struktur ASN Corpu** sudah berstatus **Terbit** terlebih dahulu sebelum menaikkan status **SK Penetapan HCDP**. Jika urutannya terbalik, aplikasi akan menampilkan peringatan kuning.
   - Simpan nomor SK, tanggal, dan tautan Google Drive dokumen tersebut agar mudah dicari kembali.

---

## 8. Mengisi IDP dan Melampirkan Bukti Google Drive

1. Pegawai ASN (atau Admin OPD/BKPSDM) membuka menu **IDP** -> klik **Tambah Rencana IDP**.
2. Isi kompetensi yang ingin dikembangkan, jumlah JP rencana, triwulan (`I`–`IV`), level, metode (`70:20:10`), dan kaitannya dengan SKP.
3. Admin BKPSDM memeriksa usulan di bagian verifikasi dan memilih keputusan (**Disetujui** / **Revisi** / **Ditolak**).
4. Setelah pelatihan selesai, isi **Realisasi JP**, status realisasi, dan lampirkan bukti sertifikat:
   - **Cara Utama (Sangat Disarankan):** Unggah sertifikat/dokumen ke **Google Drive**, salin tautan berbaginya, lalu tempel di tombol **Tambah Tautan Google Drive**. Cara ini tidak membebani penyimpanan server dan bisa menampung berkas berukuran besar.
   - **Cara Alternatif:** Gunakan tombol **Unggah Berkas** jika ukuran berkas PDF/gambar **maksimal 1 MB**.

---

## 9. Mengisi Evaluasi F7, F8, dan F9

Buka menu **Evaluasi**:
- **Tab F7 (Kesesuaian Program):** Isi realisasi jumlah peserta, JP nyata, anggaran nyata, kesesuaian waktu & metode, serta kendala. Sistem otomatis menentukan status `Sesuai`, `Sebagian sesuai`, atau `Tidak sesuai`.
- **Tab F8 (Evaluasi Pelaksanaan):** Nilai 6 aspek pelaksanaan pelatihan dengan skala `1–4`. Rata-rata `>= 3,00` otomatis berstatus `Baik`.
- **Tab F9 (Evaluasi Dampak Pasca-Pelatihan):** Atasan/penilai mengisi skor Level 1–4 (skala `1–4`) dan bukti dampak di tempat kerja. Rata-rata `>= 3,50` dinilai `Tinggi` dan `2,50–3,49` dinilai `Sedang`.

---

## 10. Pekerjaan Rutin Operator & Cadangan Data Mingguan

1. **Unduh Cadangan Data Mingguan:** Setiap hari Jumat (minimal 7 hari sekali), Admin BKPSDM membuka menu **Cadangan Data** lalu klik **Unduh Cadangan Excel (.xlsx)** dan **Unduh Cadangan JSON (.json)**. Simpan kedua berkas tersebut di komputer/Google Drive kantor.
2. **Pantau Lonceng Notifikasi:** Klik ikon lonceng di kanan atas untuk melihat tahapan jadwal yang mendekati batas waktu atau log klarifikasi yang masih terbuka. Jika pengirim email aktif, Admin dapat menekan tombol kirim ringkasan email di **Pengguna & Pengaturan**.
3. **Pemulihan Data:** Jika suatu saat terjadi kesalahan pengisian massal, menu **Cadangan Data** memiliki tombol pilih berkas cadangan `.json`/`.xlsx` untuk memulihkan data operasional tanpa menghapus akun pengguna.

---

## 11. Tanya Jawab Singkat (Masalah Umum)

- **Saya lupa kata sandi, apa yang harus dilakukan?**
  Hubungi Admin BKPSDM agar menekan tombol **Reset Sandi** pada baris akun Anda di menu **Pengguna & Pengaturan**. Anda akan menerima sandi sementara baru.
- **Akun saya terkunci dengan pesan "Terlalu banyak percobaan masuk gagal"?**
  Demi keamanan, setelah 5 kali salah sandi, sistem menahan selama **15 menit**. Tunggu 15 menit lalu coba masuk lagi dengan sandi yang benar (atau minta reset sandi ke Admin).
- **Kenapa NIP di Excel berubah menjadi angka aneh seperti `1,98E+17` saat diimpor?**
  Excel mengubah angka panjang 18 digit menjadi format ilmiah jika tipe sel belum diubah ke **Text**. Ubah format kolom NIP menjadi **Text** terlebih dahulu sebelum mengisi atau menyimpan berkas `.xlsx`.
- **Kenapa unggahan sertifikat saya ditolak?**
  Berkas yang diunggah langsung ke server maksimal **1 MB** dan hanya boleh berformat **PDF, JPG, PNG, DOCX, atau XLSX**. Jika lebih besar dari 1 MB, unggah berkas ke Google Drive lalu masukkan tautannya lewat fitur **Tambah Tautan Google Drive**.
- **Kenapa muncul pesan wajib mengganti kata sandi saat baru login?**
  Karena Anda masuk memakai sandi sementara dari Admin. Buat sandi pribadi baru minimal 10 karakter pada halaman yang tampil agar menu aplikasi terbuka.
