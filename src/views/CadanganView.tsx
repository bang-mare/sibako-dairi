import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Download, FileJson, FileSpreadsheet, RotateCcw, Upload } from 'lucide-react';
import {
  CardPanel,
  ConfirmModal,
  EmptyState,
  NoticeBox,
  PageHeader,
  StatusTag,
  TableScroll,
  btnPrimary,
  btnSecondary,
} from '../components/Ui.js';
import { dataProvider } from '../services/dataProvider.js';
import type { BackupHistoryItem } from '../types/simKompetensi.js';
import { formatTanggalId } from '../utils/calculations.js';
import {
  BACKUP_COLLECTION_LABELS,
  exportFullBackupXlsx,
  parseBackupImportFile,
  triggerBlobDownload,
} from '../utils/excelImportExport.js';

export function CadanganView({
  onRefreshData,
  onNotify,
}: {
  onRefreshData: () => Promise<void>;
  onNotify: (msg: string) => void;
}) {
  const [history, setHistory] = useState<BackupHistoryItem[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [busyExport, setBusyExport] = useState<'xlsx' | 'json' | null>(null);
  const [busyRestore, setBusyRestore] = useState(false);
  const [confirmRestoreOpen, setConfirmRestoreOpen] = useState(false);

  const fileRef = useRef<HTMLInputElement>(null);
  const [restorePreview, setRestorePreview] = useState<{
    fileName: string;
    collections: Record<string, unknown[]>;
    counts: Record<string, number>;
    totalRows: number;
  } | null>(null);

  const loadHistory = useCallback(async () => {
    setLoadingHistory(true);
    try {
      const res = await dataProvider.listBackups();
      setHistory(res.history || []);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal memuat riwayat cadangan.');
    } finally {
      setLoadingHistory(false);
    }
  }, [onNotify]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const latestExport = useMemo(
    () => history.find((h) => h.format === 'json' || h.format === 'xlsx') || null,
    [history]
  );

  const backupAgeDays = useMemo(() => {
    if (!latestExport?.createdAt) return null;
    const ms = Date.now() - new Date(latestExport.createdAt).getTime();
    if (!Number.isFinite(ms)) return null;
    return Math.max(0, Math.floor(ms / (24 * 60 * 60 * 1000)));
  }, [latestExport]);

  const needsBackupWarning = backupAgeDays === null || backupAgeDays > 7;

  const handleExport = async (format: 'xlsx' | 'json') => {
    const today = new Date().toISOString().slice(0, 10);
    const fileName = `sibako-dairi-backup-${today}.${format}`;
    setBusyExport(format);
    try {
      const res = await dataProvider.exportBackup(format, fileName);
      if (format === 'xlsx') {
        exportFullBackupXlsx(res.collections, fileName);
      } else {
        const jsonText = JSON.stringify(
          { meta: res.meta, collections: res.collections },
          null,
          2
        );
        triggerBlobDownload(fileName, new Blob([jsonText], { type: 'application/json;charset=utf-8' }));
      }
      setHistory((prev) => [res.historyEntry, ...prev]);
      onNotify(`Cadangan lengkap (${format.toUpperCase()}) berhasil diunduh.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal membuat cadangan data.');
    } finally {
      setBusyExport(null);
    }
  };

  const handlePickRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const parsed = await parseBackupImportFile(file);
      setRestorePreview({
        fileName: file.name,
        collections: parsed.collections,
        counts: parsed.counts,
        totalRows: parsed.totalRows,
      });
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal membaca berkas cadangan.');
    }
  };

  const handleConfirmRestore = async () => {
    if (!restorePreview) return;
    setBusyRestore(true);
    try {
      const res = await dataProvider.restoreBackup(
        { collections: restorePreview.collections },
        restorePreview.fileName
      );
      setRestorePreview(null);
      setConfirmRestoreOpen(false);
      setHistory((prev) => [res.historyEntry, ...prev]);
      await onRefreshData();
      onNotify(`Pemulihan selesai (${res.totalRows} baris data operasional dipulihkan).`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal memulihkan cadangan data.');
    } finally {
      setBusyRestore(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Cadangan & Pemulihan Data"
        subtitle="Ekspor lengkap seluruh data operasional SIBAKO (.xlsx / .json) dan pemulihan aman tanpa menimpa akun pengguna"
      />

      {needsBackupWarning ? (
        <NoticeBox tone="bad">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-5 h-5 text-rose-700 shrink-0 mt-0.5" />
            <div>
              <strong>Peringatan Cadangan Data:</strong>{' '}
              {latestExport
                ? `Cadangan terakhir dibuat ${backupAgeDays} hari yang lalu (${formatTanggalId(new Date(latestExport.createdAt))}). Disarankan mengunduh cadangan berkala minimal setiap 7 hari.`
                : 'Belum ada riwayat pengunduhan cadangan data. Segera unduh cadangan lengkap untuk mengantisipasi gangguan sistem.'}
            </div>
          </div>
        </NoticeBox>
      ) : (
        <NoticeBox tone="ok">
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
            <div>
              <strong>Cadangan Data Terjaga:</strong> Cadangan terakhir diunduh pada{' '}
              <strong>{formatTanggalId(new Date(latestExport!.createdAt))}</strong> ({backupAgeDays === 0 ? 'hari ini' : `${backupAgeDays} hari lalu`}) oleh {latestExport!.actorName}.
            </div>
          </div>
        </NoticeBox>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
        <CardPanel title="Unduh Cadangan Lengkap">
          <p className="text-sm text-slate-600 leading-relaxed mb-4">
            Menyertakan 14 koleksi data operasional (OPD, Pegawai, Profil Kesenjangan, Prioritas Kebutuhan, Program HCDP, IDP, Evaluasi F8/F9, Tim, Jadwal, Forum, Dokumen/SK, Klarifikasi, dan Metadata Lampiran). Kredensial akun dan pengaturan sistem tidak diekspor demi keamanan.
          </p>
          <div className="flex flex-col sm:flex-row sm:flex-wrap gap-2.5">
            <button
              type="button"
              disabled={busyExport !== null}
              onClick={() => handleExport('xlsx')}
              className={`${btnPrimary} w-full sm:w-auto`}
            >
              <FileSpreadsheet className="w-4 h-4" />
              {busyExport === 'xlsx' ? 'Menyiapkan Excel...' : 'Unduh Cadangan Excel (.xlsx)'}
            </button>
            <button
              type="button"
              disabled={busyExport !== null}
              onClick={() => handleExport('json')}
              className={`${btnSecondary} w-full sm:w-auto`}
            >
              <FileJson className="w-4 h-4" />
              {busyExport === 'json' ? 'Menyiapkan JSON...' : 'Unduh Cadangan JSON (.json)'}
            </button>
          </div>
        </CardPanel>

        <CardPanel title="Pulihkan Data dari Berkas Cadangan">
          <p className="text-sm text-slate-600 leading-relaxed mb-4">
            Pilih berkas cadangan <span className="font-mono text-xs">.json</span> atau <span className="font-mono text-xs">.xlsx</span> hasil ekspor SIBAKO. Akun pengguna, kata sandi, pengaturan sistem, jejak audit, dan riwayat cadangan tetap dipertahankan.
          </p>
          <input
            ref={fileRef}
            type="file"
            accept=".json,.xlsx"
            className="hidden"
            onChange={handlePickRestoreFile}
          />
          <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2.5">
            <button
              type="button"
              disabled={busyRestore}
              onClick={() => fileRef.current?.click()}
              className={`${btnSecondary} w-full sm:w-auto`}
            >
              <Upload className="w-4 h-4" />
              Pilih Berkas Cadangan (.json / .xlsx)
            </button>
            {restorePreview && (
              <button
                type="button"
                onClick={() => setRestorePreview(null)}
                className="text-xs font-semibold text-slate-600 hover:text-slate-900 px-3 py-2 min-h-[40px]"
              >
                Batalkan Pilihan
              </button>
            )}
          </div>
        </CardPanel>
      </div>

      {restorePreview && (
        <CardPanel
          title={`Pratinjau Pemulihan: ${restorePreview.fileName} (${restorePreview.totalRows} total baris)`}
          actions={
            <button
              type="button"
              disabled={busyRestore}
              onClick={() => setConfirmRestoreOpen(true)}
              className={btnPrimary}
            >
              <RotateCcw className="w-4 h-4" />
              Pulihkan Data Sekarang
            </button>
          }
        >
          <NoticeBox tone="warn">
            Periksa jumlah baris tiap tabel di bawah sebelum melanjutkan. Pemulihan akan menggantikan seluruh data operasional saat ini dengan isi berkas cadangan.
          </NoticeBox>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 text-xs">
            {BACKUP_COLLECTION_LABELS.map(({ key, label }) => (
              <div key={key} className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
                <div className="text-slate-500 font-medium truncate">{label}</div>
                <div className="text-base font-bold text-slate-900 tabular-nums mt-0.5">
                  {restorePreview.counts[key] ?? 0} baris
                </div>
              </div>
            ))}
          </div>
        </CardPanel>
      )}

      <CardPanel
        title="Riwayat Ekspor & Pemulihan Cadangan"
        actions={
          <button type="button" onClick={loadHistory} disabled={loadingHistory} className={btnSecondary}>
            <Download className="w-4 h-4" />
            Muat Ulang Riwayat
          </button>
        }
      >
        {loadingHistory ? (
          <p className="text-sm text-slate-500 py-6 text-center">Memuat riwayat cadangan...</p>
        ) : history.length > 0 ? (
          <>
            <div className="md:hidden divide-y divide-slate-200 -mx-4">
              {history.map((h) => (
                <div key={h.id} className="px-4 py-3.5 space-y-1.5 tabular-nums">
                  <div className="flex items-center justify-between gap-2">
                    <StatusTag
                      label={
                        h.format === 'restore'
                          ? 'Pemulihan'
                          : h.format === 'xlsx'
                          ? 'Excel (.xlsx)'
                          : 'JSON (.json)'
                      }
                      tone={h.format === 'restore' ? 'warn' : 'ok'}
                    />
                    <span className="text-xs font-semibold text-slate-800">{h.totalRows} baris</span>
                  </div>
                  <div className="font-mono text-xs text-slate-900 break-all">{h.fileName}</div>
                  <div className="text-xs text-slate-500">
                    {new Date(h.createdAt).toLocaleString('id-ID')} · {h.actorName}
                  </div>
                  {h.notes && <div className="text-xs text-slate-600">{h.notes}</div>}
                </div>
              ))}
            </div>
            <div className="hidden md:block">
              <TableScroll>
                <table className="w-full min-w-[680px] text-sm text-left tabular-nums">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                      <th className="py-2.5 px-3">Waktu</th>
                      <th className="py-2.5 px-3">Jenis</th>
                      <th className="py-2.5 px-3">Nama Berkas</th>
                      <th className="py-2.5 px-3 text-right">Jumlah Baris</th>
                      <th className="py-2.5 px-3">Pelaksana</th>
                      <th className="py-2.5 px-3">Keterangan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {history.map((h) => (
                      <tr key={h.id} className="hover:bg-slate-50">
                        <td className="py-2.5 px-3 text-xs text-slate-700 whitespace-nowrap">
                          {new Date(h.createdAt).toLocaleString('id-ID')}
                        </td>
                        <td className="py-2.5 px-3">
                          <StatusTag
                            label={
                              h.format === 'restore'
                                ? 'Pemulihan'
                                : h.format === 'xlsx'
                                ? 'Excel (.xlsx)'
                                : 'JSON (.json)'
                            }
                            tone={h.format === 'restore' ? 'warn' : 'ok'}
                          />
                        </td>
                        <td className="py-2.5 px-3 font-mono text-xs text-slate-800">{h.fileName}</td>
                        <td className="py-2.5 px-3 text-right font-semibold">{h.totalRows}</td>
                        <td className="py-2.5 px-3 text-slate-700">{h.actorName}</td>
                        <td className="py-2.5 px-3 text-xs text-slate-600">{h.notes}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </TableScroll>
            </div>
          </>
        ) : (
          <EmptyState title="Belum ada riwayat pencadangan atau pemulihan data" />
        )}
      </CardPanel>

      <ConfirmModal
        open={confirmRestoreOpen}
        title="Konfirmasi Pemulihan Data Cadangan"
        message={`Anda akan mengganti seluruh data operasional saat ini dengan ${restorePreview?.totalRows ?? 0} baris dari "${restorePreview?.fileName || ''}". Akun pengguna, pengaturan sistem, dan jejak audit tetap dipertahankan. Pastikan Anda sudah mengunduh cadangan terbaru sebelum melanjutkan.`}
        confirmLabel="Ya, pulihkan data"
        busy={busyRestore}
        onCancel={() => setConfirmRestoreOpen(false)}
        onConfirm={handleConfirmRestore}
      />
    </div>
  );
}
