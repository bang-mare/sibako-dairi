# Referensi Instrumen Excel (hasil konversi ke teks)

Enam instrumen Excel asli yang menjadi sumber aturan sistem. Tiap lembar ditulis sebagai daftar sel yang terisi (alamat: isi). Sel berawalan `=` adalah rumus; rumus pada kolom yang berulang hanya ditampilkan pada baris pertama. Lembar entri data yang kosong diringkas. Bila ada beda dengan `02_Model_Data_dan_Aturan_Bisnis.md`, dokumen 02 yang berlaku.


---

# Langkah 3.4 Analisis Kesenjangan

Berkas asal: `Instrumen_3.4_Analisis_Kesenjangan.xlsx`


## Lembar: Panduan Pengisian  (ukuran terpakai A1:E60)

- A1: PANDUAN PENGISIAN – INSTRUMEN 3.4 ANALISIS KESENJANGAN (untuk Tim BKPSDM)
- A2: Kuning = diisi Tim; hijau = otomatis (jangan diisi/diubah); abu-abu = contoh. Urutan kerja: F1 Gabungan → Profil Pegawai → F3 → baca Rekap. Skala skor ada di sheet 'Skala & Acuan'.
- A5: SHEET: F1 GABUNGAN (40 baris; satu baris = satu sasaran satu OPD)
- A6: Sheet | B6: Kolom | C6: Cara mengisi | D6: Contoh | E6: Ketentuan
- A7: F1 Gabungan | B7: 1. No | C7: Otomatis. | D7: 1 | E7: Jangan diubah
- A8: F1 Gabungan | B8: 2. OPD | C8: Nama OPD asal data, persis sama dengan Tracker 3.3. | D8: Dinas Dukcapil | E8: Teks; dipakai oleh Rekap per OPD
- A9: F1 Gabungan | B9: 3. Mandat / Tujuan / Sasaran | C9: Salin kolom 1 F1 OPD tanpa mengubah rumusan. | D9: Meningkatnya kualitas layanan adminduk | E9: Teks
- A10: F1 Gabungan | B10: 4. Sasaran Instansi / Nasional | C10: Salin dari F1 OPD. | D10: Keduanya | E10: Dropdown: Nasional / Instansi / Keduanya
- A11: F1 Gabungan | B11: 5. Unit Penanggungjawab | C11: Salin dari F1 OPD. | D11: Bidang Pendaftaran Penduduk | E11: Teks
- A12: F1 Gabungan | B12: 6. Learning Problem | C12: Salin kolom 4 F1 OPD. Tim boleh merapikan bahasa, jangan mengubah makna. | D12: Petugas belum menguasai verifikasi data ganda | E12: Teks; kosong bila tidak ada
- A13: F1 Gabungan | B13: 7. Non-Learning Problem | C13: Salin kolom 5 F1 OPD. | D13: Jaringan kecamatan sering putus | E13: Teks; kosong bila tidak ada
- A14: F1 Gabungan | B14: 8. Penyelesaian | C14: Otomatis: Keduanya / Pembelajaran / Non-pembelajaran. Baris Non-pembelajaran dilaporkan ke Dewan Pengarah, bukan jadi kebutuhan diklat. | D14: Keduanya | E14: Rumus
- A16: SHEET: PROFIL PEGAWAI (2.000 baris; satu baris = satu kebutuhan satu pegawai)
- A17: Sheet | B17: Kolom | C17: Cara mengisi | D17: Contoh | E17: Ketentuan
- A18: Profil Pegawai | B18: 1. No | C18: Otomatis. | D18: 1 | E18: Jangan diubah
- A19: Profil Pegawai | B19: 2. OPD | C19: Nama OPD asal pegawai, persis sama dengan sheet lain. | D19: Dinas Dukcapil | E19: Teks
- A20: Profil Pegawai | B20: 3–4. Nama, NIP/NIPPPK | C20: Salin dari sheet Data Pegawai berkas OPD. | D20: [nama], [NIP] | E20: Teks. Data pribadi: batasi akses berkas
- A21: Profil Pegawai | B21: 5. Status | C21: Salin dari Data Pegawai. | D21: PNS | E21: Dropdown: PNS / PPPK
- A22: Profil Pegawai | B22: 6. Jabatan | C22: Salin dari Data Pegawai. | D22: Pengelola Data Kependudukan | E22: Teks
- A23: Profil Pegawai | B23: 7. Kebutuhan Kompetensi (usulan) | C23: Salin kolom 17 Data Pegawai, lalu samakan rumusannya dengan kolom 2 F3 (rumusan baku). Dipakai untuk mencocokkan ke F3. | D23: Verifikasi dan validasi data | E23: Teks. Harus persis sama dengan F3 agar hitung otomatis jalan
- A24: Profil Pegawai | B24: 8. Jenis Kompetensi | C24: Pilih jenis kompetensi dari kebutuhan tersebut. | D24: Teknis | E24: Dropdown: Manajerial / Sosial Kultural / Teknis
- A25: Profil Pegawai | B25: 9. Skor Kesenjangan Kompetensi | C25: Nilai tingkat kesenjangan kompetensi pegawai terhadap standar jabatan berdasarkan hasil asesmen/pemetaan atau diskusi atasan. Gunakan skala 1–3 di Skala & Acuan. Kosong bila tidak ada dasar penilaian. | D25: 3 | E25: Dropdown: 1 / 2 / 3
- A26: Profil Pegawai | B26: 10. Skor Kesenjangan Kinerja | C26: Nilai kesenjangan kinerja berdasarkan kolom 15 Data Pegawai (penilaian kinerja/dialog kinerja). Skala 1–3. | D26: 2 | E26: Dropdown: 1 / 2 / 3
- A27: Profil Pegawai | B27: 11. Kekurangan JP 2026 (PNS) | C27: Salin kolom 13 Data Pegawai (otomatis di berkas OPD). Kosong untuk PPPK. | D27: 12 | E27: Angka; informasi pendukung, tidak masuk skor
- A28: Profil Pegawai | B28: 12. Skor Gabungan | C28: Otomatis: rata-rata kolom 9 dan 10 (bila satu terisi, dipakai satu itu). | D28: 2,5 | E28: Rumus
- A29: Profil Pegawai | B29: 13. Kategori | C29: Otomatis: Tinggi ≥ 2,5; Sedang ≥ 1,5; Rendah < 1,5. | D29: Tinggi | E29: Rumus
- A30: Profil Pegawai | B30: 14. Aspek yang Disasar | C30: Aspek yang akan ditingkatkan: Pengetahuan, Keterampilan atau Perilaku. | D30: Keterampilan | E30: Dropdown
- A31: Profil Pegawai | B31: 15. Metode Disarankan | C31: Otomatis dari kolom 14 (Pedoman IDP): Pengetahuan → Formal + Sosial; Keterampilan/Perilaku → Pengalaman + Sosial. | D31: Pengalaman + Sosial | E31: Rumus; keputusan akhir pada dialog kinerja
- A32: Profil Pegawai | B32: 16. Level Penyelesaian | C32: Dapat diselesaikan di tingkat Teknis (unit kerja), Operasional (lintas unit) atau Strategis (organisasi). | D32: Operasional | E32: Dropdown
- A33: Profil Pegawai | B33: 17. Catatan | C33: Dasar penilaian skor, atau hal yang perlu ditindaklanjuti. | D33: Berdasar hasil asesmen 2025 | E33: Teks
- A35: SHEET: F3 KESENJANGAN & METODE (40 baris; Formulir 3 HCDP plus prioritas)
- A36: Sheet | B36: Kolom | C36: Cara mengisi | D36: Contoh | E36: Ketentuan
- A37: F3 | B37: 1. No | C37: Otomatis. | D37: 1 | E37: Jangan diubah
- A38: F3 | B38: 2. Kebutuhan Kompetensi | C38: Rumusan baku hasil penggabungan (dari Rekap Kompetensi 3.3). Samakan persis dengan kolom 7 Profil Pegawai. | D38: Verifikasi dan validasi data | E38: Teks
- A39: F3 | B39: 3. Jenis Kompetensi | C39: Jenis kompetensi kebutuhan tersebut. | D39: Teknis | E39: Dropdown
- A40: F3 | B40: 4. Sasaran Peserta | C40: Jabatan atau kelompok yang akan mengikuti pengembangan. | D40: Pengelola data kependudukan | E40: Teks
- A41: F3 | B41: 5. Jumlah OPD Pengusul | C41: Salin dari kolom 5 Rekap Kompetensi 3.3. | D41: 3 | E41: Angka
- A42: F3 | B42: 6. Jumlah Pegawai | C42: Otomatis: banyaknya baris Profil Pegawai dengan kebutuhan yang sama. | D42: 5 | E42: Rumus
- A43: F3 | B43: 7. Skor Kesenjangan Rata-rata | C43: Otomatis: rata-rata skor gabungan pegawai pada kebutuhan tersebut. | D43: 2,5 | E43: Rumus
- A44: F3 | B44: 8. Kategori Kesenjangan | C44: Otomatis (Tinggi/Sedang/Rendah). Kesenjangan tinggi menunjukkan urgensi lebih besar. | D44: Tinggi | E44: Rumus
- A45: F3 | B45: 9. Aspek Pengembangan | C45: Aspek yang dinilai: Pengetahuan / Keterampilan / Perilaku. | D45: Keterampilan | E45: Dropdown
- A46: F3 | B46: 10. Metode | C46: Otomatis dari kolom 9 (formal/sosial/experiential learning). | D46: Pengalaman + Sosial | E46: Rumus
- A47: F3 | B47: 11. Saran Prioritas | C47: Otomatis: Tinggi bila kategori Tinggi, atau ≥1/3 OPD dan skor ≥ rata-rata kebutuhan; Sedang bila kategori Sedang atau ≥1/6 OPD; selain itu Rendah. | D47: Tinggi | E47: Rumus; aturan usulan Tim
- A48: F3 | B48: 12. Prioritas Final (Tim) | C48: Keputusan Tim setelah mempertimbangkan saran, sasaran strategis, dan arah Dewan Pengarah. | D48: Tinggi | E48: Dropdown
- A49: F3 | B49: 13. Level Penyelesaian | C49: Level forum pembelajaran yang akan membahas. | D49: Operasional | E49: Dropdown
- A50: F3 | B50: 14. Catatan | C50: Alasan mengubah saran prioritas atau hal lain. | D50: — | E50: Teks
- A52: SHEET REKAP (otomatis, hanya baca)
- A53: Rekap per OPD | B53: Kolom B (Nama OPD) | C53: Satu-satunya kolom yang diisi: ketik nama OPD persis sama dengan sheet lain. Kolom lain terhitung otomatis dari Profil Pegawai dan F1 Gabungan. | E53: Teks
- A54: Rekap per Jenis | B54: Seluruh kolom | C54: Otomatis dari F3 dan Profil Pegawai. Dipakai untuk melihat sebaran kebutuhan manajerial, sosial kultural dan teknis. | E54: Jangan diubah
- A56: DAFTAR PERIKSA SEBELUM LAPORAN
- A57: ☐ | B57: Nama OPD di semua sheet persis sama (tidak ada beda singkatan atau spasi).
- A58: ☐ | B58: Rumusan kebutuhan di Profil Pegawai dan F3 persis sama; kolom Jumlah Pegawai di F3 tidak nol tanpa alasan.
- A59: ☐ | B59: Skor 1–3 punya dasar yang dicatat (asesmen, penilaian kinerja, atau diskusi atasan).
- A60: ☐ | B60: Saran Prioritas sudah ditinjau dan Prioritas Final terisi.

## Lembar: Skala & Acuan  (ukuran terpakai A1:C13)

- A1: SKALA KESENJANGAN & ATURAN HITUNG (usulan Tim; sesuaikan bila Dairi sudah punya skala asesmen sendiri)
- A3: Skor | B3: Kesenjangan Kompetensi | C3: Kesenjangan Kinerja
- A4: 1 | B4: Rendah: kompetensi umumnya sudah memenuhi standar jabatan; cukup penyegaran | C4: Rendah: capaian kinerja memenuhi ekspektasi
- A5: 2 | B5: Sedang: sebagian kompetensi belum memenuhi standar | C5: Sedang: sebagian sasaran kinerja belum tercapai
- A6: 3 | B6: Tinggi: sebagian besar kompetensi belum dikuasai | C6: Tinggi: banyak sasaran kinerja belum tercapai
- A9: • Skor Gabungan = rata-rata skor kesenjangan kompetensi dan kinerja (bila hanya satu terisi, dipakai satu itu).
- A10: • Kategori: Tinggi bila skor gabungan ≥ 2,5; Sedang bila ≥ 1,5; Rendah bila < 1,5.
- A11: • Metode disarankan mengikuti Pedoman IDP (Kep. LAN 605/2025): aspek Pengetahuan → Formal + Sosial; aspek Keterampilan atau Perilaku → Pengalaman + Sosial.
- A12: • Saran Prioritas kebutuhan: Tinggi bila kategori Tinggi, atau diusulkan ≥1/3 dari jumlah OPD pada Rekap per OPD dan skor rata-rata ≥ rata-rata seluruh kebutuhan; Sedang bila kategori Sedang atau diusulkan ≥1/6 OPD; selain itu Rendah. Keputusan akhir ada di kolom Prioritas Final (Tim).
- A13: • Level penyelesaian: Teknis (di unit kerja), Operasional (lintas unit), Strategis (tingkat organisasi); ditentukan melalui forum pembelajaran.

## Lembar: F1 Gabungan  (ukuran terpakai A1:H46)

- A1: FORMULIR 1 GABUNGAN – ANALISIS ORGANISASI SELURUH OPD
- A2: Salin dari sheet F1 setiap OPD yang berstatus Lengkap. Kolom hijau otomatis.
- A4: No | B4: OPD | C4: Mandat / Tujuan / Sasaran Strategis | D4: Sasaran Instansi / Nasional | E4: Unit Penanggungjawab | F4: Learning Problem | G4: Non-Learning Problem | H4: Penyelesaian
- A5: 1 | B5: 2 | C5: 3 | D5: 4 | E5: 5 | F5: 6 | G5: 7 | H5: 8
- A6: contoh | B6: Dinas Dukcapil | C6: Meningkatnya kualitas layanan adminduk | D6: Keduanya | E6: Bidang Pendaftaran Penduduk | F6: Petugas belum menguasai verifikasi data ganda | G6: Jaringan kecamatan sering putus | H6: Keduanya
- A7: 1 | H7: =IF(AND(F7<>"",G7<>""),"Keduanya",IF(F7<>"","Pembelajaran",IF(G7<>"","Non-pembelajaran","")))
- A8: 2
- A9: 3
- A10: 4
- A11: 5
- A12: 6
- A13: 7
- A14: 8
- A15: 9
- A16: 10
- A17: 11
- A18: 12
- A19: 13
- A20: 14
- A21: 15
- A22: 16
- A23: 17
- A24: 18
- A25: 19
- A26: 20
- A27: 21
- A28: 22
- A29: 23
- A30: 24
- A31: 25
- A32: 26
- A33: 27
- A34: 28
- A35: 29
- A36: 30
- A37: 31
- A38: 32
- A39: 33
- A40: 34
- A41: 35
- A42: 36
- A43: 37
- A44: 38
- A45: 39
- A46: 40

Pilihan dropdown (validasi): D7:D46: "Nasional,Instansi,Keduanya"

## Lembar: Profil Pegawai  (ukuran terpakai A1:Q2006)

- A1: PROFIL KESENJANGAN PER PEGAWAI (bahan IDP dan Formulir 3)
- A2: Salin identitas dari Data Pegawai OPD, lalu Tim menilai skor 1–3 sesuai sheet Skala & Acuan. Kolom hijau otomatis. Tersedia 100 baris; salin baris terakhir bila perlu menambah.
- A4: No | B4: OPD | C4: Nama | D4: NIP / NIPPPK | E4: Status | F4: Jabatan | G4: Kebutuhan Kompetensi (usulan) | H4: Jenis Kompetensi | I4: Skor Kesenjangan Kompetensi (1–3) | J4: Skor Kesenjangan Kinerja (1–3) | K4: Kekurangan JP 2026 (PNS) | L4: Skor Gabungan | M4: Kategori | N4: Aspek yang Disasar | O4: Metode Disarankan | P4: Level Penyelesaian | Q4: Catatan
- A5: 1 | B5: 2 | C5: 3 | D5: 4 | E5: 5 | F5: 6 | G5: 7 | H5: 8 | I5: 9 | J5: 10 | K5: 11 | L5: 12 | M5: 13 | N5: 14 | O5: 15 | P5: 16 | Q5: 17
- A6: contoh | B6: Dinas Dukcapil | C6: [nama] | D6: [NIP] | E6: PNS | F6: Pengelola Data Kependudukan | G6: Verifikasi dan validasi data | H6: Teknis | I6: 3 | J6: 2 | K6: 12 | L6: 2.5 | M6: Tinggi | N6: Keterampilan | O6: Pengalaman + Sosial | P6: Operasional | Q6: —
- A7: 1 | L7: =IF(COUNT(I7:J7)=0,"",ROUND(AVERAGE(I7:J7),1)) | M7: =IF(L7="","",IF(L7>=2.5,"Tinggi",IF(L7>=1.5,"Sedang","Rendah"))) | O7: =IF(N7="Pengetahuan","Formal + Sosial",IF(OR(N7="Keterampilan",N7="Perilaku"),"Pengalaman + Sosial",""))
- A8: 2
- A9: 3
- A10: 4
- A11: 5
- A12: 6
- A13: 7
- A14: 8
- A15: 9
- A16: 10
- A17: 11
- A18: 12
- A19: 13
- A20: 14
- A21: 15
- A22: 16
- A23: 17
- A24: 18
- A25: 19
- A26: 20
- A27: 21
- A28: 22
- A29: 23
- A30: 24
- A31: 25
- A32: 26
- A33: 27
- A34: 28
- A35: 29
- A36: 30
- A37: 31
- A38: 32
- A39: 33
- A40: 34
- A41: 35
- A42: 36
- A43: 37
- A44: 38
- A45: 39
- A46: 40
- A47: 41
- A48: 42
- A49: 43
- A50: 44
- A51: 45
- A52: 46
- A53: 47
- A54: 48
- A55: 49
- A56: 50
- A57: 51
- A58: 52
- A59: 53
- A60: 54
- A61: 55
- A62: 56
- A63: 57
- A64: 58
- A65: 59
- A66: 60
- A67: 61
- A68: 62
- A69: 63
- A70: 64
- A71: 65
- A72: 66
- A73: 67
- A74: 68
- A75: 69
- A76: 70
- A77: 71
- A78: 72
- A79: 73
- A80: 74
- A81: 75
- A82: 76
- A83: 77
- A84: 78
- A85: 79
- A86: 80
- A87: 81
- A88: 82
- A89: 83
- A90: 84
- A91: 85
- A92: 86
- A93: 87
- A94: 88
- A95: 89
- A96: 90
- A97: 91
- A98: 92
- A99: 93
- A100: 94
- A101: 95
- A102: 96
- A103: 97
- A104: 98
- A105: 99
- A106: 100
- A107: 101
- A108: 102
- A109: 103
- A110: 104
- A111: 105
- A112: 106
- A113: 107
- A114: 108
- A115: 109
- A116: 110
- A117: 111
- A118: 112
- A119: 113
- A120: 114
- A121: 115
- A122: 116
- A123: 117
- A124: 118
- A125: 119
- A126: 120
- A127: 121
- A128: 122
- A129: 123
- A130: 124
- A131: 125
- A132: 126
- A133: 127
- A134: 128
- A135: 129
- A136: 130
- A137: 131
- A138: 132
- A139: 133
- A140: 134
- A141: 135
- (... baris selanjutnya dipotong; struktur kolom berulang)

Pilihan dropdown (validasi): E7:E2006: "PNS,PPPK"; H7:H2006: "Manajerial,Sosial Kultural,Teknis"; I7:I2006: "1,2,3"; J7:J2006: "1,2,3"; N7:N2006: "Pengetahuan,Keterampilan,Perilaku"; P7:P2006: "Teknis,Operasional,Strategis"

## Lembar: F3 Kesenjangan & Metode  (ukuran terpakai A1:N46)

- A1: FORMULIR 3 – ANALISIS KESENJANGAN DAN METODE PENGEMBANGAN KOMPETENSI (Kep. LAN 604/2025)
- A2: Satu baris = satu kebutuhan kompetensi gabungan (dari Rekap Kompetensi 3.3). Tulis rumusan kolom 2 PERSIS sama dengan kolom 'Kebutuhan Kompetensi' di Profil Pegawai agar hitung otomatis bekerja.
- A4: No | B4: Kebutuhan Kompetensi | C4: Jenis Kompetensi | D4: Sasaran Peserta (jabatan/kelompok) | E4: Jumlah OPD Pengusul | F4: Jumlah Pegawai (otomatis) | G4: Skor Kesenjangan Rata-rata | H4: Kategori Kesenjangan | I4: Aspek Pengembangan | J4: Metode | K4: Saran Prioritas | L4: Prioritas Final (Tim) | M4: Level Penyelesaian | N4: Catatan
- A5: 1 | B5: 2 | C5: 3 | D5: 4 | E5: 5 | F5: 6 | G5: 7 | H5: 8 | I5: 9 | J5: 10 | K5: 11 | L5: 12 | M5: 13 | N5: 14
- A6: contoh | B6: Verifikasi dan validasi data | C6: Teknis | D6: Pengelola data kependudukan | E6: 3 | F6: 5 | G6: 2.5 | H6: Tinggi | I6: Keterampilan | J6: Pengalaman + Sosial | K6: Tinggi | L6: Tinggi | M6: Operasional | N6: —
- A7: 1 | F7: =IF(B7="","",COUNTIF('Profil Pegawai'!$G$7:$G$2006,B7)) | G7: =IF(B7="","",IFERROR(ROUND(AVERAGEIF('Profil Pegawai'!$G$7:$G$2006,B7,'Profil Pegawai'!$L$7:$L$2006),1),"")) | H7: =IF(G7="","",IF(G7>=2.5,"Tinggi",IF(G7>=1.5,"Sedang","Rendah"))) | J7: =IF(I7="Pengetahuan","Formal + Sosial",IF(OR(I7="Keterampilan",I7="Perilaku"),"Pengalaman + Sosial","")) | K7: =IF(B7="","",IF(OR(H7="Tinggi",AND(N(E7)/MAX(1,COUNTA('Rekap per OPD'!$B$4:$B$48))>=1/3,N(G7)>=AVERAGE($G$7:$G$46))),"Tinggi",IF(OR(H7="Sedang",N(E7)/MAX(1,COUNTA('Rekap per OPD'!$B$4:$B$48))>=1/6),"Sedang","Rendah")))
- A8: 2
- A9: 3
- A10: 4
- A11: 5
- A12: 6
- A13: 7
- A14: 8
- A15: 9
- A16: 10
- A17: 11
- A18: 12
- A19: 13
- A20: 14
- A21: 15
- A22: 16
- A23: 17
- A24: 18
- A25: 19
- A26: 20
- A27: 21
- A28: 22
- A29: 23
- A30: 24
- A31: 25
- A32: 26
- A33: 27
- A34: 28
- A35: 29
- A36: 30
- A37: 31
- A38: 32
- A39: 33
- A40: 34
- A41: 35
- A42: 36
- A43: 37
- A44: 38
- A45: 39
- A46: 40

Pilihan dropdown (validasi): C7:C46: "Manajerial,Sosial Kultural,Teknis"; I7:I46: "Pengetahuan,Keterampilan,Perilaku"; L7:L46: "Tinggi,Sedang,Rendah"; M7:M46: "Teknis,Operasional,Strategis"

## Lembar: Rekap per OPD  (ukuran terpakai A1:H48)

- A1: REKAP KESENJANGAN PER OPD (otomatis; ketik nama OPD persis sama dengan di sheet lain)
- A3: No | B3: Nama OPD | C3: Jumlah Pegawai Dinilai | D3: Rata-rata Skor Gabungan | E3: Pegawai Kategori Tinggi | F3: % Kategori Tinggi | G3: Sasaran dengan Learning Problem | H3: Sasaran dengan Non-Learning Problem
- A4: 1 | C4: =IF(B4="","",COUNTIF('Profil Pegawai'!$B$7:$B$2006,B4)) | D4: =IF(B4="","",IFERROR(ROUND(AVERAGEIF('Profil Pegawai'!$B$7:$B$2006,B4,'Profil Pegawai'!$L$7:$L$2006),2),"")) | E4: =IF(B4="","",COUNTIFS('Profil Pegawai'!$B$7:$B$2006,B4,'Profil Pegawai'!$M$7:$M$2006,"Tinggi")) | F4: =IF(OR(B4="",N(C4)=0),"",E4/C4) | G4: =IF(B4="","",COUNTIFS('F1 Gabungan'!$B$7:$B$46,B4,'F1 Gabungan'!$F$7:$F$46,"<>")) | H4: =IF(B4="","",COUNTIFS('F1 Gabungan'!$B$7:$B$46,B4,'F1 Gabungan'!$G$7:$G$46,"<>"))
- A5: 2
- A6: 3
- A7: 4
- A8: 5
- A9: 6
- A10: 7
- A11: 8
- A12: 9
- A13: 10
- A14: 11
- A15: 12
- A16: 13
- A17: 14
- A18: 15
- A19: 16
- A20: 17
- A21: 18
- A22: 19
- A23: 20
- A24: 21
- A25: 22
- A26: 23
- A27: 24
- A28: 25
- A29: 26
- A30: 27
- A31: 28
- A32: 29
- A33: 30
- A34: 31
- A35: 32
- A36: 33
- A37: 34
- A38: 35
- A39: 36
- A40: 37
- A41: 38
- A42: 39
- A43: 40
- A44: 41
- A45: 42
- A46: 43
- A47: 44
- A48: 45

## Lembar: Rekap per Jenis  (ukuran terpakai A1:F7)

- A1: REKAP KEBUTUHAN PER JENIS KOMPETENSI (otomatis)
- A3: Jenis Kompetensi | B3: Jumlah Kebutuhan (F3) | C3: Total Pegawai Terkait | D3: Rata-rata Skor Kesenjangan | E3: Kebutuhan Prioritas Tinggi (Final) | F3: Pegawai Kategori Tinggi
- A4: Manajerial | B4: =COUNTIF('F3 Kesenjangan & Metode'!$C$7:$C$46,A4) | C4: =SUMIF('F3 Kesenjangan & Metode'!$C$7:$C$46,A4,'F3 Kesenjangan & Metode'!$F$7:$F$46) | D4: =IFERROR(ROUND(AVERAGEIF('F3 Kesenjangan & Metode'!$C$7:$C$46,A4,'F3 Kesenjangan & Metode'!$G$7:$G$46),2),"") | E4: =COUNTIFS('F3 Kesenjangan & Metode'!$C$7:$C$46,A4,'F3 Kesenjangan & Metode'!$L$7:$L$46,"Tinggi") | F4: =COUNTIFS('Profil Pegawai'!$H$7:$H$2006,A4,'Profil Pegawai'!$M$7:$M$2006,"Tinggi")
- A5: Sosial Kultural
- A6: Teknis
- A7: Total

---

# Langkah 4 Desain Pembelajaran dan Anggaran

Berkas asal: `Instrumen_4_Desain_Pembelajaran_dan_Anggaran.xlsx`


## Lembar: Panduan  (ukuran terpakai A1:E41)

- A1: PANDUAN – INSTRUMEN 4: DESAIN PEMBELAJARAN, VERIFIKASI, DAN ANGGARAN HCDP
- A4: ALUR
- A5: 1. Ambil kebutuhan kompetensi dari F3 (Instrumen 3.4), prioritas Tinggi lebih dulu; isi satu baris per kebutuhan di F4.
- A6: 2. Tetapkan tujuan pembelajaran, sasaran peserta, dan metode. Acuan HCDP: aspek pengetahuan → formal dan/atau sosial; aspek keterampilan/perilaku → pengalaman dan/atau sosial. Pertimbangkan profil SDM, ketersediaan anggaran, kondisi geografis, sarana-prasarana, dan sumber belajar.
- A7: 3. Tentukan jalur, ketersediaan konten, penyelenggara, dan keterkaitan dengan pengembangan talenta (HCDP harus selaras dengan manajemen talenta).
- A8: 4. F5 terisi otomatis dari F4. Tim mengisi tujuan organisasi, target peserta per tahun, biaya per peserta dan level penyelenggaraan; CLO memberi status verifikasi.
- A9: 5. Bawa F4, F5 dan Rekap ke forum pembelajaran level operasional (dipimpin CLO) memakai sheet Bahan Forum Operasional.
- A10: 6. Hasil verifikasi dibawa ke forum level strategis untuk penetapan oleh pejabat pembina kepegawaian (Formulir 6, belum disusun; akan menyusul).
- A12: PENGISIAN KOLOM
- A13: Sheet | B13: Kolom | C13: Cara mengisi | D13: Contoh | E13: Ketentuan
- A14: F4 | B14: 2. Kebutuhan Kompetensi | C14: Salin rumusan baku dari F3 Instrumen 3.4. | D14: Verifikasi dan validasi data | E14: Teks
- A15: F4 | B15: 3. Jenis Kompetensi | C15: Jenis kompetensi kebutuhan tersebut. | D15: Teknis | E15: Dropdown
- A16: F4 | B16: 4. Tujuan Pembelajaran | C16: Kemampuan yang akan dicapai pegawai setelah belajar; rumuskan terukur dan sesuai kebutuhan yang diidentifikasi. | D16: Petugas mampu memverifikasi data ganda sesuai prosedur | E16: Teks; hindari menulis nama pelatihan
- A17: F4 | B17: 5. Sasaran Peserta | C17: Jabatan/kelompok yang akan mengikuti. | D17: Pengelola data kependudukan | E17: Teks
- A18: F4 | B18: 6. Metode Pembelajaran | C18: Metode utama: Formal, Sosial, Pengalaman, atau Kombinasi. | D18: Pengalaman | E18: Dropdown
- A19: F4 | B19: 7. Bentuk Kegiatan | C19: Kegiatan konkret: pelatihan klasikal, e-learning, mentoring, komunitas belajar, penugasan, dan sejenisnya. Untuk pembelajaran sosial/pengalaman, sebut tujuan, waktu, tempat, dan bentuk pemantauan. | D19: Penugasan pendampingan dan komunitas belajar | E19: Teks
- A20: F4 | B20: 8. Jalur Pembelajaran | C20: Jalur pengembangan kompetensi. | D20: Pelatihan Nonklasikal | E20: Dropdown
- A21: F4 | B21: 9. Ketersediaan Konten | C21: Apakah materi/konten pembelajaran sudah ada. | D21: Sebagian | E21: Dropdown: Ada / Sebagian / Belum ada
- A22: F4 | B22: 10. Penyelenggara / Sumber Belajar | C22: Unit, lembaga, atau narasumber internal/eksternal yang menyelenggarakan atau memfasilitasi. | D22: Dukcapil; BKPSDM | E22: Teks
- A23: F4 | B23: 11. Terintegrasi Pengembangan Talenta? | C23: Ya bila kebutuhan ini juga mendukung jalur karier/manajemen talenta. | D23: Ya | E23: Dropdown
- A24: F4 | B24: 12. Pertimbangan Metode | C24: Hal yang membuat metode dipilih: profil SDM, anggaran, geografis, sarana, sumber belajar. | D24: Jaringan tidak stabil di kecamatan | E24: Teks
- A25: F5 | B25: Tahun awal HCDP (sel C3) | C25: Tahun pertama periode HCDP; judul kolom tahun terisi otomatis lima tahun ke depan. Sesuaikan dengan periode RPJMD/HCDP Dairi. | D25: 2027 | E25: Angka; nilai awal 2027 hanyalah penanda
- A26: F5 | B26: 2. Tujuan Organisasi | C26: Sasaran strategis organisasi yang didukung; ambil dari F1. | D26: Meningkatnya kualitas layanan adminduk | E26: Teks
- A27: F5 | B27: 3–8 | C27: Otomatis dari F4 (kebutuhan dan jenis, tujuan, sasaran, metode, jalur, konten dan penyelenggara). | E27: Jangan diubah
- A28: F5 | B28: 9–13. Peserta per tahun | C28: Target jumlah pegawai yang mengikuti setiap tahun pada periode HCDP. | D28: 20 | E28: Angka
- A29: F5 | B29: 14. Total Peserta | C29: Otomatis: jumlah kolom 9–13. | D29: 100 | E29: Rumus
- A30: F5 | B30: 15. Biaya per Peserta (Rp) | C30: Biaya per peserta sesuai tarif atau perhitungan kebutuhan (mis. tarif PNBP atau standar biaya daerah). Isi hanya dengan dasar yang bisa dipertanggungjawabkan. | D30: 1.500.000 | E30: Angka
- A31: F5 | B31: 16. Total Anggaran (Rp) | C31: Otomatis: total peserta dikali biaya per peserta. | D31: 150.000.000 | E31: Rumus
- A32: F5 | B32: 17. Level Penyelenggaraan | C32: Teknis (di unit kerja), Operasional (lintas unit), Strategis (tingkat organisasi). | D32: Operasional | E32: Dropdown
- A33: F5 | B33: 18–19. Status dan Catatan CLO | C33: Diisi CLO setelah memeriksa kesesuaian: Disetujui / Revisi / Ditolak; catat alasan. | D33: Disetujui | E33: Dropdown + teks
- A34: Rekap | B34: Seluruh sel | C34: Otomatis dari F4 dan F5: per tahun, per level, per status, per metode. | E34: Jangan diubah
- A35: Bahan Forum | B35: Kolom 4–7 | C35: Catat pembahasan, keputusan, PIC, dan batas waktu setiap agenda saat forum berlangsung. | E35: Teks / tanggal
- A37: DAFTAR PERIKSA
- A38: ☐ Setiap kebutuhan prioritas Tinggi sudah punya baris di F4 dengan tujuan, metode, dan penyelenggara.
- A39: ☐ Periode tahun di F5 sesuai periode HCDP/RPJMD Dairi.
- A40: ☐ Biaya per peserta punya dasar tertulis.
- A41: ☐ CLO sudah memberi status untuk semua baris sebelum dibawa ke forum strategis.

## Lembar: F4 Desain Pembelajaran  (ukuran terpakai A1:M46)

- A1: FORMULIR 4 – DESAIN PEMBELAJARAN (Kep. LAN 604/2025)
- A2: Satu baris = satu kebutuhan kompetensi (dari F3 di Instrumen 3.4, prioritas Tinggi/Sedang lebih dulu). Kuning diisi Tim.
- A4: No | B4: Kebutuhan Kompetensi | C4: Jenis Kompetensi | D4: Tujuan Pembelajaran | E4: Sasaran Peserta | F4: Metode Pembelajaran | G4: Bentuk Kegiatan | H4: Jalur Pembelajaran | I4: Ketersediaan Konten | J4: Penyelenggara / Sumber Belajar | K4: Terintegrasi Pengembangan Talenta? | L4: Pertimbangan Metode (profil SDM, anggaran, geografis, sarana) | M4: Catatan
- A5: 1 | B5: 2 | C5: 3 | D5: 4 | E5: 5 | F5: 6 | G5: 7 | H5: 8 | I5: 9 | J5: 10 | K5: 11 | L5: 12 | M5: 13
- A6: contoh | B6: Verifikasi dan validasi data | C6: Teknis | D6: Petugas mampu memverifikasi data ganda sesuai prosedur | E6: Pengelola data kependudukan | F6: Pengalaman | G6: Penugasan pendampingan dan komunitas belajar | H6: Pelatihan Nonklasikal | I6: Sebagian | J6: Dukcapil; BKPSDM | K6: Ya | L6: Jaringan tidak stabil di kecamatan; anggaran terbatas | M6: —
- A7: 1
- A8: 2
- A9: 3
- A10: 4
- A11: 5
- A12: 6
- A13: 7
- A14: 8
- A15: 9
- A16: 10
- A17: 11
- A18: 12
- A19: 13
- A20: 14
- A21: 15
- A22: 16
- A23: 17
- A24: 18
- A25: 19
- A26: 20
- A27: 21
- A28: 22
- A29: 23
- A30: 24
- A31: 25
- A32: 26
- A33: 27
- A34: 28
- A35: 29
- A36: 30
- A37: 31
- A38: 32
- A39: 33
- A40: 34
- A41: 35
- A42: 36
- A43: 37
- A44: 38
- A45: 39
- A46: 40

Pilihan dropdown (validasi): C7:C46: "Manajerial,Sosial Kultural,Teknis"; F7:F46: "Formal,Sosial,Pengalaman,Kombinasi"; H7:H46: "Pelatihan Klasikal,Pelatihan Nonklasikal,Pendidikan,Rekognisi Pembelajaran Lampau,Lainnya"; I7:I46: "Ada,Sebagian,Belum ada"; K7:K46: "Ya,Tidak"

## Lembar: F5 Verifikasi & Anggaran  (ukuran terpakai A1:S46)

- A1: FORMULIR 5 – VERIFIKASI KEBUTUHAN DAN RENCANA PENGEMBANGAN KOMPETENSI (oleh CLO; Kep. LAN 604/2025)
- A2: Kolom hijau terisi otomatis dari F4. Isi Tujuan Organisasi, target peserta per tahun, biaya per peserta, level penyelenggaraan, dan status verifikasi.
- A3: Tahun awal HCDP: | C3: 2027 | D3: ← sesuaikan dengan periode HCDP/RPJMD Dairi (5 tahun)
- A4: No | B4: Tujuan Organisasi | C4: Kebutuhan & Jenis Kompetensi | D4: Tujuan Pembelajaran | E4: Sasaran Peserta | F4: Metode | G4: Jalur Pembelajaran | H4: Ketersediaan Konten / Penyelenggara | I4: ="Peserta "&($C$3+0) | J4: ="Peserta "&($C$3+1) | K4: ="Peserta "&($C$3+2) | L4: ="Peserta "&($C$3+3) | M4: ="Peserta "&($C$3+4) | N4: Total Peserta | O4: Biaya per Peserta (Rp) | P4: Total Anggaran (Rp) | Q4: Level Penyelenggaraan | R4: Status Verifikasi CLO | S4: Catatan CLO
- A5: 1 | B5: 2 | C5: 3 | D5: 4 | E5: 5 | F5: 6 | G5: 7 | H5: 8 | I5: 9 | J5: 10 | K5: 11 | L5: 12 | M5: 13 | N5: 14 | O5: 15 | P5: 16 | Q5: 17 | R5: 18 | S5: 19
- A6: contoh | B6: Meningkatnya kualitas layanan adminduk | C6: Verifikasi dan validasi data / Teknis | D6: Petugas mampu memverifikasi data ganda | E6: Pengelola data kependudukan | F6: Pengalaman | G6: Pelatihan Nonklasikal | H6: Sebagian / Dukcapil; BKPSDM | I6: 20 | J6: 20 | K6: 20 | L6: 20 | M6: 20 | N6: 100 | O6: 1500000 | P6: 150000000 | Q6: Operasional | R6: Disetujui | S6: —
- A7: 1 | C7: =IF('F4 Desain Pembelajaran'!B7="","",'F4 Desain Pembelajaran'!B7&" / "&'F4 Desain Pembelajaran'!C7) | D7: =IF('F4 Desain Pembelajaran'!B7="","",'F4 Desain Pembelajaran'!D7) | E7: =IF('F4 Desain Pembelajaran'!B7="","",'F4 Desain Pembelajaran'!E7) | F7: =IF('F4 Desain Pembelajaran'!B7="","",'F4 Desain Pembelajaran'!F7) | G7: =IF('F4 Desain Pembelajaran'!B7="","",'F4 Desain Pembelajaran'!H7) | H7: =IF('F4 Desain Pembelajaran'!B7="","",'F4 Desain Pembelajaran'!I7&" / "&'F4 Desain Pembelajaran'!J7) | N7: =IF(COUNT(I7:M7)=0,"",SUM(I7:M7)) | P7: =IF(OR(N7="",O7=""),"",N7*O7)
- A8: 2
- A9: 3
- A10: 4
- A11: 5
- A12: 6
- A13: 7
- A14: 8
- A15: 9
- A16: 10
- A17: 11
- A18: 12
- A19: 13
- A20: 14
- A21: 15
- A22: 16
- A23: 17
- A24: 18
- A25: 19
- A26: 20
- A27: 21
- A28: 22
- A29: 23
- A30: 24
- A31: 25
- A32: 26
- A33: 27
- A34: 28
- A35: 29
- A36: 30
- A37: 31
- A38: 32
- A39: 33
- A40: 34
- A41: 35
- A42: 36
- A43: 37
- A44: 38
- A45: 39
- A46: 40

Pilihan dropdown (validasi): Q7:Q46: "Teknis,Operasional,Strategis"; R7:R46: "Belum diperiksa,Disetujui,Revisi,Ditolak"

## Lembar: Rekap Rencana & Anggaran  (ukuran terpakai A1:D32)

- A1: REKAP RENCANA DAN ANGGARAN (otomatis)
- A3: Per tahun
- A4: Tahun | B4: Total Peserta | C4: Total Anggaran (Rp)
- A5: ='F5 Verifikasi & Anggaran'!$C$3+0 | B5: =SUM('F5 Verifikasi & Anggaran'!I7:I46) | C5: =SUMPRODUCT('F5 Verifikasi & Anggaran'!I7:I46,'F5 Verifikasi & Anggaran'!$O7:$O46)
- A10: Total
- A12: Per level penyelenggaraan
- A13: Level | B13: Jumlah Kebutuhan | C13: Total Anggaran (Rp)
- A14: Teknis
- A15: Operasional
- A16: Strategis
- A18: Per status verifikasi CLO
- A19: Status | B19: Jumlah Kebutuhan
- A20: Belum diperiksa
- A21: Disetujui
- A22: Revisi
- A23: Ditolak
- A25: Per metode (dari F4)
- A26: Metode | B26: Jumlah Kebutuhan | C26: % dari Total
- A27: Formal
- A28: Sosial
- A29: Pengalaman
- A30: Kombinasi
- A32: Catatan: Peraturan LAN 6/2023 menyebut proporsi strategi pembelajaran 10% formal, 20% hubungan sosial dan umpan balik, 70% penugasan dan pengalaman kerja; tabel ini hanya cerminan awal dari usulan, bukan target kaku.

## Lembar: Bahan Forum Operasional  (ukuran terpakai A1:G12)

- A1: BAHAN FORUM PEMBELAJARAN LEVEL OPERASIONAL (dipimpin CLO)
- A2: Tujuan: memverifikasi usulan lintas unit/kelompok keahlian; menentukan mana yang diselesaikan di unit kerja, lintas unit, atau diusulkan ke level strategis, lengkap dengan waktu, jumlah peserta, dan estimasi anggaran.
- A4: No | B4: Agenda | C4: Bahan Pendukung | D4: Pembahasan / Catatan | E4: Keputusan | F4: PIC | G4: Batas Waktu
- A5: 1 | B5: Pembukaan dan tujuan forum | C5: Surat undangan; daftar hadir
- A6: 2 | B6: Paparan kondisi data dan temuan utama | C6: Laporan data dasar (3.6)
- A7: 3 | B7: Pembahasan kebutuhan kompetensi prioritas | C7: F3 Kesenjangan & Metode (3.4)
- A8: 4 | B8: Verifikasi desain pembelajaran (Formulir 4) | C8: F4 Desain Pembelajaran
- A9: 5 | B9: Penentuan level penyelesaian: teknis / operasional / strategis | C9: F5 kolom Level Penyelenggaraan
- A10: 6 | B10: Estimasi waktu, jumlah peserta, dan anggaran | C10: F5; Rekap Rencana & Anggaran
- A11: 7 | B11: Masalah non-learning yang perlu diteruskan | C11: F1 Gabungan (3.4)
- A12: 8 | B12: Kesepakatan dan tindak lanjut | C12: Catatan forum

---

# Langkah 5 Penetapan dan Dokumen HCDP

Berkas asal: `Instrumen_5_Penetapan_dan_Dokumen_HCDP.xlsx`


## Lembar: Panduan  (ukuran terpakai A1:E37)

- A1: PANDUAN – INSTRUMEN 5: FORUM STRATEGIS, PENETAPAN, DAN DOKUMEN HCDP
- A4: ALUR PENETAPAN
- A5: 1. Pastikan F5 (Instrumen 4) sudah diverifikasi CLO di forum level operasional; hanya baris berstatus 'Disetujui' dibawa ke F6.
- A6: 2. Tempel baris itu (paste values) ke sheet F6 Penetapan; samakan tahun awal HCDP.
- A7: 3. Forum pembelajaran level strategis (memakai Bahan Forum Strategis) menetapkan kebutuhan dan rencana: status Ditetapkan / Ditunda / Dicoret di kolom Q.
- A8: 4. Susun dokumen HCDP memakai sheet Kerangka Dokumen HCDP; pantau progres di sana.
- A9: 5. Pejabat pembina kepegawaian menetapkan dokumen HCDP (pengesahan). Draf keputusan penetapan dapat disusun terpisah.
- A10: 6. Sampaikan kebutuhan, rencana, hasil pemantauan dan evaluasi kepada LAN, serta laporkan penyelenggaraan Corpu secara tertulis oleh PPK atau pejabat berwenang (Peraturan LAN 6/2023 Pasal 21 dan 24).
- A11: 7. Evaluasi tahunan (Formulir 7–9) dan monitoring berjalan sebagai living document.
- A13: PENGISIAN KOLOM
- A14: Sheet | B14: Kolom | C14: Cara mengisi | D14: Contoh | E14: Ketentuan
- A15: F6 Penetapan | B15: Tahun awal HCDP (C3) | C15: Tahun pertama periode HCDP; judul kolom peserta terisi otomatis 5 tahun. Samakan dengan F5. | D15: 2027 | E15: Angka
- A16: F6 Penetapan | B16: 2–8 | C16: Tempel dari F5 Instrumen 4 (tujuan organisasi, kebutuhan dan jenis, tujuan pembelajaran, sasaran, metode, jalur, konten/penyelenggara). | E16: Teks (paste values; jangan tempel rumus)
- A17: F6 Penetapan | B17: 9–13. Peserta per tahun | C17: Tempel target peserta lima tahun dari F5. | D17: 20 | E17: Angka
- A18: F6 Penetapan | B18: 14. Total Peserta | C18: Otomatis: jumlah kolom 9–13. | D18: 100 | E18: Rumus
- A19: F6 Penetapan | B19: 15. Anggaran (Rp) | C19: Tempel total anggaran dari F5 (nilai, bukan rumus). Dasar: tarif PNBP atau perhitungan kebutuhan. | D19: 150.000.000 | E19: Angka
- A20: F6 Penetapan | B20: 16. Level Penyelenggaraan | C20: Teknis / Operasional / Strategis, sesuai hasil verifikasi. | D20: Operasional | E20: Dropdown
- A21: F6 Penetapan | B21: 17. Status Penetapan | C21: Keputusan forum strategis. Hanya 'Ditetapkan' yang masuk Rekap. | D21: Ditetapkan | E21: Dropdown: Ditetapkan / Ditunda / Dicoret
- A22: F6 Penetapan | B22: 18. Catatan Forum | C22: Alasan penundaan/pencoretan atau syarat penetapan. | E22: Teks
- A23: Rekap Penetapan | B23: Seluruh sel | C23: Otomatis dari F6; hanya baris Ditetapkan. | E23: Jangan diubah
- A24: Bahan Forum Strategis | B24: Kolom 4–7 | C24: Catat pembahasan, keputusan, PIC dan batas waktu per agenda saat forum. | E24: Teks / tanggal
- A25: Kerangka Dokumen HCDP | B25: Kolom 5–6 | C25: PIC penyusun tiap bagian dan status (Belum / Draf / Selesai); progres terhitung otomatis. | D25: Draf | E25: Dropdown pada status
- A26: Matriks Metode | B26: Seluruh sel | C26: Rujukan bentuk pembelajaran formal, sosial, dan pengalaman untuk mengisi kolom Bentuk Kegiatan di F4. | E26: Hanya baca
- A28: CATATAN PENTING
- A29: • Lampiran Pedoman HCDP memuat nomor yang berbeda pada Anak Lampiran 3 (597/K.1/PDP.09/2025) dibanding keputusan induk (604/K.1/HKM.02.2/2025); kemungkinan salah ketik di sumber, jadi rujuk Keputusan 604/2025 untuk dasar hukum.
- A30: • Pedoman HCDP menyebut dokumen ditetapkan oleh pejabat pembina kepegawaian. Bentuk produk hukum (keputusan Bupati atau lainnya) mengikuti ketentuan produk hukum daerah Dairi; konfirmasi dengan Bagian Hukum.
- A31: • Rencana penempatan kembali pegawai selesai pendidikan/pelatihan perlu bahan dari bidang mutasi/pengembangan karier.
- A33: DAFTAR PERIKSA
- A34: ☐ Semua baris F6 berasal dari F5 berstatus Disetujui.
- A35: ☐ Anggaran F6 sama dengan F5 dan punya dasar perhitungan.
- A36: ☐ Forum strategis sudah menetapkan status tiap baris dan notulen tersimpan.
- A37: ☐ Seluruh bagian Kerangka Dokumen HCDP berstatus Selesai sebelum pengesahan.

## Lembar: F6 Penetapan  (ukuran terpakai A1:R46)

- A1: FORMULIR 6 – PENETAPAN KEBUTUHAN DAN RENCANA PENGEMBANGAN KOMPETENSI (Kep. LAN 604/2025)
- A2: Tempel (paste values) baris berstatus 'Disetujui' dari F5 Instrumen 4. Forum strategis menetapkan status akhir pada kolom Q (Status Penetapan). Kolom hijau otomatis.
- A3: Tahun awal HCDP: | C3: 2027 | D3: ← samakan dengan F5
- A4: No | B4: Tujuan Organisasi | C4: Kebutuhan & Jenis Kompetensi | D4: Tujuan Pembelajaran | E4: Sasaran Peserta | F4: Metode | G4: Jalur Pembelajaran | H4: Ketersediaan Konten / Penyelenggara | I4: ="Peserta "&($C$3+0) | J4: ="Peserta "&($C$3+1) | K4: ="Peserta "&($C$3+2) | L4: ="Peserta "&($C$3+3) | M4: ="Peserta "&($C$3+4) | N4: Total Peserta | O4: Anggaran (Rp) | P4: Level Penyelenggaraan | Q4: Status Penetapan (Forum Strategis) | R4: Catatan Forum
- A5: 1 | B5: 2 | C5: 3 | D5: 4 | E5: 5 | F5: 6 | G5: 7 | H5: 8 | I5: 9 | J5: 10 | K5: 11 | L5: 12 | M5: 13 | N5: 14 | O5: 15 | P5: 16 | Q5: 17 | R5: 18
- A6: contoh | B6: Meningkatnya kualitas layanan adminduk | C6: Verifikasi dan validasi data / Teknis | D6: Petugas mampu memverifikasi data ganda | E6: Pengelola data kependudukan | F6: Pengalaman | G6: Pelatihan Nonklasikal | H6: Sebagian / Dukcapil; BKPSDM | I6: 20 | J6: 20 | K6: 20 | L6: 20 | M6: 20 | N6: 100 | O6: 150000000 | P6: Operasional | Q6: Ditetapkan | R6: —
- A7: 1 | N7: =IF(COUNT(I7:M7)=0,"",SUM(I7:M7))
- A8: 2
- A9: 3
- A10: 4
- A11: 5
- A12: 6
- A13: 7
- A14: 8
- A15: 9
- A16: 10
- A17: 11
- A18: 12
- A19: 13
- A20: 14
- A21: 15
- A22: 16
- A23: 17
- A24: 18
- A25: 19
- A26: 20
- A27: 21
- A28: 22
- A29: 23
- A30: 24
- A31: 25
- A32: 26
- A33: 27
- A34: 28
- A35: 29
- A36: 30
- A37: 31
- A38: 32
- A39: 33
- A40: 34
- A41: 35
- A42: 36
- A43: 37
- A44: 38
- A45: 39
- A46: 40

Pilihan dropdown (validasi): P7:P46: "Teknis,Operasional,Strategis"; Q7:Q46: "Ditetapkan,Ditunda,Dicoret"

## Lembar: Rekap Penetapan  (ukuran terpakai A1:D25)

- A1: REKAP PENETAPAN (otomatis; hanya baris berstatus Ditetapkan)
- A3: Per tahun
- A4: Tahun | B4: Total Peserta
- A5: ='F6 Penetapan'!$C$3+0 | B5: =SUMIF('F6 Penetapan'!$Q$7:$Q$46,"Ditetapkan",'F6 Penetapan'!I7:I46)
- A10: Total
- A12: Anggaran
- A13: Total anggaran ditetapkan (Rp)
- A15: Per level penyelenggaraan
- A16: Level | B16: Jumlah Kebutuhan | C16: Anggaran (Rp)
- A17: Teknis | C17: =SUMIFS('F6 Penetapan'!$O$7:$O$46,'F6 Penetapan'!$P$7:$P$46,A17,'F6 Penetapan'!$Q$7:$Q$46,"Ditetapkan")
- A18: Operasional
- A19: Strategis
- A21: Per status penetapan
- A22: Status | B22: Jumlah Kebutuhan
- A23: Ditetapkan
- A24: Ditunda
- A25: Dicoret

## Lembar: Bahan Forum Strategis  (ukuran terpakai A1:G12)

- A1: BAHAN FORUM PEMBELAJARAN LEVEL STRATEGIS (penetapan oleh pejabat pembina kepegawaian)
- A2: Forum menetapkan kebutuhan dan HCDP Instansi yang telah diverifikasi pada forum level operasional; dokumen memuat perencanaan rinci agar dapat dimonitor tiap tahun.
- A4: No | B4: Agenda | C4: Bahan Pendukung | D4: Pembahasan / Catatan | E4: Keputusan | F4: PIC | G4: Batas Waktu
- A5: 1 | B5: Pembukaan oleh pimpinan forum (PPK) | C5: Undangan; daftar hadir
- A6: 2 | B6: Paparan laporan data dasar | C6: Laporan 3.6
- A7: 3 | B7: Paparan hasil verifikasi CLO | C7: F5 Instrumen 4; Rekap Penetapan
- A8: 4 | B8: Penetapan arah dan prioritas pengembangan kompetensi | C8: F6 Penetapan
- A9: 5 | B9: Penetapan rencana 5 tahun: waktu, target peserta, anggaran | C9: F6; Rekap Penetapan
- A10: 6 | B10: Penugasan tindak lanjut masalah non-learning | C10: F1 Gabungan (3.4)
- A11: 7 | B11: Penugasan penyusunan dokumen HCDP dan rencana monitoring tahunan | C11: Kerangka Dokumen HCDP
- A12: 8 | B12: Penutup dan kesepakatan tindak lanjut | C12: Catatan forum

## Lembar: Kerangka Dokumen HCDP  (ukuran terpakai A1:F20)

- A1: KERANGKA PENYUSUNAN DOKUMEN HCDP (sistematika menurut Anak Lampiran 3 Kep. LAN 604/2025)
- A2: Sistematika bersifat acuan ('dapat disusun menurut'); dokumen HCDP adalah living document yang disesuaikan dengan kebutuhan instansi.
- A4: No | B4: Bagian | C4: Isi yang diminta | D4: Sumber Data (Instrumen) | E4: PIC | F4: Status
- A5: 1 | B5: Halaman sampul dan pengesahan | C5: Sampul depan dan halaman pengesahan oleh pejabat pembina kepegawaian | D5: SK penetapan | F5: Belum
- A6: 2 | B6: Kata pengantar, daftar isi, daftar tabel, daftar gambar | C6: Kelengkapan dokumen | D6: — | F6: Belum
- A7: 3 | B7: Bab I – 1.1 Latar belakang | C7: Urgensi HCDP, tantangan dan dampak bila tidak direncanakan, serta amanat kebijakan nasional | D7: Laporan 3.6; dasar hukum | F7: Belum
- A8: 4 | B8: Bab I – 1.2 Tujuan dan manfaat | C8: Tujuan dan manfaat sebagai respons atas kondisi di latar belakang | D8: Pedoman HCDP | F8: Belum
- A9: 5 | B9: Bab I – 1.3 Dasar hukum | C9: Daftar peraturan perundang-undangan rujukan | D9: Panduan 3.2 | F9: Belum
- A10: 6 | B10: Bab II – 1.4 Susunan organisasi dan tata kerja | C10: SOTK (diagram/narasi/tabel) dan struktur ASN Corpu instansi (aktor, peran, pengelolaan pembelajaran) | D10: SK struktur Corpu; peta jabatan | F10: Belum
- A11: 7 | B11: Bab II – 1.5 Profil pegawai instansi | C11: Pegawai menurut status, jabatan, pendidikan, kelompok usia, kondisi dan tantangan pembelajaran | D11: Data Pegawai (Instrumen 3.1); Profil Pegawai 3.4 | F11: Belum
- A12: 8 | B12: Bab II – 1.6 Tujuan dan sasaran strategis | C12: Tujuan dan sasaran strategis periode berjalan dari RPJP/RPJM, Renstra, SOTK, visi-misi SDM | D12: F1 Gabungan (3.4); Renstra/RPJMD | F12: Belum
- A13: 9 | B13: Bab II – 1.7 Arah pembelajaran instansi | C13: Arah pembelajaran yang ditetapkan top-down oleh Dewan Pengarah dan hasil identifikasi teknis dari tiap unit | D13: Keputusan Dewan Pengarah | F13: Belum
- A14: 10 | B14: Bab III – 1.8 Kebutuhan pembelajaran pegawai | C14: Diagnosis kebutuhan strategis: mandat, tupoksi, core business, arah kebijakan, daftar jabatan kritis (COL); kelompok kompetensi inti, generik, teknis | D14: F1–F3 (3.4); Rekap Kompetensi 3.3 | F14: Belum
- A15: 11 | B15: Bab III – 1.9 Kebutuhan dan rencana pengembangan strategis | C15: Daftar rencana kritis dan strategis hasil verifikasi, lengkap dengan desain pembelajaran, target peserta, dan anggaran | D15: F4–F6 (Instrumen 4 dan 5) | F15: Belum
- A16: 12 | B16: Bab III – 1.10 Rencana monitoring dan evaluasi | C16: Rencana monitoring dan evaluasi (Formulir 7, 8, 9); evaluasi kesesuaian rencana dapat dilakukan setiap tahun dan dilaporkan ke LAN | D16: Formulir 7–9 (Langkah 7) | F16: Belum
- A17: 13 | B17: Rencana penempatan kembali | C17: Strategi menempatkan kembali ASN setelah pendidikan/pelatihan agar selaras dengan manajemen karier dan talenta | D17: Kebijakan BKPSDM; manajemen talenta | F17: Belum
- A18: 14 | B18: Bab IV – Penutup | C18: Penutup dokumen | D18: — | F18: Belum
- B20: Progres penyusunan | C20: =COUNTIF(F5:F18,"Selesai")/COUNTA(B5:B18)

Pilihan dropdown (validasi): F5:F18: "Belum,Draf,Selesai"

## Lembar: Matriks Metode  (ukuran terpakai A1:C24)

- A1: MATRIKS BENTUK PEMBELAJARAN (ringkasan Anak Lampiran 2 Kep. LAN 604/2025) – acuan mengisi kolom Bentuk Kegiatan di F4
- A3: Metode | B3: Bentuk | C3: Ringkasan
- A4: Formal | B4: Pendidikan berjenjang (D/S1/S2/S3) | C4: Pendidikan tinggi formal sesuai ketentuan tugas belajar ASN
- A5: Formal | B5: Pelatihan | C5: Pelatihan terstruktur: kepemimpinan, manajerial, teknis, fungsional, sosial kultural
- A6: Formal | B6: Seminar / konferensi / sarasehan | C6: Pertemuan ilmiah dengan pakar/praktisi; memperbarui pengetahuan terkini
- A7: Formal | B7: Workshop / lokakarya | C7: Pertemuan ilmiah dengan penugasan menghasilkan produk selama kegiatan
- A8: Formal | B8: Kursus | C8: Pembelajaran pengetahuan/keterampilan berdurasi singkat, biasanya oleh lembaga nonformal
- A9: Formal | B9: Penataran | C9: Peningkatan pengetahuan dan karakter PNS pada bidang tertentu
- A10: Formal | B10: Bimbingan teknis | C10: Bantuan menyelesaikan masalah khusus dan teknis
- A11: Formal | B11: Sosialisasi | C11: Memasyarakatkan pengetahuan/kebijakan agar dipahami ASN
- A12: Formal | B12: e-learning | C12: Pelatihan memanfaatkan teknologi informasi dan komunikasi
- A13: Formal | B13: Pelatihan jarak jauh | C13: Pembelajaran terstruktur dipandu penyelenggara secara jarak jauh
- A14: Sosial | B14: Coaching | C14: Pembimbingan peningkatan kinerja untuk memecahkan masalah tugas; bisa terintegrasi dengan pelatihan atau berdiri sendiri
- A15: Sosial | B15: Mentoring | C15: Transfer pengetahuan dan keterampilan antara mentor dan mentee; tatap muka atau virtual
- A16: Sosial | B16: Komunitas belajar berdasarkan kepakaran | C16: Kumpulan pegawai berbagi pengetahuan, keterampilan, dan sikap perilaku
- A17: Pengalaman | B17: Squad team | C17: Kerja kelompok yang anggotanya dipilih berbasis kompetensi, fleksibel, dapat lintas unit/instansi
- A18: Pengalaman | B18: Patok banding | C18: Membandingkan dan mengukur kegiatan organisasi lain yang sejenis
- A19: Pengalaman | B19: Magang | C19: Menguasai keterampilan dengan terlibat langsung dalam pekerjaan (learning by doing)
- A20: Pengalaman | B20: Detasering (secondment) | C20: Penempatan ASN bertugas di tempat lain untuk jangka waktu tertentu
- A21: Pengalaman | B21: Pertukaran ASN | C21: Pertukaran ASN dengan pegawai swasta/BUMN/BUMD paling lama 1 tahun; dikoordinasikan LAN dan BKN
- A22: Pengalaman | B22: Bimbingan di tempat kerja | C22: Pendampingan oleh rekan kerja yang lebih ahli di lingkungan kerja
- A23: Pengalaman | B23: Komunitas belajar (problem solving) | C23: Perkumpulan berbasis kebutuhan sejenis untuk berbagi dan memecahkan masalah
- A24: Pengalaman | B24: Pembelajaran alam terbuka (outbound) | C24: Pembelajaran melalui simulasi

---

# Langkah 6 IDP

Berkas asal: `Instrumen_6_IDP_Individual_Development_Plan.xlsx`


## Lembar: Panduan  (ukuran terpakai A1:C25)

- A1: INSTRUMEN IDP (Individual Development Plan) – Kabupaten Dairi
- A2: Mengacu Keplan 605/2025 (Pedoman IDP). Isi sel kuning; sel hijau terisi otomatis; baris abu-abu = contoh.
- A4: ALUR
- A5: 1 | B5: Triwulan I tahun berjalan: dialog kinerja atasan–pegawai; isi Formulir 1 (sheet 'F1 IDP') bagian A–C. | C5: Pegawai & atasan langsung
- A6: 2 | B6: Pindahkan usulan ke sheet 'Daftar Rencana IDP' (1 baris = 1 kompetensi yang dikembangkan). | C6: Pegawai / admin OPD
- A7: 3 | B7: Verifikasi usulan (bagian D): kesesuaian dengan HCDP, ketersediaan anggaran, level pembelajaran. | C7: Kelompok Keahlian / Koordinator Pembelajaran
- A8: 4 | B8: Rekap per level (strategis/operasional/teknis) otomatis di 'F2 Rekap'. Dipakai sebagai masukan HCDP tahun berikutnya. | C8: Tim Pengembangan Kompetensi
- A9: 5 | B9: Tuangkan rencana ke SKP atau ekspektasi khusus pimpinan di sheet 'Penuangan SKP'. | C9: Atasan langsung
- A10: 6 | B10: Triwulan IV: evaluasi realisasi (bagian E) dalam penilaian kinerja; isi kolom Realisasi pada Daftar Rencana. | C10: Pegawai & atasan
- A12: PANDUAN KOLOM – F1 IDP
- A13: A. Data Diri | B13: NIP, nama, jabatan, unit kerja, golongan, status (PNS/PPPK), pendidikan terakhir. | C13: Dari data kepegawaian
- A14: B.1 Arah pengembangan | B14: Arah/visi pengembangan organisasi (mis. dari RPJMD/renstra) yang relevan dengan jabatan. | C14: Salin dari dokumen perencanaan
- A15: B.2 IKU | B15: Indikator Kinerja Utama unit/organisasi yang terkait jabatan. | C15: Dari perjanjian kinerja
- A16: B.3 Kinerja individu | B16: Capaian SKP tahun sebelumnya dan gap kinerja yang teridentifikasi. | C16: Dari e-kinerja
- A17: B.4 Kompetensi jabatan | B17: Standar kompetensi jabatan (teknis, manajerial, sosial kultural) vs kondisi saat ini. | C17: Dari standar kompetensi / hasil penilaian
- A18: B.5 Rencana karier | B18: Aspirasi jabatan 1–5 tahun ke depan. | C18: Hasil dialog
- A19: C. Usulan rencana | B19: Kompetensi yang dikembangkan, bentuk (pengetahuan/keterampilan/perilaku), metode, waktu, JP. | C19: Hasil dialog kinerja
- A20: D. Hasil verifikasi | B20: Disetujui / Revisi / Ditolak beserta catatan dan level pembelajaran. | C20: Verifikator
- A21: E. Evaluasi kinerja | B21: Realisasi dan dampak pada kinerja, tindak lanjut. | C21: Triwulan IV
- A23: ATURAN METODE (Matriks Metode) | B23: Pengetahuan → Formal + Sosial; Keterampilan/Perilaku → Pengalaman + Sosial. Proporsi acuan strategi 10:20:70 (formal:sosial:pengalaman) – PerLAN 6/2023 Pasal 18.
- A24: JP | B24: PNS paling sedikit 20 JP/tahun (PP 11/2017 jo PP 17/2020 Pasal 203). Batas PPPK sesuai pedoman IDP (maks 24 JP) – konfirmasi ulang dengan Bagian Hukum/BKN.
- A25: CATATAN | B25: Pilihan dropdown dan penentuan level pembelajaran adalah usulan Tim; sesuaikan dengan keputusan CLO.

## Lembar: F1 IDP  (ukuran terpakai A1:D33)

- A1: FORMULIR 1 – ALAT BANTU PENYUSUNAN IDP (satu lembar per pegawai; salin sheet ini)
- A3: A. DATA DIRI
- A4: NIP
- A5: Nama
- A6: Jabatan
- A7: Unit Kerja / OPD
- A8: Pangkat/Golongan
- A9: Status (PNS/PPPK)
- A10: Pendidikan terakhir
- A11: Atasan langsung
- A12: B. INFORMASI DASAR
- A13: 1. Arah pengembangan organisasi
- A14: 2. IKU terkait
- A15: 3. Kinerja individu (capaian SKP & gap)
- A16: 4. Kompetensi jabatan (standar vs kondisi)
- A17: 5. Rencana karier
- A18: C. USULAN RENCANA PENGEMBANGAN (hasil dialog kinerja)
- A19: Kompetensi yang dikembangkan | B19: Bentuk & metode (formal/sosial/pengalaman) | C19: Waktu & JP | D19: Hasil yang diharapkan
- A25: D. HASIL VERIFIKASI
- A26: Keputusan (Disetujui/Revisi/Ditolak)
- A27: Level pembelajaran (Strategis/Operasional/Teknis)
- A28: Catatan verifikator
- A29: Nama & tanggal verifikator
- A30: E. EVALUASI KINERJA (Triwulan IV)
- A31: Realisasi pengembangan (JP & kegiatan)
- A32: Dampak pada kinerja
- A33: Tindak lanjut / IDP tahun berikut

Pilihan dropdown (validasi): B9: "PNS,PPPK"; B26: "Disetujui,Revisi,Ditolak"; B27: "Strategis,Operasional,Teknis"

## Lembar: Daftar Rencana IDP  (ukuran terpakai A1:V205)

- A1: DAFTAR RENCANA IDP – 1 baris = 1 kompetensi
- A2: Tahun IDP: | B2: 2027
- A4: No | B4: NIP | C4: Nama | D4: Jabatan | E4: OPD | F4: Status (PNS/PPPK) | G4: Jenis Kompetensi | H4: Nama Kompetensi | I4: Bentuk | J4: Metode Disarankan (otomatis) | K4: Metode Formal | L4: Metode Sosial | M4: Metode Pengalaman | N4: Rencana JP | O4: Triwulan Pelaksanaan | P4: Level Pembelajaran | Q4: Kelompok Keahlian | R4: Keputusan Verifikasi | S4: Catatan Verifikator | T4: Realisasi JP | U4: Status Realisasi | V4: Dampak pada Kinerja
- A5: 1 | B5: 198501012010011001 | C5: (contoh) Budi | D5: Analis SDM Aparatur | E5: BKPSDM | F5: PNS | G5: Teknis | H5: Analisis kebutuhan pelatihan | I5: Keterampilan | J5: =IF(I5="Pengetahuan","Formal + Sosial",IF(OR(I5="Keterampilan",I5="Perilaku"),"Pengalaman + Sosial","")) | L5: Coaching oleh atasan | M5: Penugasan penyusunan HCDP | N5: 20 | O5: II | P5: Operasional | Q5: Pengembangan Kompetensi | R5: Disetujui | T5: 20 | U5: Selesai | V5: Dokumen HCDP selesai tepat waktu
- A6: 1
- A7: 2
- A8: 3
- A9: 4
- A10: 5
- A11: 6
- A12: 7
- A13: 8
- A14: 9
- A15: 10
- A16: 11
- A17: 12
- A18: 13
- A19: 14
- A20: 15
- A21: 16
- A22: 17
- A23: 18
- A24: 19
- A25: 20
- A26: 21
- A27: 22
- A28: 23
- A29: 24
- A30: 25
- A31: 26
- A32: 27
- A33: 28
- A34: 29
- A35: 30
- A36: 31
- A37: 32
- A38: 33
- A39: 34
- A40: 35
- A41: 36
- A42: 37
- A43: 38
- A44: 39
- A45: 40
- A46: 41
- A47: 42
- A48: 43
- A49: 44
- A50: 45
- A51: 46
- A52: 47
- A53: 48
- A54: 49
- A55: 50
- A56: 51
- A57: 52
- A58: 53
- A59: 54
- A60: 55
- A61: 56
- A62: 57
- A63: 58
- A64: 59
- A65: 60
- A66: 61
- A67: 62
- A68: 63
- A69: 64
- A70: 65
- A71: 66
- A72: 67
- A73: 68
- A74: 69
- A75: 70
- A76: 71
- A77: 72
- A78: 73
- A79: 74
- A80: 75
- A81: 76
- A82: 77
- A83: 78
- A84: 79
- A85: 80
- A86: 81
- A87: 82
- A88: 83
- A89: 84
- A90: 85
- A91: 86
- A92: 87
- A93: 88
- A94: 89
- A95: 90
- A96: 91
- A97: 92
- A98: 93
- A99: 94
- A100: 95
- A101: 96
- A102: 97
- A103: 98
- A104: 99
- A105: 100
- A106: 101
- A107: 102
- A108: 103
- A109: 104
- A110: 105
- A111: 106
- A112: 107
- A113: 108
- A114: 109
- A115: 110
- A116: 111
- A117: 112
- A118: 113
- A119: 114
- A120: 115
- A121: 116
- A122: 117
- A123: 118
- A124: 119
- A125: 120
- A126: 121
- A127: 122
- A128: 123
- A129: 124
- A130: 125
- A131: 126
- A132: 127
- A133: 128
- A134: 129
- A135: 130
- A136: 131
- A137: 132
- A138: 133
- A139: 134
- A140: 135
- A141: 136
- (... baris selanjutnya dipotong; struktur kolom berulang)

Pilihan dropdown (validasi): F6:F205: "PNS,PPPK"; G6:G205: "Teknis,Manajerial,Sosial Kultural"; I6:I205: "Pengetahuan,Keterampilan,Perilaku"; O6:O205: "I,II,III,IV"; P6:P205: "Strategis,Operasional,Teknis"; R6:R205: "Disetujui,Revisi,Ditolak"; U6:U205: "Selesai,Sebagian,Belum,Dibatalkan"

## Lembar: F2 Rekap  (ukuran terpakai A1:I24)

- A1: FORMULIR 2 – REKAP RENCANA IDP PER LEVEL PEMBELAJARAN
- A2: Otomatis dari 'Daftar Rencana IDP' (hanya baris berkeputusan 'Disetujui').
- A4: Level Pembelajaran | B4: Jumlah Rencana | C4: Rencana Berstatus Revisi | D4: Total JP Rencana | E4: Rencana Formal | F4: Rencana Sosial | G4: Rencana Pengalaman | H4: Total JP Realisasi | I4: % Realisasi JP
- A5: Strategis | B5: =COUNTIFS('Daftar Rencana IDP'!$P$6:$P$205,A5,'Daftar Rencana IDP'!$R$6:$R$205,"Disetujui") | C5: =COUNTIFS('Daftar Rencana IDP'!$P$6:$P$205,A5,'Daftar Rencana IDP'!$R$6:$R$205,"Revisi") | D5: =SUMIFS('Daftar Rencana IDP'!$N$6:$N$205,'Daftar Rencana IDP'!$P$6:$P$205,A5,'Daftar Rencana IDP'!$R$6:$R$205,"Disetujui") | E5: =COUNTIFS('Daftar Rencana IDP'!$P$6:$P$205,A5,'Daftar Rencana IDP'!$R$6:$R$205,"Disetujui",'Daftar Rencana IDP'!$K$6:$K$205,"<>") | F5: =COUNTIFS('Daftar Rencana IDP'!$P$6:$P$205,A5,'Daftar Rencana IDP'!$R$6:$R$205,"Disetujui",'Daftar Rencana IDP'!$L$6:$L$205,"<>") | G5: =COUNTIFS('Daftar Rencana IDP'!$P$6:$P$205,A5,'Daftar Rencana IDP'!$R$6:$R$205,"Disetujui",'Daftar Rencana IDP'!$M$6:$M$205,"<>") | H5: =SUMIFS('Daftar Rencana IDP'!$T$6:$T$205,'Daftar Rencana IDP'!$P$6:$P$205,A5,'Daftar Rencana IDP'!$R$6:$R$205,"Disetujui") | I5: =IF(D5=0,"",H5/D5)
- A6: Operasional
- A7: Teknis
- A8: TOTAL
- A11: Rekap per Kelompok Keahlian
- A12: Kelompok Keahlian | B12: Jumlah Rencana | C12: Total JP Rencana | D12: Total JP Realisasi
- A24: Isi nama Kelompok Keahlian di kolom kuning persis seperti di Daftar Rencana.

## Lembar: Penuangan SKP  (ukuran terpakai A1:K105)

- A1: PENUANGAN IDP KE SKP / EKSPEKTASI KHUSUS PIMPINAN
- A2: Pilih jalur penuangan; rencana pengembangan menjadi bagian kinerja yang dinilai.
- A4: No | B4: NIP | C4: Nama | D4: Rencana Hasil Kerja Pimpinan (yang diintervensi) | E4: Rencana Hasil Kerja Pegawai (SKP) | F4: Indikator Kinerja Individu | G4: Target | H4: Jalur Penuangan | I4: Kompetensi/IDP Terkait | J4: Ekspektasi Khusus Pimpinan (jika ada) | K4: Status Penuangan
- A5: 1 | B5: (contoh) | C5: (contoh) Budi | D5: Tersusunnya HCDP instansi | E5: Menyusun dokumen HCDP 2027–2031 | F5: Dokumen HCDP selesai dan ditetapkan | G5: 1 dokumen | H5: Cascading ke SKP | I5: Analisis kebutuhan pelatihan | K5: Sudah
- A6: 1
- A7: 2
- A8: 3
- A9: 4
- A10: 5
- A11: 6
- A12: 7
- A13: 8
- A14: 9
- A15: 10
- A16: 11
- A17: 12
- A18: 13
- A19: 14
- A20: 15
- A21: 16
- A22: 17
- A23: 18
- A24: 19
- A25: 20
- A26: 21
- A27: 22
- A28: 23
- A29: 24
- A30: 25
- A31: 26
- A32: 27
- A33: 28
- A34: 29
- A35: 30
- A36: 31
- A37: 32
- A38: 33
- A39: 34
- A40: 35
- A41: 36
- A42: 37
- A43: 38
- A44: 39
- A45: 40
- A46: 41
- A47: 42
- A48: 43
- A49: 44
- A50: 45
- A51: 46
- A52: 47
- A53: 48
- A54: 49
- A55: 50
- A56: 51
- A57: 52
- A58: 53
- A59: 54
- A60: 55
- A61: 56
- A62: 57
- A63: 58
- A64: 59
- A65: 60
- A66: 61
- A67: 62
- A68: 63
- A69: 64
- A70: 65
- A71: 66
- A72: 67
- A73: 68
- A74: 69
- A75: 70
- A76: 71
- A77: 72
- A78: 73
- A79: 74
- A80: 75
- A81: 76
- A82: 77
- A83: 78
- A84: 79
- A85: 80
- A86: 81
- A87: 82
- A88: 83
- A89: 84
- A90: 85
- A91: 86
- A92: 87
- A93: 88
- A94: 89
- A95: 90
- A96: 91
- A97: 92
- A98: 93
- A99: 94
- A100: 95
- A101: 96
- A102: 97
- A103: 98
- A104: 99
- A105: 100

Pilihan dropdown (validasi): H6:H105: "Cascading ke SKP,Ekspektasi khusus pimpinan"; K6:K105: "Sudah,Belum"

## Lembar: Matriks Metode  (ukuran terpakai A1:C8)

- A1: MATRIKS METODE PEMBELAJARAN (acuan IDP)
- A3: Kelompok | B3: Contoh Metode | C3: Cocok untuk
- A4: Formal | B4: Pelatihan klasikal/non-klasikal, e-learning, seminar, kursus, tugas belajar | C4: Pengetahuan
- A5: Sosial | B5: Coaching, mentoring, konseling, komunitas belajar, benchmarking, diskusi kelompok | C5: Pengetahuan, Keterampilan, Perilaku
- A6: Pengalaman | B6: Magang, detasering, penugasan khusus, squad team, rotasi, job shadowing | C6: Keterampilan, Perilaku
- A8: Acuan proporsi 10:20:70 (formal:sosial:pengalaman) – PerLAN 6/2023 Pasal 18.

---

# Langkah 7 Evaluasi F7 F8 F9

Berkas asal: `Instrumen_7_Evaluasi_HCDP_F7_F8_F9.xlsx`


## Lembar: Panduan  (ukuran terpakai A1:B10)

- A1: INSTRUMEN EVALUASI HCDP – Formulir 7, 8, 9 – Kabupaten Dairi
- A2: Sel kuning = isian; hijau = otomatis; abu-abu = contoh.
- A4: ALUR EVALUASI
- A5: F7 Kesesuaian Rencana | B5: Dinilai tiap akhir tahun: apakah realisasi pembelajaran sesuai rencana HCDP (program, peserta, JP, waktu, anggaran). Hasilnya dasar revisi HCDP (dokumen hidup, dievaluasi tahunan).
- A6: F8 Desain Pembelajaran | B6: Dinilai setelah program: apakah desain (tujuan, materi, metode, narasumber, sarana) sesuai kebutuhan dan efektif. Skala 1–4 oleh peserta/penyelenggara.
- A7: F9 Pasca-Program | B7: Dinilai beberapa bulan setelah program: perubahan perilaku dan dampak pada kinerja; opsi model Kirkpatrick (L1–L4), RoTI atau CIPPO.
- A8: Rekap Evaluasi | B8: Ringkasan otomatis untuk laporan ke CLO dan Dewan Pengarah.
- A9: SKALA (usulan Tim) | B9: 1 = Tidak sesuai, 2 = Kurang sesuai, 3 = Sesuai, 4 = Sangat sesuai. Batas baik ≥3,0; perlu perbaikan <3,0. Ini usulan Tim, bukan ketentuan LAN.
- A10: CATATAN | B10: Struktur kolom disusun dari gambaran Formulir 7–9 pada Keplan 604/2025; samakan dengan lampiran resmi sebelum dipakai.

## Lembar: F7 Kesesuaian Rencana  (ukuran terpakai A1:Q47)

- A1: FORMULIR 7 – EVALUASI KESESUAIAN RENCANA (HCDP vs Realisasi)
- A4: No | B4: Program Pembelajaran (HCDP) | C4: OPD / Sasaran | D4: Peserta Rencana | E4: Peserta Realisasi | F4: JP Rencana | G4: JP Realisasi | H4: Anggaran Rencana (Rp) | I4: Anggaran Realisasi (Rp) | J4: % Peserta | K4: % JP | L4: % Anggaran | M4: Waktu Sesuai? (Ya/Tidak) | N4: Metode Sesuai? (Ya/Tidak) | O4: Status Kesesuaian | P4: Kendala | Q4: Rekomendasi/Revisi HCDP
- A5: 0 | B5: (contoh) Pelatihan Analisis Kebutuhan | C5: BKPSDM | D5: 20 | E5: 18 | F5: 20 | G5: 20 | H5: 40000000 | I5: 36000000 | J5: =IF(D5="","",E5/D5) | K5: =IF(F5="","",G5/F5) | L5: =IF(H5="","",I5/H5) | M5: Ya | N5: Ya | O5: =IF(D5="","",IF(AND(J5>=0.8,K5>=0.8,L5<=1.05,M5="Ya",N5="Ya"),"Sesuai",IF(OR(J5<0.5,K5<0.5),"Tidak sesuai","Sebagian"))) | P5: 2 peserta berhalangan | Q5: Jadwalkan susulan
- A6: 1
- A7: 2
- A8: 3
- A9: 4
- A10: 5
- A11: 6
- A12: 7
- A13: 8
- A14: 9
- A15: 10
- A16: 11
- A17: 12
- A18: 13
- A19: 14
- A20: 15
- A21: 16
- A22: 17
- A23: 18
- A24: 19
- A25: 20
- A26: 21
- A27: 22
- A28: 23
- A29: 24
- A30: 25
- A31: 26
- A32: 27
- A33: 28
- A34: 29
- A35: 30
- A36: 31
- A37: 32
- A38: 33
- A39: 34
- A40: 35
- A41: 36
- A42: 37
- A43: 38
- A44: 39
- A45: 40
- A47: Aturan status (usulan Tim): Sesuai bila peserta ≥80%, JP ≥80%, anggaran ≤105% rencana, waktu & metode sesuai; Tidak sesuai bila peserta atau JP <50%; selain itu Sebagian.

Pilihan dropdown (validasi): M6:N45: "Ya,Tidak"

## Lembar: F8 Desain Pembelajaran  (ukuran terpakai A1:M106)

- A1: FORMULIR 8 – EVALUASI DESAIN PEMBELAJARAN
- A2: Skor 1–4 per aspek; satu baris per responden/penilaian program.
- A3: Isi skor dengan angka 1–4 (dropdown).
- A5: No | B5: Program | C5: Tanggal | D5: Penilai (Peserta/Penyelenggara/Atasan) | E5: Kejelasan tujuan | F5: Relevansi materi | G5: Kesesuaian metode | H5: Kualitas narasumber/fasilitator | I5: Sarana & waktu | J5: Dukungan penerapan di tempat kerja | K5: Rata-rata | L5: Kategori | M5: Saran Perbaikan
- A6: 0 | B6: (contoh) Pelatihan ANK | C6: 2027-03-10 | D6: Peserta | E6: 4 | F6: 3 | G6: 3 | H6: 4 | I6: 3 | J6: 3 | K6: =IF(E6="","",AVERAGE(E6:J6)) | L6: =IF(K6="","",IF(K6>=3,"Baik","Perlu perbaikan")) | M6: Tambah praktik
- A7: 1
- A8: 2
- A9: 3
- A10: 4
- A11: 5
- A12: 6
- A13: 7
- A14: 8
- A15: 9
- A16: 10
- A17: 11
- A18: 12
- A19: 13
- A20: 14
- A21: 15
- A22: 16
- A23: 17
- A24: 18
- A25: 19
- A26: 20
- A27: 21
- A28: 22
- A29: 23
- A30: 24
- A31: 25
- A32: 26
- A33: 27
- A34: 28
- A35: 29
- A36: 30
- A37: 31
- A38: 32
- A39: 33
- A40: 34
- A41: 35
- A42: 36
- A43: 37
- A44: 38
- A45: 39
- A46: 40
- A47: 41
- A48: 42
- A49: 43
- A50: 44
- A51: 45
- A52: 46
- A53: 47
- A54: 48
- A55: 49
- A56: 50
- A57: 51
- A58: 52
- A59: 53
- A60: 54
- A61: 55
- A62: 56
- A63: 57
- A64: 58
- A65: 59
- A66: 60
- A67: 61
- A68: 62
- A69: 63
- A70: 64
- A71: 65
- A72: 66
- A73: 67
- A74: 68
- A75: 69
- A76: 70
- A77: 71
- A78: 72
- A79: 73
- A80: 74
- A81: 75
- A82: 76
- A83: 77
- A84: 78
- A85: 79
- A86: 80
- A87: 81
- A88: 82
- A89: 83
- A90: 84
- A91: 85
- A92: 86
- A93: 87
- A94: 88
- A95: 89
- A96: 90
- A97: 91
- A98: 92
- A99: 93
- A100: 94
- A101: 95
- A102: 96
- A103: 97
- A104: 98
- A105: 99
- A106: 100

Pilihan dropdown (validasi): D7:D106: "Peserta,Penyelenggara,Atasan"; E7:J106: "1,2,3,4"; E7:J106: 1

## Lembar: F9 Pasca-Program  (ukuran terpakai A1:N105)

- A1: FORMULIR 9 – EVALUASI PASCA-PROGRAM (dampak)
- A2: Isi 3–6 bulan setelah program. Pilih model: Kirkpatrick / RoTI / CIPPO.
- A4: No | B4: NIP | C4: Nama | D4: Program | E4: Model Evaluasi | F4: L1 Reaksi (1-4) | G4: L2 Pembelajaran (1-4) | H4: L3 Perilaku (1-4) | I4: L4 Hasil/Dampak (1-4) | J4: Rata-rata | K4: Kategori Dampak | L4: Bukti Perubahan (SKP/kinerja) | M4: Persepsi Atasan | N4: Tindak Lanjut
- A5: 0 | B5: (contoh) | C5: Budi | D5: Pelatihan ANK | E5: Kirkpatrick | F5: 4 | G5: 3 | H5: 3 | I5: 3 | J5: =IF(F5="","",AVERAGE(F5:I5)) | K5: =IF(J5="","",IF(J5>=3.5,"Tinggi",IF(J5>=2.5,"Sedang","Rendah"))) | L5: Dokumen kebutuhan diklat selesai | M5: Meningkat | N5: Replikasi ke OPD lain
- A6: 1
- A7: 2
- A8: 3
- A9: 4
- A10: 5
- A11: 6
- A12: 7
- A13: 8
- A14: 9
- A15: 10
- A16: 11
- A17: 12
- A18: 13
- A19: 14
- A20: 15
- A21: 16
- A22: 17
- A23: 18
- A24: 19
- A25: 20
- A26: 21
- A27: 22
- A28: 23
- A29: 24
- A30: 25
- A31: 26
- A32: 27
- A33: 28
- A34: 29
- A35: 30
- A36: 31
- A37: 32
- A38: 33
- A39: 34
- A40: 35
- A41: 36
- A42: 37
- A43: 38
- A44: 39
- A45: 40
- A46: 41
- A47: 42
- A48: 43
- A49: 44
- A50: 45
- A51: 46
- A52: 47
- A53: 48
- A54: 49
- A55: 50
- A56: 51
- A57: 52
- A58: 53
- A59: 54
- A60: 55
- A61: 56
- A62: 57
- A63: 58
- A64: 59
- A65: 60
- A66: 61
- A67: 62
- A68: 63
- A69: 64
- A70: 65
- A71: 66
- A72: 67
- A73: 68
- A74: 69
- A75: 70
- A76: 71
- A77: 72
- A78: 73
- A79: 74
- A80: 75
- A81: 76
- A82: 77
- A83: 78
- A84: 79
- A85: 80
- A86: 81
- A87: 82
- A88: 83
- A89: 84
- A90: 85
- A91: 86
- A92: 87
- A93: 88
- A94: 89
- A95: 90
- A96: 91
- A97: 92
- A98: 93
- A99: 94
- A100: 95
- A101: 96
- A102: 97
- A103: 98
- A104: 99
- A105: 100

Pilihan dropdown (validasi): E6:E105: "Kirkpatrick,RoTI,CIPPO"; M6:M105: "Meningkat,Tetap,Menurun"; F6:I105: 1

## Lembar: Rekap Evaluasi  (ukuran terpakai A1:B17)

- A1: REKAP EVALUASI (otomatis)
- A4: Indikator | B4: Nilai
- A5: F7 – Jumlah program dievaluasi | B5: =COUNTIF('F7 Kesesuaian Rencana'!O6:O45,"?*")
- A6: F7 – Program Sesuai
- A7: F7 – Program Sebagian
- A8: F7 – Program Tidak sesuai
- A9: F7 – % Program Sesuai
- A10: F7 – Serapan anggaran
- A11: F8 – Jumlah penilaian
- A12: F8 – Rata-rata skor desain
- A13: F8 – Penilaian 'Perlu perbaikan'
- A14: F9 – Jumlah pegawai dievaluasi
- A15: F9 – Rata-rata skor dampak
- A16: F9 – Dampak Tinggi
- A17: F9 – Dampak Rendah

---

# Jadwal Kerja Mundur

Berkas asal: `Jadwal_Kerja_Mundur_HCDP_Dairi.xlsx`


## Lembar: Jadwal Mundur  (ukuran terpakai A1:M30)

- A1: JADWAL KERJA MUNDUR – HCDP Instansi Kabupaten Dairi
- A2: Ubah tanggal target (kuning); semua tanggal dihitung mundur otomatis dalam hari kerja. Durasi & urutan adalah usulan Tim.
- A3: Target SK Penetapan HCDP ditandatangani: | D3: 2027-05-14 | F3: Libur nasional/cuti bersama (isi tanggal di kolom M, M4:M30) | M3: Libur
- A4: Tanggal hari ini: | D4: =TODAY()
- A6: No | B6: Tahapan | C6: PIC | D6: Durasi (hari kerja) | E6: Mulai | F6: Selesai | G6: Status | H6: Keluaran | I6: Catatan
- A7: 1 | B7: Konfirmasi periode RPJMD/HCDP; terbitkan SK struktur ASN Corpu | C7: Ketua Tim, Kabid, Bagian Hukum | D7: 15 | E7: =WORKDAY(F7,-(D7-1),$M$4:$M$30) | F7: =WORKDAY(E8,-1,$M$4:$M$30) | G7: Belum mulai | H7: SK struktur Corpu
- A8: 2 | B8: Surat permintaan data & distribusi instrumen ke OPD | C8: Ketua Tim, Sekda/Kepala BKPSDM | D8: 3 | G8: Belum mulai | H8: Surat terkirim
- A9: 3 | B9: OPD mengisi instrumen data dasar (F1–F2, data pegawai) | C9: OPD | D9: 15 | G9: Belum mulai | H9: Instrumen terisi
- A10: 4 | B10: Verifikasi & rekap data (3.3) | C10: Tim | D10: 8 | G10: Belum mulai | H10: Rekap kompetensi
- A11: 5 | B11: Analisis kesenjangan (3.4) | C11: Tim | D11: 10 | G11: Belum mulai | H11: F3 gabungan
- A12: 6 | B12: Klarifikasi OPD (3.5) | C12: Tim, OPD | D12: 7 | G12: Belum mulai | H12: Berita acara
- A13: 7 | B13: Laporan data dasar ke Dewan Pengarah (3.6) | C13: Ketua Tim, CLO | D13: 5 | G13: Belum mulai | H13: Laporan & keputusan arah
- A14: 8 | B14: Desain pembelajaran & anggaran (F4–F5) | C14: Tim, Kelompok Keahlian | D14: 15 | G14: Belum mulai | H14: Desain & usulan anggaran
- A15: 9 | B15: Forum operasional – verifikasi CLO | C15: CLO, Tim | D15: 3 | G15: Belum mulai | H15: Hasil verifikasi F5
- A16: 10 | B16: Penyusunan dokumen HCDP | C16: Tim | D16: 15 | G16: Belum mulai | H16: Draf HCDP
- A17: 11 | B17: Forum strategis – persetujuan PPK | C17: Bupati/Dewan Pengarah | D17: 3 | G17: Belum mulai | H17: Persetujuan HCDP
- A18: 12 | B18: Proses penetapan SK Bupati (Bagian Hukum, paraf, TTD) | C18: Bagian Hukum, Sekda | D18: 10 | G18: Belum mulai | H18: SK Penetapan HCDP
- B20: Tanggal paling lambat memulai seluruh rangkaian:
- B21: Selisih terhadap hari ini (hari kalender; negatif = sudah terlambat):

Pilihan dropdown (validasi): G7:G18: "Belum mulai,Berjalan,Selesai,Terlambat"