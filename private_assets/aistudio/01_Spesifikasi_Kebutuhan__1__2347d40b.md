# Spesifikasi Kebutuhan: SIM Kompetensi Dairi

Sistem informasi pengembangan kompetensi ASN untuk BKPSDM Kabupaten Dairi. Dokumen ini menjelaskan apa yang harus dibuat. Aturan hitung dan struktur data ada di `02_Model_Data_dan_Aturan_Bisnis.md`.

## 1. Latar belakang dan tujuan

BKPSDM Kabupaten Dairi menyusun **HCDP Instansi** (Human Capital Development Plan, rencana pengembangan kompetensi lima tahun, dalam kerangka ASN Corpu) dan **IDP** (Individual Development Plan) tiap pegawai. Pekerjaan dilakukan oleh Tim Pengembangan Kompetensi bersama seluruh OPD, dalam tujuh langkah:

| Langkah | Kegiatan |
| --- | --- |
| 1 | Dasar hukum dan tugas tim |
| 2 | Susunan tim dan pembagian peran |
| 3 | Data dasar: inventarisasi OPD, verifikasi, analisis kesenjangan (3.4), klarifikasi (3.5), laporan ke Dewan Pengarah (3.6) |
| 4 | Analisis dan desain pembelajaran, usulan anggaran (Formulir 4 dan 5) |
| 5 | Penetapan: Forum Operasional (CLO), Forum Strategis (Bupati/PPK), SK Penetapan HCDP |
| 6 | IDP pegawai |
| 7 | Evaluasi: F7 kesesuaian rencana, F8 desain pembelajaran, F9 dampak pasca-program |

Tujuan sistem: satu tempat untuk mengumpulkan data dari OPD, menghitung kebutuhan kompetensi prioritas, menyusun program dan anggaran, menetapkan HCDP, mengelola IDP, dan mengevaluasi, lengkap dengan jadwal dan pelacakan dokumen.

Sudah ada **prototipe** (file `05_Referensi_Prototipe_SIM_Kompetensi.txt`) yang dipakai sebagai referensi perilaku dan tampilan. Pemilik produk menilai prototipe **belum memenuhi harapan**, sehingga hasil akhir harus lebih matang: keamanan akses sungguhan, tampilan lebih rapi, dan fitur yang tidak mungkin pada prototipe (lihat bagian 8).

## 2. Dasar hukum (rujukan, bukan untuk dikutip panjang)

- UU 20/2023 tentang ASN, Pasal 49.
- PP 11/2017 jo PP 17/2020, Pasal 203: PNS paling sedikit 20 JP per tahun.
- PerLAN 6/2023 tentang pengembangan kompetensi ASN melalui ASN Corpu: strategi 10:20:70 (Pasal 18), pendanaan (Pasal 26), penyesuaian (Pasal 27).
- Keputusan Kepala LAN 306/2024, 604/2025 (HCDP), 605/2025 (IDP).
- Batas JP bagi PPPK **belum dikonfirmasi**: jadikan parameter yang dapat diatur, jangan ditulis mati.

Skala nilai, ambang kategori, aturan prioritas, dan aturan status F7 pada dokumen ini adalah **usulan Tim BKPSDM, bukan ketentuan LAN**. Semuanya harus dapat diubah Admin lewat menu Pengaturan.

## 3. Pengguna dan peran

| Peran | Siapa | Kewenangan ringkas |
| --- | --- | --- |
| Admin BKPSDM | Tim Pengembangan Kompetensi | Semua menu: pengguna, pengaturan, seluruh data, penetapan, verifikasi, evaluasi |
| Admin OPD | Operator tiap OPD | Data OPD sendiri, pegawai OPD sendiri (termasuk impor), profil kebutuhan dan klarifikasi OPD sendiri; membaca IDP pegawai OPD sendiri; membaca selebihnya |
| Pegawai ASN | Seluruh PNS dan PPPK | Hanya IDP miliknya, dasbor ringkas, alur dan jadwal (baca) |
| Pimpinan | CLO, Dewan Pengarah, pimpinan | Membaca semua; menetapkan prioritas final dan verifikasi CLO serta penetapan program |

Matriks hak akses lengkap ada di `02_Model_Data_dan_Aturan_Bisnis.md` bagian 5. **Hak akses harus dipaksakan di sisi server/aturan database, bukan hanya disembunyikan di tampilan.**

## 4. Modul dan layar

1. **Dasbor**: kartu ringkas (OPD lengkap, pegawai terdata, kebutuhan prioritas tinggi, program ditetapkan, realisasi JP IDP, status evaluasi, tahapan terlambat), grafik skor kesenjangan per jenis, anggaran per tahun, tabel kebutuhan teratas. Isi menyesuaikan peran.
2. **Alur dan jadwal**: status tujuh langkah (dihitung otomatis dari data), dasar hukum, susunan Tim, **jadwal kerja mundur** dari tanggal target SK.
3. **Forum dan dokumen**: catatan Forum Operasional dan Strategis, **paket dokumen** (undangan, daftar hadir, berita acara) yang dapat diunduh sebagai PDF, pelacak SK dan dokumen.
4. **Data OPD**: daftar OPD dengan empat kelengkapan dan persentase lengkap.
5. **Pegawai**: daftar, tambah, ubah, hapus, **impor xlsx** dengan template dan pratinjau, ekspor.
6. **Kesenjangan**: tiga tab: gabungan per kebutuhan (F3) dengan saran dan prioritas final, profil per pegawai, klarifikasi OPD (3.5).
7. **Program HCDP**: daftar program, rekap rencana per tahun, buat program otomatis dari kebutuhan prioritas, verifikasi CLO, penetapan, ringkasan HCDP (dokumen).
8. **IDP**: rencana per pegawai, verifikasi, rekap per level dan kelompok keahlian, realisasi, penuangan ke SKP.
9. **Evaluasi**: tab F7, F8, F9, dan rekap.
10. **Pengguna dan pengaturan** (Admin): peran, kaitan akun ke OPD atau NIP, parameter aturan hitung, tahun awal HCDP, target SK, libur, kontak.

## 5. Alur kerja utama

1. Admin menyiapkan pengguna, pengaturan, daftar OPD, tim, jadwal standar, dan daftar dokumen standar.
2. Admin OPD melengkapi Data OPD, mengimpor pegawai, mengisi profil kebutuhan.
3. Admin BKPSDM memverifikasi, mencatat klarifikasi, lalu membaca tabel F3 dan menetapkan prioritas final.
4. Admin membuat program dari kebutuhan prioritas, melengkapi peserta dan biaya.
5. Forum Operasional: verifikasi CLO. Forum Strategis: penetapan. SK Struktur Corpu harus Terbit sebelum SK Penetapan HCDP diajukan (beri peringatan).
6. Pegawai menyusun IDP, verifikator menyetujui, pegawai melaporkan realisasi.
7. Admin mengisi evaluasi F7, F8, F9; rekap menghasilkan rekomendasi untuk merevisi HCDP.

## 6. Fitur wajib (acuan penerimaan)

- Impor pegawai dari xlsx: judul kolom dikenali walau variasi penulisan, pratinjau jumlah baru/diperbarui/ditolak beserta alasan, NIP diperlakukan sebagai teks (peringatan bila terbaca angka ilmiah atau bukan 18 digit), pembaruan berdasarkan NIP, Admin OPD terbatas pada OPD-nya, maksimum 3.000 baris per impor, kemajuan tampil saat proses.
- Jadwal kerja mundur: hitung mundur dalam hari kerja (Senin sampai Jumat, tanpa libur yang diisi) dari target SK, tandai tahapan **Terlambat** otomatis.
- Paket dokumen forum: undangan, daftar hadir, berita acara, keluaran PDF siap cetak, tanpa logo, dengan placeholder bertanda kurung siku untuk nomor surat dan penandatangan.
- Ringkasan HCDP: dokumen ringkas (PDF) dari data sistem, ditandai jelas bila memuat data contoh.
- Ekspor CSV atau xlsx untuk setiap daftar utama.
- Pencarian, filter, dan penomoran halaman. Daftar pegawai harus nyaman untuk beberapa ribu baris.
- Seluruh antarmuka berbahasa Indonesia, responsif (ponsel dan desktop), dapat diakses (kontras, fokus keyboard, label formulir).
- Mode data contoh: data fiktif berlabel yang dapat dihapus sekaligus sebelum data nyata dimasukkan.
- Tidak memakai logo atau lambang instansi.

## 7. Hal yang belum diputuskan (jadikan pengaturan, jangan ditulis mati)

- Periode HCDP mengikuti RPJMD: tahun awal dapat diatur.
- Skala kompetensi resmi Dairi: skala 1 sampai 3 dan 1 sampai 4 pada dokumen ini adalah usulan.
- Batas JP tahunan PPPK.
- Alur surat: lewat Sekda atau langsung dari Kepala BKPSDM.
- Batas waktu pengisian data OPD dan kontak Tim.

## 8. Perbaikan dari prototipe (wajib)

- Hak akses ditegakkan di server (aturan keamanan database), bukan hanya tampilan.
- Login memakai akun nyata (Google atau email), dan Admin dapat mengaitkan akun ke OPD atau NIP.
- Jejak audit: siapa mengubah apa dan kapan, terlihat oleh Admin.
- Unggah berkas bukti (sertifikat, SK) pada IDP dan dokumen.
- Pegawai ASN tidak dapat melihat data pegawai lain.
- Notifikasi dalam aplikasi atau email untuk tahapan terlambat dan klarifikasi terbuka.
- Pengaturan parameter aturan hitung oleh Admin (ambang, pecahan prioritas, ambang F7, JP minimum).
- Impor dan ekspor tanpa ketergantungan pada pustaka yang dimuat dari internet pada saat jalan, bila memungkinkan.
- Kapasitas data untuk seluruh ASN Dairi (perkiraan ribuan pegawai, puluhan ribu profil dan IDP).

## 9. Di luar cakupan

- Integrasi langsung ke SIASN atau sistem kepegawaian lain (cukup siapkan impor dan ekspor).
- Penyusunan naskah SK Bupati lengkap (cukup pelacakan status dan nomor).
- Pembayaran atau pengadaan pelatihan.

## 10. Kriteria penerimaan tingkat tinggi

1. Admin OPD tidak dapat membaca atau mengubah data OPD lain, dibuktikan dengan percobaan langsung dan aturan database.
2. Pegawai ASN hanya melihat IDP miliknya.
3. Mengimpor file template dengan 500 baris (termasuk beberapa baris salah) menghasilkan pratinjau benar dan data tersimpan tanpa duplikat.
4. Tabel F3, prioritas, anggaran, jadwal mundur, status F7, rata-rata F8 dan F9 menghasilkan angka yang sama dengan contoh hitung pada dokumen 02.
5. Paket forum dan ringkasan HCDP terunduh sebagai PDF yang rapi.
6. Semua teks antarmuka berbahasa Indonesia yang baik dan seragam.
