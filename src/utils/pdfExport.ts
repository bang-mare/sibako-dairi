import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type {
  ConfItem,
  F3Row,
  F8Item,
  F9Item,
  ForumItem,
  IdpItem,
  OpdItem,
  PegawaiItem,
  ProgramItem,
  ProfilItem,
} from '../types/simKompetensi.js';
import {
  computeF7,
  computeF8Avg,
  computeF9Avg,
  fmtN,
  fmtPct,
  fmtRp,
  num,
  parseIsoDate,
  progTotalAnggaran,
  progTotalPeserta,
} from './calculations.js';

function addDemoBanner(doc: jsPDF): number {
  doc.setFillColor(254, 226, 226);
  doc.setDrawColor(185, 28, 28);
  doc.rect(14, 12, 182, 9, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(153, 27, 27);
  doc.text('DATA CONTOH (FIKTIF) – BUKAN DOKUMEN RESMI PEMERINTAH KABUPATEN DAIRI', 105, 18, {
    align: 'center',
  });
  doc.setTextColor(15, 23, 42);
  return 27;
}

export function exportPaketForumPdf(forum: ForumItem, isDemo: boolean): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const jenisForum = /Strategis/i.test(forum.jenis || '') ? 'Strategis' : 'Operasional';
  const pimpinanForum =
    jenisForum === 'Strategis'
      ? 'Bupati Dairi selaku Pejabat Pembina Kepegawaian'
      : 'Chief Learning Officer (CLO)';
  const parsedDate = parseIsoDate(forum.tanggal);
  const tanggalTeks = parsedDate
    ? parsedDate.toLocaleDateString('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : '[hari, tanggal]';

  const splitLines = (raw: string | undefined) =>
    String(raw || '')
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

  const agendaLines = splitLines(forum.agenda);
  const undanganLines = splitLines(forum.undangan);
  const hadirLines = splitLines(forum.hadir);
  const keputusanLines = splitLines(forum.keputusan);

  // HALAMAN 1: UNDANGAN (tanpa logo)
  let y = isDemo ? addDemoBanner(doc) : 18;
  doc.setFont('times', 'bold');
  doc.setFontSize(12);
  doc.text('PEMERINTAH KABUPATEN DAIRI', 105, y, { align: 'center' });
  y += 5;
  doc.setFontSize(11);
  doc.text('BADAN KEPEGAWAIAN DAN PENGEMBANGAN SUMBER DAYA MANUSIA', 105, y, { align: 'center' });
  y += 3;
  doc.setLineWidth(0.5);
  doc.line(14, y, 196, y);
  y += 9;

  doc.setFont('times', 'normal');
  doc.setFontSize(11);
  doc.text('Nomor     : [nomor surat]', 14, y);
  y += 5;
  doc.text('Lampiran : –', 14, y);
  y += 5;
  doc.setFont('times', 'bold');
  doc.text(`Hal          : Undangan Forum ${jenisForum} Penyusunan HCDP Kabupaten Dairi`, 14, y);
  y += 10;

  doc.setFont('times', 'normal');
  doc.text('Yth.', 14, y);
  y += 5;
  const penerima = undanganLines.length ? undanganLines : ['[daftar yang diundang]'];
  for (const p of penerima) {
    doc.text(p, 14, y);
    y += 5;
  }
  doc.text('di tempat', 14, y);
  y += 9;

  const pembuka = doc.splitTextToSize(
    `Dalam rangka penyusunan Human Capital Development Plan (HCDP) Instansi Pemerintah Kabupaten Dairi, kami mengundang Bapak/Ibu untuk menghadiri Forum ${jenisForum} yang dipimpin oleh ${pimpinanForum}, pada:`,
    182
  );
  doc.text(pembuka, 14, y);
  y += pembuka.length * 5 + 3;

  autoTable(doc, {
    startY: y,
    theme: 'grid',
    styles: { font: 'times', fontSize: 10.5, cellPadding: 2.5, textColor: [0, 0, 0] },
    columnStyles: { 0: { cellWidth: 38, fontStyle: 'bold' }, 1: { cellWidth: 144 } },
    body: [
      ['Hari, tanggal', tanggalTeks],
      ['Waktu', forum.waktu || '[waktu]'],
      ['Tempat', forum.tempat || '[tempat]'],
      [
        'Agenda',
        agendaLines.length ? agendaLines.map((a, idx) => `${idx + 1}. ${a}`).join('\n') : '[agenda forum]',
      ],
    ],
  });

  const afterUndTable = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;
  const penutup = doc.splitTextToSize(
    'Demikian undangan ini disampaikan. Atas perhatian dan kehadiran Bapak/Ibu, kami ucapkan terima kasih.',
    182
  );
  doc.text(penutup, 14, afterUndTable);

  const sigY = afterUndTable + 18;
  doc.text('Kepala BKPSDM Kabupaten Dairi,', 122, sigY);
  doc.text('[nama dan NIP Kepala BKPSDM]', 122, sigY + 24);

  // HALAMAN 2: DAFTAR HADIR (minimal 15 baris kosong jika daftar hadir kosong)
  doc.addPage();
  y = isDemo ? addDemoBanner(doc) : 18;
  doc.setFont('times', 'bold');
  doc.setFontSize(13);
  doc.text('DAFTAR HADIR', 105, y, { align: 'center' });
  y += 6;
  doc.setFont('times', 'normal');
  doc.setFontSize(11);
  doc.text(`Forum ${jenisForum} Penyusunan HCDP Kabupaten Dairi`, 105, y, { align: 'center' });
  y += 5;
  doc.text(`${tanggalTeks} · ${forum.tempat || '[tempat]'}`, 105, y, { align: 'center' });
  y += 8;

  const hadirRows = (hadirLines.length ? hadirLines : Array(15).fill('')).map((nama, idx) => [
    String(idx + 1),
    nama,
    '',
  ]);

  autoTable(doc, {
    startY: y,
    theme: 'grid',
    styles: { font: 'times', fontSize: 10, cellPadding: 3, minCellHeight: 9, textColor: [0, 0, 0] },
    headStyles: { fillColor: [241, 245, 249], textColor: [0, 0, 0], fontStyle: 'bold' },
    columnStyles: {
      0: { cellWidth: 14, halign: 'center' },
      1: { cellWidth: 118 },
      2: { cellWidth: 50 },
    },
    head: [['No', 'Nama / Jabatan / OPD', 'Tanda Tangan']],
    body: hadirRows,
  });

  // HALAMAN 3: BERITA ACARA
  doc.addPage();
  y = isDemo ? addDemoBanner(doc) : 18;
  doc.setFont('times', 'bold');
  doc.setFontSize(13);
  doc.text('BERITA ACARA', 105, y, { align: 'center' });
  y += 6;
  doc.setFontSize(11);
  doc.text(`Forum ${jenisForum} Penyusunan HCDP Kabupaten Dairi`, 105, y, { align: 'center' });
  y += 5;
  doc.setFont('times', 'normal');
  doc.text('Nomor: [nomor berita acara]', 105, y, { align: 'center' });
  y += 10;

  const pembukaBa = doc.splitTextToSize(
    `Pada ${tanggalTeks}, bertempat di ${forum.tempat || '[tempat]'}, telah dilaksanakan Forum ${jenisForum} Penyusunan HCDP Kabupaten Dairi yang dipimpin oleh ${pimpinanForum} dan dihadiri oleh ${hadirLines.length || '[jumlah]'} peserta sebagaimana daftar hadir terlampir.`,
    182
  );
  doc.text(pembukaBa, 14, y);
  y += pembukaBa.length * 5 + 6;

  doc.setFont('times', 'bold');
  doc.text('A. Agenda Pembahasan', 14, y);
  y += 6;
  doc.setFont('times', 'normal');
  const agList = agendaLines.length ? agendaLines.map((a, i) => `${i + 1}. ${a}`) : ['[agenda forum]'];
  for (const line of agList) {
    const wrapped = doc.splitTextToSize(line, 178);
    doc.text(wrapped, 18, y);
    y += wrapped.length * 5 + 1;
  }

  y += 5;
  doc.setFont('times', 'bold');
  doc.text('B. Keputusan Forum', 14, y);
  y += 6;
  doc.setFont('times', 'normal');
  const kpList = keputusanLines.length
    ? keputusanLines.map((k, i) => `${i + 1}. ${k}`)
    : ['[keputusan forum]'];
  for (const line of kpList) {
    const wrapped = doc.splitTextToSize(line, 178);
    doc.text(wrapped, 18, y);
    y += wrapped.length * 5 + 1;
  }

  y += 7;
  const penutupBa = doc.splitTextToSize(
    'Demikian berita acara ini dibuat dengan sebenarnya untuk dipergunakan sebagai dasar penetapan tahapan penyusunan HCDP Kabupaten Dairi.',
    182
  );
  doc.text(penutupBa, 14, y);

  const sigBaY = y + 18;
  doc.text('Pimpinan Forum,', 24, sigBaY);
  doc.text(pimpinanForum, 24, sigBaY + 5);
  doc.text('[nama pimpinan forum]', 24, sigBaY + 26);

  doc.text('Notulis,', 134, sigBaY);
  doc.text('[nama dan NIP notulis]', 134, sigBaY + 26);

  doc.save(`paket-forum-${jenisForum.toLowerCase()}.pdf`);
}

export function exportRingkasanHcdpPdf(params: {
  opd: OpdItem[];
  pegawai: PegawaiItem[];
  profil: ProfilItem[];
  f3Rows: F3Row[];
  program: ProgramItem[];
  idp: IdpItem[];
  f8: F8Item[];
  f9: F9Item[];
  conf: ConfItem;
  hasDemoData: boolean;
  pegawaiTotal?: number;
  pegawaiPns?: number;
  pegawaiPppk?: number;
  profilTotal?: number;
  idpTotal?: number;
  idpDisetujui?: number;
  idpJpRencana?: number;
  idpJpRealisasi?: number;
}): void {
  const {
    opd,
    pegawai,
    profil,
    f3Rows,
    program,
    idp,
    f8,
    f9,
    conf,
    hasDemoData,
    pegawaiTotal,
    pegawaiPns,
    pegawaiPppk,
    profilTotal,
    idpTotal,
    idpDisetujui,
    idpJpRencana,
    idpJpRealisasi,
  } = params;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  let y = hasDemoData ? addDemoBanner(doc) : 16;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('RINGKASAN HCDP INSTANSI PEMERINTAH KABUPATEN DAIRI', 105, y, { align: 'center' });
  y += 5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(
    `Periode ${conf.tahunAwal}–${conf.tahunAwal + 4} · Dihasilkan oleh SIBAKO Dairi pada ${new Date().toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    })}`,
    105,
    y,
    { align: 'center' }
  );
  y += 9;

  // 1. Data Dasar
  const pnsCount = pegawaiPns ?? pegawai.filter((p) => p.status === 'PNS').length;
  const pppkCount = pegawaiPppk ?? pegawai.filter((p) => p.status === 'PPPK').length;
  const totalPeg = pegawaiTotal ?? pegawai.length;
  const totalProf = profilTotal ?? profil.length;
  const opdLengkap = opd.filter((o) => o.c1 && o.c2 && o.c3 && o.c4).length;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('1. Data Dasar Perangkat Daerah dan ASN', 14, y);
  y += 5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(
    `Jumlah OPD terdaftar: ${opd.length} (${opdLengkap} lengkap). Jumlah ASN terdata: ${fmtN(totalPeg)} pegawai (${fmtN(pnsCount)} PNS, ${fmtN(pppkCount)} PPPK). Jumlah profil kebutuhan kompetensi: ${fmtN(totalProf)} baris.`,
    14,
    y,
    { maxWidth: 182 }
  );
  y += 10;

  // 2. Kebutuhan Kompetensi (F3)
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('2. Analisis Kesenjangan Kompetensi (F3)', 14, y);
  y += 3;

  autoTable(doc, {
    startY: y,
    theme: 'grid',
    styles: { font: 'helvetica', fontSize: 8.5, cellPadding: 2, textColor: [15, 23, 42] },
    headStyles: { fillColor: [30, 58, 138], textColor: [255, 255, 255] },
    head: [['Kebutuhan Kompetensi', 'Jenis', 'OPD', 'Pegawai', 'Skor', 'Saran', 'Prioritas Final']],
    body: f3Rows.length
      ? f3Rows.map((r) => [
          r.kebutuhan,
          r.jenis,
          String(r.jOpd),
          String(r.n),
          r.avg.toFixed(1),
          r.saran,
          r.final || r.saran,
        ])
      : [['Belum ada data kesenjangan', '', '', '', '', '', '']],
  });

  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;

  // 3. Program HCDP Ditetapkan
  const ditetapkan = program.filter((p) => p.statusTetap === 'Ditetapkan');
  const tahunHeads = [0, 1, 2, 3, 4].map((i) => String(conf.tahunAwal + i));
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('3. Program Pembelajaran dan Anggaran (Ditetapkan)', 14, y);
  y += 3;

  autoTable(doc, {
    startY: y,
    theme: 'grid',
    styles: { font: 'helvetica', fontSize: 8.5, cellPadding: 2, textColor: [15, 23, 42] },
    headStyles: { fillColor: [30, 58, 138], textColor: [255, 255, 255] },
    head: [['Program', 'Level', 'Metode', ...tahunHeads, 'Total Anggaran']],
    body: ditetapkan.length
      ? ditetapkan.map((p) => [
          p.kebutuhan,
          p.level,
          p.metode,
          String(num(p.p1)),
          String(num(p.p2)),
          String(num(p.p3)),
          String(num(p.p4)),
          String(num(p.p5)),
          fmtRp(progTotalAnggaran(p)),
        ])
      : [['Belum ada program ditetapkan', '', '', '', '', '', '', '', '']],
  });

  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 6;
  const totalPeserta = ditetapkan.reduce((a, p) => a + progTotalPeserta(p), 0);
  const totalAnggaran = ditetapkan.reduce((a, p) => a + progTotalAnggaran(p), 0);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text(`Total Program Ditetapkan: ${fmtN(totalPeserta)} peserta · ${fmtRp(totalAnggaran)}`, 14, y);
  y += 8;

  // 4. Ringkasan IDP
  const idpOk = idp.filter((i) => i.keputusan === 'Disetujui');
  const idpOkCount = idpDisetujui ?? idpOk.length;
  const idpAllCount = idpTotal ?? idp.length;
  const jpRencana = idpJpRencana ?? idpOk.reduce((a, i) => a + num(i.jp), 0);
  const jpReal = idpJpRealisasi ?? idpOk.reduce((a, i) => a + num(i.realJp), 0);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('4. Ringkasan Individual Development Plan (IDP)', 14, y);
  y += 5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(
    `Rencana IDP disetujui: ${fmtN(idpOkCount)} dari ${fmtN(idpAllCount)} rencana. Realisasi JP: ${fmtN(jpReal)} dari ${fmtN(jpRencana)} JP (${fmtPct(jpReal, jpRencana)}).`,
    14,
    y
  );
  y += 8;

  // 5. Ringkasan Evaluasi
  const f7Res = program.map((p) => computeF7(p, conf)).filter((x): x is NonNullable<typeof x> => x !== null);
  const f7Sesuai = f7Res.filter((r) => r.status === 'Sesuai').length;
  const f7Sebagian = f7Res.filter((r) => r.status === 'Sebagian').length;
  const f7Tidak = f7Res.filter((r) => r.status === 'Tidak sesuai').length;
  const f8Scores = f8.map(computeF8Avg).filter((v) => v > 0);
  const f9Scores = f9.map(computeF9Avg).filter((v) => v > 0);
  const avg = (arr: number[]) => (arr.length ? (arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(2) : '–');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('5. Ringkasan Evaluasi (F7, F8, F9)', 14, y);
  y += 5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(
    `Evaluasi F7: ${f7Sesuai} Sesuai, ${f7Sebagian} Sebagian, ${f7Tidak} Tidak sesuai (dari ${f7Res.length} program dinilai). Rata-rata desain F8: ${avg(f8Scores)} (${f8.length} penilaian). Rata-rata dampak F9: ${avg(f9Scores)} (${f9.length} evaluasi).`,
    14,
    y,
    { maxWidth: 182 }
  );
  y += 10;

  doc.setFont('helvetica', 'italic');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text(
    'Catatan: Skala penilaian, ambang kategori, aturan saran prioritas, dan ambang status F7 adalah parameter internal usulan Tim BKPSDM Kabupaten Dairi (bukan ketentuan baku LAN) dan dapat disesuaikan oleh Admin pada menu Pengaturan.',
    14,
    y,
    { maxWidth: 182 }
  );

  doc.save('ringkasan-hcdp-dairi.pdf');
}
