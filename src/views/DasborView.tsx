import React, { useState } from 'react';
import {
  CardPanel,
  ConfirmModal,
  EmptyState,
  HorizontalBars,
  KpiCard,
  NoticeBox,
  PageHeader,
  StatusTag,
  TableScroll,
  btnAltSm,
  btnDangerSm,
} from '../components/Ui.js';
import type {
  AppNotification,
  NavViewId,
  ScopedDataset,
} from '../types/simKompetensi.js';
import { fmtN, fmtPct, fmtRp, jpKurangPegawai, mergeConf, num } from '../utils/calculations.js';

export function DasborView({
  data,
  notifications,
  onNavigate,
  onClearDemo,
}: {
  data: ScopedDataset;
  notifications: AppNotification[];
  onNavigate: (view: NavViewId) => void;
  onClearDemo: () => Promise<void>;
}) {
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [clearing, setClearing] = useState(false);

  const role = data.me.role;
  const conf = mergeConf(data.conf[0]);
  const agg = data.aggregate;

  const handleConfirmClear = async () => {
    setClearing(true);
    try {
      await onClearDemo();
      setConfirmClearOpen(false);
    } finally {
      setClearing(false);
    }
  };

  if (role === 'belum') {
    return (
      <div>
        <PageHeader title="Dasbor" subtitle="Ringkasan progres penyusunan HCDP & IDP Kabupaten Dairi" />
        <NoticeBox tone="warn">
          Akun Anda belum diberi peran. Minta <strong>Admin BKPSDM</strong> menetapkan peran Anda (Admin OPD, Pegawai ASN, atau Pimpinan) melalui menu Pengguna. Sementara ini Anda hanya dapat melihat angka ringkasan agregat.
        </NoticeBox>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 mb-5">
          <KpiCard label="OPD dengan data lengkap" value={`${agg.opdLengkap}/${agg.opdTotal}`} hint={`${fmtPct(agg.opdLengkap, agg.opdTotal)} dari OPD terdaftar`} />
          <KpiCard label="Pegawai terdata" value={fmtN(agg.pegawaiTotal)} hint={`${agg.pegawaiPns} PNS · ${agg.pegawaiPppk} PPPK`} />
          <KpiCard label="Program ditetapkan" value={agg.programDitetapkan} hint={`${fmtN(agg.totalPesertaDitetapkan)} peserta · ${fmtRp(agg.totalAnggaranDitetapkan)}`} />
          <KpiCard label="Realisasi JP IDP" value={fmtPct(agg.idpJpRealisasi, agg.idpJpRencana)} hint={`${fmtN(agg.idpJpRealisasi)} dari ${fmtN(agg.idpJpRencana)} JP disetujui`} />
        </div>
      </div>
    );
  }

  if (role === 'asn') {
    const myPegawai = data.pegawai[0];
    const myIdps = data.idp;
    const myApproved = myIdps.filter((i) => i.keputusan === 'Disetujui');
    const myJpPlan = myApproved.reduce((a, i) => a + num(i.jp), 0);
    const myJpReal = myApproved.reduce((a, i) => a + num(i.realJp), 0);
    const kurangJp = myPegawai ? jpKurangPegawai(myPegawai, conf) : null;

    return (
      <div>
        <PageHeader
          title="Dasbor Pegawai ASN"
          subtitle="Ringkasan pemenuhan JP pribadi dan capaian agregat instansi"
        />

        {!data.me.nip && (
          <NoticeBox tone="warn">
            NIP pada akun Anda belum dikaitkan. Hubungi Admin BKPSDM agar dapat menyusun dan memantau rencana IDP pribadi.
          </NoticeBox>
        )}

        {notifications.map((n) => (
          <NoticeBox
            key={n.id}
            tone={n.level}
            action={
              <button
                type="button"
                onClick={() => onNavigate(n.targetView)}
                className={btnAltSm}
              >
                Lihat detail
              </button>
            }
          >
            <strong>{n.title}:</strong> {n.detail}
          </NoticeBox>
        ))}

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 mb-5">
          <KpiCard
            label="JP Tahun Ini (Saya)"
            value={myPegawai ? fmtN(num(myPegawai.jpLalu)) : '–'}
            hint={
              myPegawai
                ? `${myPegawai.status} · ${
                    kurangJp !== null ? `Kurang ${fmtN(kurangJp)} JP dari target` : 'Batas PPPK mengikuti pengaturan'
                  }`
                : 'Data kepegawaian belum dikaitkan'
            }
          />
          <KpiCard
            label="Rencana IDP Saya"
            value={`${myApproved.length}/${myIdps.length}`}
            hint="Rencana berstatus Disetujui"
          />
          <KpiCard
            label="Realisasi JP IDP Saya"
            value={fmtPct(myJpReal, myJpPlan)}
            hint={`${fmtN(myJpReal)} dari ${fmtN(myJpPlan)} JP disetujui`}
          />
          <KpiCard
            label="Tahapan Terlambat (Instansi)"
            value={agg.tahapanTerlambat}
            hint={`dari ${agg.tahapanTotal} tahapan jadwal mundur`}
            tone={agg.tahapanTerlambat > 0 ? 'bad' : 'ok'}
          />
        </div>

        <CardPanel title="Ringkasan Agregat Instansi Kabupaten Dairi">
          <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 -mx-4 sm:-mx-5 px-4 sm:px-0">
            <div className="py-3 sm:py-1 sm:px-5">
              <div className="text-xs text-slate-500 font-semibold">Kelengkapan OPD</div>
              <div className="text-lg font-bold text-slate-900 mt-0.5 tabular-nums">
                {agg.opdLengkap}/{agg.opdTotal} OPD ({fmtPct(agg.opdLengkap, agg.opdTotal)})
              </div>
            </div>
            <div className="py-3 sm:py-1 sm:px-5">
              <div className="text-xs text-slate-500 font-semibold">Program HCDP Ditetapkan</div>
              <div className="text-lg font-bold text-slate-900 mt-0.5 tabular-nums">
                {agg.programDitetapkan} program ({fmtN(agg.totalPesertaDitetapkan)} peserta)
              </div>
            </div>
            <div className="py-3 sm:py-1 sm:px-5">
              <div className="text-xs text-slate-500 font-semibold">Realisasi IDP Instansi</div>
              <div className="text-lg font-bold text-slate-900 mt-0.5 tabular-nums">
                {fmtPct(agg.idpJpRealisasi, agg.idpJpRencana)} ({fmtN(agg.idpJpRealisasi)}/{fmtN(agg.idpJpRencana)} JP)
              </div>
            </div>
          </div>
          <p className="text-xs text-slate-500 mt-4 pt-3 border-t border-slate-100 leading-relaxed">
            Catatan privasi: Sesuai matriks hak akses, akun Pegawai ASN hanya menampilkan angka agregat instansi dan data IDP milik sendiri.
          </p>
        </CardPanel>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="Dasbor"
        subtitle={`Ringkasan HCDP Instansi ${conf.tahunAwal}–${conf.tahunAwal + 4} · Kabupaten Dairi`}
      />

      {agg.hasDemoData && (
        <NoticeBox
          tone="warn"
          action={
            role === 'admin' ? (
              <button
                type="button"
                onClick={() => setConfirmClearOpen(true)}
                className={btnDangerSm}
              >
                Hapus semua data contoh
              </button>
            ) : undefined
          }
        >
          Basis data saat ini memuat <strong>data contoh (fiktif)</strong> untuk simulasi. Hapus data contoh sebelum memasukkan data resmi Kabupaten Dairi.
        </NoticeBox>
      )}

      {notifications.map((n) => (
        <NoticeBox
          key={n.id}
          tone={n.level}
          action={
            <button
              type="button"
              onClick={() => onNavigate(n.targetView)}
              className={btnAltSm}
            >
              Buka modul
            </button>
          }
        >
          <strong>{n.title}:</strong> {n.detail}
        </NoticeBox>
      ))}

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 mb-4">
        <KpiCard
          label="OPD dengan data lengkap"
          value={`${agg.opdLengkap}/${agg.opdTotal}`}
          hint={`${fmtPct(agg.opdLengkap, agg.opdTotal)} dari OPD terdaftar`}
        />
        <KpiCard
          label="Pegawai terdata"
          value={fmtN(agg.pegawaiTotal)}
          hint={`${agg.pegawaiPns} PNS · ${agg.pegawaiPppk} PPPK`}
        />
        <KpiCard
          label="Kebutuhan prioritas tinggi"
          value={agg.kebutuhanTinggi}
          hint={`dari ${agg.kebutuhanTotal} kebutuhan kompetensi`}
        />
        <KpiCard
          label="Program ditetapkan"
          value={agg.programDitetapkan}
          hint={`${fmtN(agg.totalPesertaDitetapkan)} peserta · ${fmtRp(agg.totalAnggaranDitetapkan)}`}
        />
        <KpiCard
          label="Realisasi JP IDP"
          value={fmtPct(agg.idpJpRealisasi, agg.idpJpRencana)}
          hint={`${fmtN(agg.idpJpRealisasi)} dari ${fmtN(agg.idpJpRencana)} JP disetujui`}
        />
        <KpiCard
          label="Tahapan terlambat"
          value={agg.tahapanTerlambat}
          hint={`dari ${agg.tahapanTotal} tahapan jadwal mundur`}
          tone={agg.tahapanTerlambat > 0 ? 'bad' : 'ok'}
        />
        <KpiCard
          label="Evaluasi (F7 · F8 · F9)"
          value={agg.f7Total ? fmtPct(agg.f7Sesuai, agg.f7Total) : '–'}
          hint={`program sesuai F7 · F8 ${agg.f8Rata !== null ? agg.f8Rata.toFixed(2) : '–'} · F9 ${agg.f9Rata !== null ? agg.f9Rata.toFixed(2) : '–'}`}
        />
        <KpiCard
          label="Klarifikasi terbuka (3.5)"
          value={agg.klarifikasiTerbuka}
          hint="catatan klarifikasi belum Selesai"
          tone={agg.klarifikasiTerbuka > 0 ? 'warn' : 'ok'}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <CardPanel title="Rata-rata skor kesenjangan per jenis">
          {agg.jenisGapAvg.some((g) => g.avg > 0) ? (
            <HorizontalBars
              items={agg.jenisGapAvg.map((g) => ({ label: g.jenis, value: g.avg }))}
              formatValue={(v) => (v > 0 ? v.toFixed(1) : '–')}
            />
          ) : (
            <EmptyState title="Belum ada data kesenjangan" />
          )}
        </CardPanel>

        <CardPanel title="Anggaran program ditetapkan per tahun">
          {agg.programDitetapkan > 0 ? (
            <HorizontalBars
              items={agg.anggaranPerTahun.map((a) => ({ label: String(a.tahun), value: a.anggaran }))}
              formatValue={(v) => fmtRp(v)}
            />
          ) : (
            <EmptyState title="Belum ada program yang ditetapkan" />
          )}
        </CardPanel>
      </div>

      <CardPanel title="Kebutuhan kompetensi teratas (F3)">
        {agg.topKebutuhan.length > 0 ? (
          <>
            <div className="md:hidden divide-y divide-slate-200 -mx-4">
              {agg.topKebutuhan.map((row) => (
                <div key={row.kebutuhan} className="px-4 py-3.5 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="font-semibold text-sm text-slate-900 leading-snug">{row.kebutuhan}</div>
                    <StatusTag label={row.final || row.saran} />
                  </div>
                  <div className="text-xs text-slate-600 flex flex-wrap items-center gap-x-2 gap-y-1 tabular-nums">
                    <span>{row.jenis}</span>
                    <span>·</span>
                    <span>{row.jOpd} OPD</span>
                    <span>·</span>
                    <span>{row.n} pegawai</span>
                    <span>·</span>
                    <span className="font-semibold text-slate-900">Skor {row.avg.toFixed(1)}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span>Saran: <strong className="text-slate-800">{row.saran}</strong></span>
                    {row.final && <span>· Final: <strong className="text-slate-800">{row.final}</strong></span>}
                  </div>
                </div>
              ))}
            </div>

            <div className="hidden md:block">
              <TableScroll>
                <table className="w-full min-w-[640px] text-sm text-left tabular-nums">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                      <th className="py-2.5 px-3">Kebutuhan</th>
                      <th className="py-2.5 px-3">Jenis</th>
                      <th className="py-2.5 px-3 text-right">OPD Pengusul</th>
                      <th className="py-2.5 px-3 text-right">Pegawai</th>
                      <th className="py-2.5 px-3 text-right">Skor</th>
                      <th className="py-2.5 px-3">Saran Prioritas</th>
                      <th className="py-2.5 px-3">Prioritas Final</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {agg.topKebutuhan.map((row) => (
                      <tr key={row.kebutuhan} className="hover:bg-slate-50">
                        <td className="py-2.5 px-3 font-medium text-slate-900">{row.kebutuhan}</td>
                        <td className="py-2.5 px-3 text-slate-600">{row.jenis}</td>
                        <td className="py-2.5 px-3 text-right">{row.jOpd}</td>
                        <td className="py-2.5 px-3 text-right">{row.n}</td>
                        <td className="py-2.5 px-3 text-right font-semibold">{row.avg.toFixed(1)}</td>
                        <td className="py-2.5 px-3">
                          <StatusTag label={row.saran} />
                        </td>
                        <td className="py-2.5 px-3">
                          {row.final ? <StatusTag label={row.final} /> : <span className="text-slate-400">–</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </TableScroll>
            </div>
          </>
        ) : (
          <EmptyState title="Belum ada data kesenjangan" />
        )}
      </CardPanel>

      <ConfirmModal
        open={confirmClearOpen}
        title="Hapus Semua Data Contoh?"
        message="Seluruh baris data fiktif (berlabel demo) di OPD, Pegawai, Profil, Program, IDP, Evaluasi, Forum, Dokumen, Jadwal, dan Tim akan dihapus permanen. Akun pengguna dan pengaturan tetap disimpan."
        confirmLabel="Ya, hapus semua data contoh"
        busy={clearing}
        onCancel={() => setConfirmClearOpen(false)}
        onConfirm={handleConfirmClear}
      />
    </div>
  );
}
