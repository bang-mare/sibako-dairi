import React, { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import {
  CardPanel,
  EmptyState,
  PageHeader,
  PaginationBar,
  StatusTag,
  TableScroll,
  btnSecondary,
  inputCls,
} from '../components/Ui.js';
import type { ScopedDataset } from '../types/simKompetensi.js';
import { exportCsvFile } from '../utils/excelImportExport.js';

const PAGE_SIZE = 50;

export function AuditView({ data }: { data: ScopedDataset }) {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.auditLogs.filter((l) => {
      if (!q) return true;
      return `${l.actorName} ${l.action} ${l.collection} ${l.summary}`.toLowerCase().includes(q);
    });
  }, [data.auditLogs, search]);

  const safePage = Math.min(page, Math.max(1, Math.ceil(filtered.length / PAGE_SIZE)));
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <div>
      <PageHeader
        title="Jejak Audit Aktivitas"
        subtitle="Catatan siapa mengubah apa dan kapan (khusus Admin BKPSDM)"
        actions={
          <button
            type="button"
            onClick={() =>
              exportCsvFile(
                'jejak-audit.csv',
                ['Waktu', 'Pengguna', 'Peran', 'Aksi', 'Koleksi', 'Target ID', 'Ringkasan'],
                filtered.map((l) => [
                  l.timestamp,
                  l.actorName,
                  l.actorRole,
                  l.action,
                  l.collection,
                  l.targetId,
                  l.summary,
                ])
              )
            }
            className={btnSecondary}
          >
            <Download className="w-4 h-4" />
            Unduh CSV
          </button>
        }
      />

      <CardPanel>
        <div className="mb-4 max-w-md">
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Cari pengguna, koleksi, atau keterangan aktivitas..."
            className={inputCls}
            aria-label="Cari jejak audit"
          />
        </div>

        {paged.length > 0 ? (
          <>
            <div className="md:hidden divide-y divide-slate-200 -mx-4">
              {paged.map((l) => (
                <div key={l.id} className="px-4 py-3.5 space-y-1.5 tabular-nums">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-semibold text-sm text-slate-900">{l.actorName}</div>
                      <div className="text-xs text-slate-500">{l.actorRole}</div>
                    </div>
                    <StatusTag
                      label={l.action}
                      tone={
                        l.action === 'DELETE' || l.action === 'CLEAR_DEMO'
                          ? 'bad'
                          : l.action === 'CREATE' || l.action === 'IMPORT'
                          ? 'ok'
                          : 'info'
                      }
                    />
                  </div>
                  <div className="text-xs font-mono text-slate-500">
                    {new Date(l.timestamp).toLocaleString('id-ID')} · {l.collection}
                  </div>
                  <p className="text-xs text-slate-700 leading-relaxed">{l.summary}</p>
                </div>
              ))}
            </div>
            <div className="hidden md:block">
              <TableScroll>
                <table className="w-full min-w-[680px] text-sm text-left tabular-nums">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                      <th className="py-2.5 px-3">Waktu</th>
                      <th className="py-2.5 px-3">Pengguna & Peran</th>
                      <th className="py-2.5 px-3">Aksi</th>
                      <th className="py-2.5 px-3">Koleksi</th>
                      <th className="py-2.5 px-3">Ringkasan Perubahan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {paged.map((l) => (
                      <tr key={l.id} className="hover:bg-slate-50">
                        <td className="py-2.5 px-3 whitespace-nowrap text-xs font-mono text-slate-600">
                          {new Date(l.timestamp).toLocaleString('id-ID')}
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="font-semibold text-slate-900">{l.actorName}</div>
                          <div className="text-xs text-slate-500">{l.actorRole}</div>
                        </td>
                        <td className="py-2.5 px-3">
                          <StatusTag
                            label={l.action}
                            tone={
                              l.action === 'DELETE' || l.action === 'CLEAR_DEMO'
                                ? 'bad'
                                : l.action === 'CREATE' || l.action === 'IMPORT'
                                ? 'ok'
                                : 'info'
                            }
                          />
                        </td>
                        <td className="py-2.5 px-3 font-mono text-xs text-slate-700">{l.collection}</td>
                        <td className="py-2.5 px-3 text-slate-700">{l.summary}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </TableScroll>
            </div>
            <PaginationBar
              total={filtered.length}
              page={safePage}
              pageSize={PAGE_SIZE}
              onPageChange={setPage}
            />
          </>
        ) : (
          <EmptyState
            title="Belum ada catatan aktivitas"
            description={search.trim() ? 'Coba ubah kata kunci pencarian.' : undefined}
          />
        )}
      </CardPanel>
    </div>
  );
}
