import React from 'react';
import { BookOpen, CheckCircle2, Scale, Users } from 'lucide-react';
import { CardPanel, PageHeader, StatusTag } from '../components/Ui.js';
import type { UserRole } from '../types/simKompetensi.js';
import { DASAR_HUKUM_LIST, ROLE_LABELS } from '../utils/calculations.js';

const ROLE_GUIDES: Array<{
  role: UserRole;
  title: string;
  tugas: string[];
}> = [
  {
    role: 'admin',
    title: 'Admin BKPSDM (Sekretariat Tim)',
    tugas: [
      'Mengatur tahun RPJMD/HCDP, jadwal kerja mundur, susunan Tim, dan parameter aturan hitung.',
      'Mengelola daftar OPD, impor data ASN massal, membuat akun pengguna, serta memantau cadangan data.',
      'Menyusun prioritas kebutuhan (F3), desain Program HCDP 5 tahun, Forum & Pelacak SK, serta Evaluasi F7–F9.',
    ],
  },
  {
    role: 'opd',
    title: 'Admin OPD (Pengelola Kepegawaian OPD)',
    tugas: [
      'Melengkapi daftar pegawai ASN (PNS & PPPK) pada unit OPD masing-masing.',
      'Mengisi dan memperbarui profil kesenjangan kompetensi serta capaian JP pegawai OPD.',
      'Menindaklanjuti log klarifikasi OPD (tahap 3.5) dan memantau usulan IDP pegawai di OPD sendiri.',
    ],
  },
  {
    role: 'asn',
    title: 'Pegawai ASN (PNS & PPPK)',
    tugas: [
      'Menyusun rencana pengembangan kompetensi individu (IDP) sesuai kesenjangan dan target SKP.',
      'Melaporkan realisasi jam pelajaran (JP) serta mengunggah sertifikat atau tautan bukti dukung.',
      'Memantau status verifikasi IDP oleh atasan/OPD/BKPSDM.',
    ],
  },
  {
    role: 'pimpinan',
    title: 'Pimpinan / CLO (Dewan Pengarah)',
    tugas: [
      'Memantau ringkasan eksekutif kesenjangan kompetensi, proyeksi anggaran 5 tahun, dan evaluasi dampak.',
      'Menetapkan prioritas final kebutuhan kompetensi kabupaten (F3).',
      'Memberikan persetujuan verifikasi CLO (Forum Operasional) dan penetapan Program HCDP (Forum Strategis).',
    ],
  },
];

const SEVEN_STEPS: Array<{ step: string; title: string; desc: string }> = [
  {
    step: '1–2',
    title: 'Persiapan, Dasar Hukum & Jadwal Kerja',
    desc: 'Konfirmasi periode HCDP, pembentukan Tim Kerja, penerbitan SK Struktur ASN Corpu, dan penyusunan jadwal kerja mundur.',
  },
  {
    step: '3',
    title: 'Inventarisasi Data OPD, Pegawai & Analisis Kesenjangan (F1–F3)',
    desc: 'Pengisian data pegawai PNS/PPPK, pemetaan kesenjangan kompetensi & kinerja, perhitungan prioritas kabupaten, dan klarifikasi OPD.',
  },
  {
    step: '4',
    title: 'Desain Program Pembelajaran & Anggaran 5 Tahun (F4–F5)',
    desc: 'Penyusunan program pembelajaran 10:20:70 (formal, sosial, pengalaman), target peserta P1–P5, dan estimasi kebutuhan biaya.',
  },
  {
    step: '5',
    title: 'Forum Pengambilan Keputusan & Pelacak Dokumen/SK',
    desc: 'Pelaksanaan Forum Operasional (CLO) dan Forum Strategis (PPK/Bupati) serta pemantauan terbitnya SK Struktur ASN Corpu hingga SK Penetapan HCDP.',
  },
  {
    step: '6',
    title: 'Penyusunan & Realisasi IDP Pegawai',
    desc: 'Penerjemahan prioritas HCDP ke rencana belajar tahunan individu setiap ASN beserta unggah bukti capaian JP.',
  },
  {
    step: '7',
    title: 'Evaluasi Pelaksanaan, Reaksi & Dampak (F7, F8, F9)',
    desc: 'Pemantauan kesesuaian pelaksanaan program (F7), survei evaluasi penyelenggaraan (F8), dan penilaian dampak kinerja (F9).',
  },
];

export function TentangView({ role }: { role: UserRole }) {
  return (
    <div>
      <PageHeader
        title="Tentang & Panduan SIBAKO Dairi"
        subtitle="Sistem Informasi Pengembangan Kompetensi ASN — Badan Kepegawaian dan Pengembangan Sumber Daya Manusia Kabupaten Dairi"
      />

      <CardPanel title="Ringkasan Aplikasi">
        <div className="flex items-start gap-3 text-sm text-slate-700 leading-relaxed">
          <BookOpen className="w-5 h-5 text-blue-900 shrink-0 mt-0.5" />
          <div className="min-w-0">
            <p>
              <strong>SIBAKO Dairi</strong> (Sistem Informasi Pengembangan Kompetensi) mendukung perencanaan, penetapan, pelaksanaan, dan evaluasi{' '}
              <strong>Human Capital Development Plan (HCDP)</strong> 5 tahunan serta{' '}
              <strong>Individual Development Plan (IDP)</strong> tahunan bagi seluruh ASN Pemerintah Kabupaten Dairi dalam kerangka ASN Corporate University.
            </p>
            <p className="mt-2.5 text-xs text-slate-500">
              Peran akun aktif Anda saat ini: <strong className="text-slate-800">{ROLE_LABELS[role] || role}</strong>.
            </p>
          </div>
        </div>
      </CardPanel>

      <CardPanel title="Panduan Tugas Berdasarkan Peran">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {ROLE_GUIDES.map((g) => {
            const isCurrent = g.role === role;
            return (
              <div
                key={g.role}
                className={`rounded-xl border p-4 ${
                  isCurrent ? 'border-blue-300 bg-blue-50/40' : 'border-slate-200 bg-slate-50/50'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                  <div className="flex items-center gap-2 font-semibold text-sm text-slate-900">
                    <Users className="w-4 h-4 text-blue-900 shrink-0" />
                    <span>{g.title}</span>
                  </div>
                  {isCurrent && <StatusTag label="Peran Anda" tone="info" />}
                </div>
                <ul className="space-y-1.5 text-xs text-slate-700 leading-relaxed">
                  {g.tugas.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </CardPanel>

      <CardPanel title="Alur 7 Tahapan Penyusunan HCDP & IDP">
        <div className="divide-y divide-slate-200 -mx-4 sm:-mx-5">
          {SEVEN_STEPS.map((s) => (
            <div key={s.step} className="flex items-start gap-3 px-4 sm:px-5 py-3">
              <span className="font-mono text-xs font-bold px-2 py-1 rounded bg-blue-900 text-white shrink-0 mt-0.5">
                {s.step}
              </span>
              <div className="min-w-0">
                <div className="text-sm font-semibold text-slate-900">{s.title}</div>
                <div className="text-xs text-slate-600 mt-0.5 leading-relaxed">{s.desc}</div>
              </div>
            </div>
          ))}
        </div>
      </CardPanel>

      <CardPanel title="Dasar Hukum & Acuan Regulasi">
        <ul className="space-y-2.5 text-sm text-slate-700 leading-relaxed">
          {DASAR_HUKUM_LIST.map((item) => (
            <li key={item} className="flex items-start gap-2.5">
              <Scale className="w-4 h-4 text-blue-900 shrink-0 mt-1" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </CardPanel>
    </div>
  );
}
