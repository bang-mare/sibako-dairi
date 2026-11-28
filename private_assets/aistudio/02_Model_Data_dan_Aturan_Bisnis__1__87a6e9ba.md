# Model Data dan Aturan Bisnis: SIM Kompetensi Dairi

Dokumen ini adalah acuan teknis. Nama field memakai camelCase seperti pada `03_Data_Contoh_Fiktif.json` dan prototipe. Aplikasi boleh memakai nama berbeda asal pemetaannya konsisten dan impor/ekspor tetap mengikuti judul kolom template.

Semua angka ambang di bawah adalah **parameter yang dapat diubah Admin** (menu Pengaturan). Nilai awal adalah usulan Tim BKPSDM, bukan ketentuan LAN.

## 1. Koleksi data

### opd
| Field | Tipe | Keterangan |
| --- | --- | --- |
| nama | teks, unik | Nama OPD |
| kontak | teks | Nama dan telepon pengisi |
| c1 | boolean | Identitas OPD lengkap |
| c2 | boolean | Formulir 1 Analisis Organisasi lengkap |
| c3 | boolean | Formulir 2 Kebutuhan Kompetensi lengkap |
| c4 | boolean | Data pegawai lengkap |
| catatan | teks | Catatan verifikasi dari Tim |

Persentase lengkap = jumlah (c1..c4 yang true) dibagi 4. OPD "lengkap" bila keempatnya true.

### pegawai
nama (wajib), nip (wajib, teks, unik, 18 digit), opd (wajib, mengacu opd.nama), status (PNS atau PPPK, bawaan PNS), jabatan, pendidikan, jpLalu (angka, JP yang sudah diikuti tahun berjalan).
Turunan: **JP kurang (PNS)** = maks(0, jpMinimum minus jpLalu), dengan jpMinimum bawaan 20; kosong untuk PPPK (batas PPPK belum dikonfirmasi, jadikan parameter).

### profil (profil kebutuhan kompetensi per pegawai)
pegawaiId (wajib), kebutuhan (wajib, teks), jenis (Teknis, Manajerial, Sosial Kultural), aspek (Pengetahuan, Keterampilan, Perilaku), skorK (kesenjangan kompetensi, 1 sampai 3), skorKinerja (kesenjangan kinerja, 1 sampai 3), level (Teknis, Operasional, Strategis), catatan.
Turunan tersimpan: nama, nip, opd (disalin dari pegawai saat disimpan).
Catatan: skor yang lebih tinggi berarti kesenjangan lebih besar.

### kebprio (prioritas final per kebutuhan)
Kunci = slug(kebutuhan): huruf kecil, setiap rangkaian karakter bukan huruf atau angka diganti "-", tanda "-" di tepi dibuang, maksimum 80 karakter. Field: kebutuhan, final (Tinggi, Sedang, Rendah, atau kosong), level (Teknis, Operasional, Strategis, atau kosong).

### program
kebutuhan (wajib, nama program), jenis, level, tujuan, sasaran, metode (Formal, Sosial, Pengalaman, Kombinasi), jalur (Pelatihan Klasikal, Pelatihan Nonklasikal, Pendidikan, Rekognisi Pembelajaran Lampau, Lainnya), penyelenggara, p1 sampai p5 (jumlah peserta tahun ke-1 sampai ke-5), biaya (per peserta, rupiah), statusCLO (Belum diperiksa, Disetujui, Revisi, Ditolak), statusTetap (Belum, Ditetapkan, Ditunda, Dicoret), catatan.
Field evaluasi F7 (diisi setelah pelaksanaan tahun 1): realPeserta, jpRencana, jpReal, angRencana, angReal, waktuOk (Ya atau Tidak), metodeOk (Ya atau Tidak), kendala, rek (rekomendasi revisi HCDP).
Turunan: total peserta = p1+p2+p3+p4+p5; total anggaran = total peserta dikali biaya.

### idp
pegawaiId (wajib), kompetensi (wajib), bentuk (Pengetahuan, Keterampilan, Perilaku), jp (rencana), triwulan (I sampai IV), level, formal, sosial, pengalaman (teks kegiatan), kelompok (kelompok keahlian), skp (penuangan ke SKP), keputusan (Belum, Disetujui, Revisi, Ditolak), catatanV (catatan verifikator), realJp, statusReal (Selesai, Sebagian, Belum, Dibatalkan), dampak.
Turunan tersimpan: nama, nip, opd.
Metode yang disarankan: Pengetahuan menjadi "Formal + Sosial"; Keterampilan atau Perilaku menjadi "Pengalaman + Sosial".

### f8 (penilaian desain pembelajaran)
program (nama program), tanggal, penilai (Peserta, Penyelenggara, Atasan), a1 sampai a6 (skala 1 sampai 4), saran.
Enam aspek: a1 Kejelasan tujuan, a2 Relevansi materi, a3 Kesesuaian metode, a4 Narasumber, a5 Sarana dan waktu, a6 Dukungan penerapan.

### f9 (evaluasi dampak pasca-program)
pegawaiId, program, model (Kirkpatrick, RoTI, CIPPO), l1 Reaksi, l2 Pembelajaran, l3 Perilaku, l4 Hasil (masing-masing 1 sampai 4), bukti, persepsi (Meningkat, Tetap, Menurun), tindak.

### tim
nama, jabatan, peran (ketua, sekretaris, anggota, pengampu OPD), tugas, kontak.

### tugas (tahapan jadwal kerja mundur)
urut (angka), nama, pic, durasi (hari kerja), status (Belum mulai, Berjalan, Selesai), keluaran, catatan. Tanggal mulai dan selesai **dihitung**, tidak disimpan.

### forum
jenis (Operasional (CLO) atau Strategis (PPK/Bupati)), tanggal, waktu, tempat, agenda (satu per baris), undangan (satu per baris), hadir (satu orang per baris), keputusan (satu per baris), status (Direncanakan, Terlaksana, Ditunda).

### dok (pelacak dokumen dan SK)
nama, jenis (SK, Surat, Laporan, Berita acara, Dokumen), status (Belum, Draf, Diajukan, Diparaf, Terbit), nomor, tanggal, catatan. Tambahkan lampiran berkas (lihat bagian 8 spesifikasi).

### klar (klarifikasi 3.5)
opd, tanggal, kebutuhan, temuan, tindak (tindak lanjut OPD), status (Terbuka, Selesai).

### akun (peran pengguna)
Kunci = ID pengguna. role (admin, opd, asn, pimpinan), opd (untuk peran opd), nip (untuk peran asn). Akun tanpa peran hanya melihat Dasbor.

### conf (pengaturan, satu dokumen)
tahunAwal (bawaan 2027), batas (batas waktu pengisian data OPD), kontak, targetSK (tanggal, bawaan 2027-05-14), libur (daftar tanggal YYYY-MM-DD), serta parameter aturan hitung di bagian 2.

Daftar tahapan standar (12 tahapan) dan dokumen standar (8 dokumen) ada pada lembar `tugas` dan `dok` di data contoh.

## 2. Aturan hitung

### 2.1 Skor gabungan dan kategori
- skorGabungan = rata-rata dari skorK dan skorKinerja yang nilainya lebih dari 0, dibulatkan satu desimal. Bila keduanya kosong maka 0 dan kategori kosong.
- Kategori: Tinggi bila skor 2,5 atau lebih, Sedang bila 1,5 atau lebih, selain itu Rendah. (Parameter: ambangTinggi 2,5; ambangSedang 1,5.)

### 2.2 Tabel F3 (gabungan per kebutuhan)
Kelompokkan profil berdasarkan teks `kebutuhan` yang persis sama. Untuk tiap kebutuhan:
- jOpd = jumlah OPD berbeda yang mengusulkan; n = jumlah profil; avg = rata-rata skor gabungan (hanya profil yang punya skor), dibulatkan satu desimal; kategori dari avg.
- rataSemua = rata-rata dari avg seluruh kebutuhan yang punya avg; totalOpd = maks(1, jumlah OPD terdaftar); porsi = jOpd / totalOpd.
- **Saran prioritas**:
  - Tinggi bila kategori Tinggi, atau (porsi 1/3 atau lebih **dan** avg tidak di bawah rataSemua).
  - Sedang bila kategori Sedang, atau porsi 1/6 atau lebih.
  - Rendah selain itu.
  (Parameter: porsiTinggi 1/3, porsiSedang 1/6.)
- Prioritas efektif = prioritas final dari `kebprio` bila ada, selain itu saran.
- Urutan tampil: Tinggi, Sedang, Rendah, lalu avg menurun.
- Metode saran dari aspek (lihat idp).

### 2.3 Membuat program dari kebutuhan prioritas
Untuk tiap kebutuhan berprioritas efektif Tinggi yang belum punya program bernama sama, buat program: kebutuhan, jenis, level (level dari kebprio bila ada, selain itu Operasional), metode (Formal bila aspek Pengetahuan, selain itu Pengalaman), sasaran "n pegawai dari j OPD", statusCLO "Belum diperiksa", statusTetap "Belum".

### 2.4 Anggaran dan rekap
- Hanya program statusTetap = Ditetapkan yang dihitung pada rekap dan Dasbor.
- Anggaran tahun ke-i = pi dikali biaya. Tahun kalender = tahunAwal + i minus 1.
- Rekap: jumlah peserta dan anggaran per tahun, serta total.

### 2.5 IDP
- Hanya rencana keputusan = Disetujui yang dihitung pada rekap.
- Persentase realisasi = jumlah realJp dibagi jumlah jp (rencana disetujui).
- Rekap per level (Teknis, Operasional, Strategis) dan per kelompok keahlian: jumlah rencana, JP rencana, JP realisasi.

### 2.6 Evaluasi
- **F7** dinilai hanya bila realPeserta terisi. Rasio peserta = realPeserta / p1; rasio JP = jpReal / jpRencana; rasio anggaran = angReal / (angRencana, atau biaya dikali p1 bila angRencana kosong).
  - Sesuai bila rasio peserta dan rasio JP masing-masing 0,8 atau lebih, rasio anggaran 1,05 atau kurang, waktuOk = Ya, dan metodeOk = Ya.
  - Tidak sesuai bila rasio peserta atau rasio JP kurang dari 0,5.
  - Selain itu Sebagian.
  (Parameter: ambangF7Sesuai 0,8; ambangF7Tidak 0,5; batasAnggaran 1,05.)
- **F8**: rata-rata a1 sampai a6 (yang terisi); 3,0 atau lebih = Baik, di bawahnya Perlu perbaikan.
- **F9**: rata-rata l1 sampai l4; 3,5 atau lebih = Tinggi, 2,5 atau lebih = Sedang, selain itu Rendah.
- **Rekap evaluasi** per program: status F7, rasio peserta, JP, anggaran, rata-rata F8 (cocokkan lewat nama program), jumlah dan rata-rata F9, rekomendasi dan kendala.

### 2.7 Jadwal kerja mundur
1. Urutkan tahapan menurut `urut`. Tanggal selesai tahapan terakhir = targetSK; bila bukan hari kerja, mundur ke hari kerja sebelumnya.
2. Dari tahapan terakhir ke pertama: mulai = mundur (durasi minus 1) hari kerja dari selesai; selesai tahapan sebelumnya = satu hari kerja sebelum mulai tahapan ini.
3. Hari kerja = Senin sampai Jumat yang tidak ada di daftar libur.
4. Tahapan **Terlambat** bila tanggal selesai sudah lewat hari ini dan status bukan Selesai.
5. Tampilkan tanggal paling lambat memulai seluruh rangkaian dan selisihnya dari hari ini.

### 2.8 Status tujuh langkah (otomatis)
| Langkah | Selesai bila | Berjalan bila |
| --- | --- | --- |
| 1 sampai 2 | Ada anggota tim | (sama) |
| 3 | Semua OPD lengkap dan ada profil | Ada pegawai atau profil |
| 4 | Ada program dan semuanya statusCLO Disetujui | Ada program |
| 5 | Dokumen "SK Penetapan HCDP" berstatus Terbit | Ada program Ditetapkan |
| 6 | Ada IDP dan semuanya Disetujui | Ada IDP |
| 7 | Semua program sudah dinilai F7 | Ada data F7, F8, atau F9 |

Peringatan: bila SK Penetapan HCDP berstatus Diajukan, Diparaf, atau Terbit sedangkan "SK Struktur ASN Corpu" belum Terbit, tampilkan peringatan.

## 3. Impor pegawai dari xlsx

Template (aplikasi harus menyediakan berkas .xlsx yang dapat diunduh; contoh kolom ada di `04_Template_Impor_Pegawai.csv`): lembar "Data Pegawai" dengan kolom Nama, NIP, OPD, Status, Jabatan, Pendidikan, JP tahun ini; lembar "Daftar OPD"; lembar "Petunjuk". Kolom NIP berformat teks.

Aturan:
1. Judul kolom dicari pada 10 baris pertama; dikenali tanpa memedulikan huruf besar atau kecil dan variasi umum (mis. "NIP", "NIP / NIPPPK", "Unit kerja" untuk OPD). Lembar "Data Pegawai" dipakai bila ada, selain itu lembar pertama.
2. Baris kosong dilewati. Maksimum 3.000 baris data.
3. Nama dan NIP wajib. NIP dibersihkan dari spasi dan apostrof. NIP yang terbaca sebagai angka ilmiah atau desimal ditolak dengan pesan memformat sebagai teks. NIP ganda dalam berkas: baris berikutnya ditolak. NIP bukan 18 digit: peringatan, tetap diimpor.
4. Status: kosong menjadi PNS; "CPNS" menjadi PNS; "PPPK", "P3K", "PPPK/P3K", "NIPPPK" menjadi PPPK; selain itu ditolak.
5. JP tahun ini: koma desimal diterima; bukan angka atau negatif ditolak.
6. Peran Admin OPD: kolom OPD kosong diisi OPD sendiri; OPD lain ditolak; NIP yang sudah terdaftar di OPD lain ditolak.
7. Peran Admin BKPSDM: OPD wajib; OPD yang belum terdaftar ditawarkan untuk ditambahkan otomatis lewat kotak centang pada pratinjau (bila tidak dicentang, barisnya tidak diimpor).
8. NIP yang sudah ada diperbarui (tidak diduplikasi); sel kosong tidak menimpa nilai lama.
9. Pratinjau: jumlah baru, diperbarui, ditolak, daftar alasan beserta nomor baris, daftar peringatan. Tombol Impor menulis data dengan kemajuan tampil dan melaporkan baris yang gagal.

## 4. Dokumen yang dihasilkan

- **Paket forum** (per forum): undangan (nomor surat, hal, kepada, hari tanggal waktu tempat agenda, penutup, kolom penandatangan Kepala BKPSDM), daftar hadir (tabel nomor, nama/jabatan/OPD, tanda tangan; bila daftar hadir kosong, sediakan 15 baris kosong), berita acara (agenda, keputusan bernomor, tanda tangan pimpinan forum dan notulis). Pimpinan Forum Operasional = Chief Learning Officer (CLO); Forum Strategis = Bupati selaku Pejabat Pembina Kepegawaian. Placeholder bertanda kurung siku untuk nomor surat dan nama penandatangan. **Tanpa logo.**
- **Ringkasan HCDP**: data dasar (jumlah OPD, pegawai, PNS dan PPPK, profil), tabel kebutuhan dengan prioritas, program ditetapkan dengan peserta per tahun dan anggaran, ringkasan IDP, ringkasan evaluasi. Bila ada data contoh, beri penanda mencolok.
- Keluaran PDF (disarankan), tampilan cetak yang rapi.

## 5. Matriks hak akses

Kolom: B baca, T tambah, U ubah, H hapus. "OPD sendiri" = baris dengan opd sama dengan akun. "Milik sendiri" = baris dengan NIP sama dengan akun.

| Data | Admin BKPSDM | Admin OPD | Pegawai ASN | Pimpinan |
| --- | --- | --- | --- | --- |
| opd | B T U H | B (OPD sendiri), U (OPD sendiri) | tidak | B |
| pegawai | B T U H | B T U H (OPD sendiri) | B milik sendiri | B |
| profil | B T U H | B T U H (OPD sendiri) | tidak | B |
| klar | B T U H | B T U H (OPD sendiri) | tidak | B |
| kebprio | B T U H | B | tidak | B T U |
| program | B T U H | B | tidak | B U (statusCLO, statusTetap, catatan) |
| idp | B T U H, verifikasi | B (OPD sendiri) | B T U H milik sendiri, kecuali keputusan dan catatanV | B |
| f8, f9 | B T U H | B | tidak | B |
| tim, tugas, forum, dok | B T U H | B | B tugas dan jadwal saja | B |
| akun, conf | B T U H | tidak | tidak | B conf |

Penjelasan tambahan: Pegawai ASN tidak boleh membaca data pegawai lain, termasuk lewat Dasbor (Dasbor Pegawai hanya menampilkan angka agregat atau datanya sendiri). Admin OPD tidak boleh membaca profil, klarifikasi, atau IDP OPD lain.

## 6. Contoh hitung (untuk uji, memakai data contoh fiktif)

Data: 8 OPD, 24 pegawai (19 PNS), 24 profil, 5 program, 15 IDP, 5 F8, 4 F9.

**Tabel F3** (rataSemua = 1,98; totalOpd = 8):

| Kebutuhan | OPD | Pegawai | Skor | Kategori | Saran |
| --- | --- | --- | --- | --- | --- |
| Analisis kebutuhan pelatihan | 6 | 6 | 2,0 | Sedang | Tinggi (porsi 0,75 dan skor 2,0 tidak di bawah 1,98) |
| Penyusunan laporan kinerja dan SKP | 3 | 3 | 2,5 | Tinggi | Tinggi |
| Pengelolaan keuangan dan pengadaan | 5 | 5 | 2,0 | Sedang | Tinggi |
| Pelayanan publik yang responsif | 3 | 3 | 2,0 | Sedang | Tinggi |
| Kepemimpinan dan pengelolaan tim | 5 | 5 | 1,9 | Sedang | Sedang |
| Perencanaan dan penganggaran berbasis kinerja | 2 | 2 | 1,5 | Sedang | Sedang |

**Program ditetapkan** (r1, r2, r3): total 46 peserta dan Rp65.600.000 (r1 Rp12.800.000; r2 Rp10.800.000; r3 Rp42.000.000).
**F7**: r1 Sesuai (peserta 100%, JP 100%, anggaran 94%); r2 Sesuai (100%, 92%, 97%); r3 Sebagian (75%, 75%, 64%).
**F8** rata-rata per penilaian: 2,83; 2,83; 3,33; 2,67; 3,50. **F9** rata-rata: 3,00; 2,75; 2,75; 3,25.
**IDP**: 13 dari 15 rencana Disetujui; JP rencana 304; realisasi 229; persentase 75%.
**OPD lengkap**: 5 dari 8.

**Jadwal mundur** (target 14 Mei 2027, tanpa libur; durasi hari kerja 15, 3, 15, 8, 10, 7, 5, 15, 3, 15, 3, 10):

| No | Mulai | Selesai |
| --- | --- | --- |
| 1 | 15 Des 2026 | 4 Jan 2027 |
| 2 | 5 Jan 2027 | 7 Jan 2027 |
| 3 | 8 Jan 2027 | 28 Jan 2027 |
| 4 | 29 Jan 2027 | 9 Feb 2027 |
| 5 | 10 Feb 2027 | 23 Feb 2027 |
| 6 | 24 Feb 2027 | 4 Mar 2027 |
| 7 | 5 Mar 2027 | 11 Mar 2027 |
| 8 | 12 Mar 2027 | 1 Apr 2027 |
| 9 | 2 Apr 2027 | 6 Apr 2027 |
| 10 | 7 Apr 2027 | 27 Apr 2027 |
| 11 | 28 Apr 2027 | 30 Apr 2027 |
| 12 | 3 Mei 2027 | 14 Mei 2027 |

Jadwal ini menghitung tanpa libur nasional; angka akan bergeser bila libur diisi.
