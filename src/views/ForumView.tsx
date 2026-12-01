import React, { useMemo, useState } from 'react';
import { ExternalLink, FileDown, Link2, Plus } from 'lucide-react';
import {
  AttachmentList,
  CardPanel,
  ConfirmModal,
  EmptyState,
  ModalDialog,
  NoticeBox,
  PageHeader,
  StatusTag,
  TableScroll,
  btnAltSm,
  btnDangerSm,
  btnPrimary,
  btnSecondary,
  inputCls,
  safeHttpUrl,
  selectCls,
  textareaCls,
} from '../components/Ui.js';
import type { AttachmentMeta, DokItem, ForumItem, ScopedDataset } from '../types/simKompetensi.js';
import { exportPaketForumPdf } from '../utils/pdfExport.js';

export function ForumView({
  data,
  onCreateForum,
  onUpdateForum,
  onDeleteForum,
  onCreateDok,
  onUpdateDok,
  onDeleteDok,
  onSeedStandardDok,
  onUploadAttachment,
  onAddEvidenceLink,
  onDownloadAttachment,
  onDeleteAttachment,
  onNotify,
}: {
  data: ScopedDataset;
  onCreateForum: (item: Partial<ForumItem>) => Promise<void>;
  onUpdateForum: (id: string, item: Partial<ForumItem>) => Promise<void>;
  onDeleteForum: (id: string) => Promise<void>;
  onCreateDok: (item: Partial<DokItem>) => Promise<void>;
  onUpdateDok: (id: string, item: Partial<DokItem>) => Promise<void>;
  onDeleteDok: (id: string) => Promise<void>;
  onSeedStandardDok: () => Promise<void>;
  onUploadAttachment: (targetType: 'idp' | 'dok', targetId: string, file: File) => Promise<void>;
  onAddEvidenceLink: (
    targetType: 'idp' | 'dok',
    targetId: string,
    payload: { tautanBukti: string; fileName?: string; keterangan?: string }
  ) => Promise<void>;
  onDownloadAttachment: (att: AttachmentMeta) => Promise<void>;
  onDeleteAttachment: (id: string) => Promise<void>;
  onNotify: (msg: string) => void;
}) {
  const isAdmin = data.me.role === 'admin';
  const [busy, setBusy] = useState(false);
  const [uploadingDokId, setUploadingDokId] = useState<string | null>(null);

  const [forumOpen, setForumOpen] = useState(false);
  const [editingForum, setEditingForum] = useState<ForumItem | null>(null);
  const [deletingForum, setDeletingForum] = useState<ForumItem | null>(null);
  const [forumForm, setForumForm] = useState({
    jenis: 'Operasional (CLO)',
    tanggal: '',
    waktu: '',
    tempat: '',
    agenda: '',
    undangan: '',
    hadir: '',
    keputusan: '',
    status: 'Direncanakan',
  });

  const [dokOpen, setDokOpen] = useState(false);
  const [editingDok, setEditingDok] = useState<DokItem | null>(null);
  const [deletingDok, setDeletingDok] = useState<DokItem | null>(null);
  const [dokForm, setDokForm] = useState({
    nama: '',
    jenis: 'SK',
    status: 'Belum',
    nomor: '',
    tanggal: '',
    catatan: '',
    tautanBukti: '',
    keteranganBukti: '',
  });

  const sortedForums = useMemo(
    () => data.forum.slice().sort((a, b) => String(a.tanggal || '').localeCompare(String(b.tanggal || ''))),
    [data.forum]
  );

  const skCorpu = data.dok.find((d) => /struktur/i.test(d.nama || ''));
  const skHcdp = data.dok.find((d) => /penetapan hcdp/i.test(d.nama || ''));
  const skSequenceWarning = Boolean(
    skHcdp &&
      ['Diajukan', 'Diparaf', 'Terbit'].includes(skHcdp.status) &&
      skCorpu?.status !== 'Terbit'
  );

  const openAddForum = () => {
    setEditingForum(null);
    setForumForm({
      jenis: 'Operasional (CLO)',
      tanggal: '',
      waktu: '09.00 WIB',
      tempat: '',
      agenda: '',
      undangan: '',
      hadir: '',
      keputusan: '',
      status: 'Direncanakan',
    });
    setForumOpen(true);
  };

  const openEditForum = (f: ForumItem) => {
    setEditingForum(f);
    setForumForm({
      jenis: f.jenis || 'Operasional (CLO)',
      tanggal: f.tanggal || '',
      waktu: f.waktu || '',
      tempat: f.tempat || '',
      agenda: f.agenda || '',
      undangan: f.undangan || '',
      hadir: f.hadir || '',
      keputusan: f.keputusan || '',
      status: f.status || 'Direncanakan',
    });
    setForumOpen(true);
  };

  const saveForum = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (editingForum) {
        await onUpdateForum(editingForum.id, forumForm);
        onNotify('Forum diperbarui.');
      } else {
        await onCreateForum(forumForm);
        onNotify('Forum ditambahkan.');
      }
      setForumOpen(false);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal menyimpan forum.');
    } finally {
      setBusy(false);
    }
  };

  const openAddDok = () => {
    setEditingDok(null);
    setDokForm({
      nama: '',
      jenis: 'SK',
      status: 'Belum',
      nomor: '',
      tanggal: '',
      catatan: '',
      tautanBukti: '',
      keteranganBukti: '',
    });
    setDokOpen(true);
  };

  const openEditDok = (d: DokItem) => {
    setEditingDok(d);
    setDokForm({
      nama: d.nama,
      jenis: d.jenis || 'SK',
      status: d.status || 'Belum',
      nomor: d.nomor || '',
      tanggal: d.tanggal || '',
      catatan: d.catatan || '',
      tautanBukti: d.tautanBukti || '',
      keteranganBukti: d.keteranganBukti || '',
    });
    setDokOpen(true);
  };

  const saveDok = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dokForm.nama.trim()) {
      onNotify('Nama dokumen wajib diisi.');
      return;
    }
    const cleanLink = dokForm.tautanBukti.trim();
    if (cleanLink && !safeHttpUrl(cleanLink)) {
      onNotify('Tautan bukti dokumen harus berupa URL http:// atau https:// yang valid.');
      return;
    }
    setBusy(true);
    try {
      const payload = {
        ...dokForm,
        tautanBukti: cleanLink ? safeHttpUrl(cleanLink) : '',
        keteranganBukti: dokForm.keteranganBukti.trim(),
      };
      if (editingDok) {
        await onUpdateDok(editingDok.id, payload);
        onNotify('Status dokumen diperbarui.');
      } else {
        await onCreateDok(payload);
        onNotify('Dokumen ditambahkan.');
      }
      setDokOpen(false);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal menyimpan dokumen.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Forum dan Dokumen"
        subtitle="Penyelenggaraan Forum Operasional (CLO) & Forum Strategis (PPK/Bupati) serta pelacakan SK"
      />

      <CardPanel
        title="Forum Operasional & Strategis"
        actions={
          isAdmin ? (
            <button type="button" onClick={openAddForum} className={btnPrimary}>
              <Plus className="w-4 h-4" />
              Tambah forum
            </button>
          ) : undefined
        }
      >
        <NoticeBox tone="info">
          Urutan wajib: <strong>SK Struktur ASN Corpu (Terbit) → Forum Operasional (CLO) → Forum Strategis (Bupati/PPK) → SK Penetapan HCDP</strong>. Tombol <strong>Paket PDF</strong> menghasilkan undangan, daftar hadir (15 baris kosong jika belum diisi), dan berita acara siap cetak tanpa logo.
        </NoticeBox>

        {sortedForums.length > 0 ? (
          <>
            <div className="md:hidden divide-y divide-slate-200 -mx-4">
              {sortedForums.map((f) => {
                const hadirCount = String(f.hadir || '')
                  .split('\n')
                  .filter((s) => s.trim()).length;
                const kepCount = String(f.keputusan || '')
                  .split('\n')
                  .filter((s) => s.trim()).length;
                return (
                  <div key={f.id} className="px-4 py-3.5 space-y-2.5 tabular-nums">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-semibold text-sm text-slate-900">{f.jenis}</div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          {[f.tanggal || 'Tanggal belum diatur', f.waktu, f.tempat].filter(Boolean).join(' · ')}
                        </div>
                      </div>
                      <StatusTag label={f.status || 'Direncanakan'} />
                    </div>
                    {f.agenda && (
                      <div className="text-xs text-slate-700 whitespace-pre-line bg-slate-50 rounded-lg px-3 py-2">
                        {f.agenda}
                      </div>
                    )}
                    <div className="flex items-center gap-4 text-xs text-slate-600">
                      <span>Hadir: <strong className="text-slate-900">{hadirCount}</strong></span>
                      <span>Keputusan: <strong className="text-slate-900">{kepCount}</strong></span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                      <button
                        type="button"
                        onClick={() => exportPaketForumPdf(f, Boolean(f.demo))}
                        className={`${btnAltSm} flex-1`}
                      >
                        <FileDown className="w-3.5 h-3.5" />
                        Paket PDF
                      </button>
                      {isAdmin && (
                        <>
                          <button type="button" onClick={() => openEditForum(f)} className={`${btnAltSm} flex-1`}>
                            Ubah
                          </button>
                          <button type="button" onClick={() => setDeletingForum(f)} className={`${btnDangerSm} flex-1`}>
                            Hapus
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="hidden md:block">
              <TableScroll>
                <table className="w-full min-w-[760px] text-sm text-left tabular-nums">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                      <th className="py-2.5 px-3">Jenis Forum</th>
                      <th className="py-2.5 px-3">Tanggal & Waktu</th>
                      <th className="py-2.5 px-3">Tempat</th>
                      <th className="py-2.5 px-3">Agenda</th>
                      <th className="py-2.5 px-3 text-right">Hadir</th>
                      <th className="py-2.5 px-3 text-right">Keputusan</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 px-3 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {sortedForums.map((f) => {
                      const hadirCount = String(f.hadir || '')
                        .split('\n')
                        .filter((s) => s.trim()).length;
                      const kepCount = String(f.keputusan || '')
                        .split('\n')
                        .filter((s) => s.trim()).length;
                      return (
                        <tr key={f.id} className="hover:bg-slate-50">
                          <td className="py-2.5 px-3 font-semibold text-slate-900">{f.jenis}</td>
                          <td className="py-2.5 px-3 whitespace-nowrap">
                            <div>{f.tanggal || '–'}</div>
                            <div className="text-xs text-slate-500">{f.waktu || ''}</div>
                          </td>
                          <td className="py-2.5 px-3 text-slate-700">{f.tempat || '–'}</td>
                          <td className="py-2.5 px-3 text-slate-700 max-w-xs whitespace-pre-line text-xs">
                            {f.agenda || '–'}
                          </td>
                          <td className="py-2.5 px-3 text-right">{hadirCount}</td>
                          <td className="py-2.5 px-3 text-right">{kepCount}</td>
                          <td className="py-2.5 px-3">
                            <StatusTag label={f.status || 'Direncanakan'} />
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => exportPaketForumPdf(f, Boolean(f.demo))}
                                className={btnAltSm}
                              >
                                <FileDown className="w-3.5 h-3.5" />
                                Paket PDF
                              </button>
                              {isAdmin && (
                                <>
                                  <button type="button" onClick={() => openEditForum(f)} className={btnAltSm}>
                                    Ubah
                                  </button>
                                  <button type="button" onClick={() => setDeletingForum(f)} className={btnDangerSm}>
                                    Hapus
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </TableScroll>
            </div>
          </>
        ) : (
          <EmptyState title="Belum ada jadwal forum" />
        )}
      </CardPanel>

      <CardPanel
        title="Pelacak Dokumen, Surat, dan SK"
        actions={
          isAdmin ? (
            <>
              {data.dok.length === 0 && (
                <button type="button" onClick={onSeedStandardDok} className={btnSecondary}>
                  Buat daftar standar (8 dokumen)
                </button>
              )}
              <button type="button" onClick={openAddDok} className={btnPrimary}>
                <Plus className="w-4 h-4" />
                Tambah dokumen
              </button>
            </>
          ) : undefined
        }
      >
        {skSequenceWarning && (
          <NoticeBox tone="bad">
            Peringatan urutan SK: <strong>SK Penetapan HCDP</strong> sudah berstatus{' '}
            <strong>{skHcdp?.status}</strong>, sedangkan <strong>SK Struktur ASN Corpu</strong> masih berstatus{' '}
            <strong>{skCorpu?.status || 'Belum ada'}</strong>. Terbitkan SK Struktur ASN Corpu terlebih dahulu sebelum mengajukan/menerbitkan SK Penetapan HCDP.
          </NoticeBox>
        )}

        {data.dok.length > 0 ? (
          <>
            <div className="md:hidden divide-y divide-slate-200 -mx-4">
              {data.dok.map((d) => {
                const atts = data.attachments.filter((a) => a.targetType === 'dok' && a.targetId === d.id);
                const directUrl = safeHttpUrl(d.tautanBukti);
                return (
                  <div key={d.id} className="px-4 py-3.5 space-y-2.5 tabular-nums">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-semibold text-sm text-slate-900">{d.nama}</div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          {d.jenis} {d.nomor ? `· No. ${d.nomor}` : ''} {d.tanggal ? `· ${d.tanggal}` : ''}
                        </div>
                      </div>
                      <StatusTag label={d.status || 'Belum'} />
                    </div>
                    {d.catatan && <p className="text-xs text-slate-600">{d.catatan}</p>}
                    <div className="space-y-1.5">
                      {directUrl && (
                        <a
                          href={directUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[38px] rounded-lg bg-blue-50 border border-blue-200 text-xs font-medium text-blue-800 hover:underline max-w-full"
                        >
                          <Link2 className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">{d.keteranganBukti || 'Tautan Bukti'}</span>
                          <ExternalLink className="w-3 h-3 shrink-0 opacity-70" />
                        </a>
                      )}
                      <AttachmentList
                        attachments={atts}
                        canUpload={isAdmin}
                        canDelete={isAdmin}
                        uploading={uploadingDokId === d.id}
                        onUpload={async (file) => {
                          setUploadingDokId(d.id);
                          try {
                            await onUploadAttachment('dok', d.id, file);
                          } finally {
                            setUploadingDokId(null);
                          }
                        }}
                        onAddLink={(payload) => onAddEvidenceLink('dok', d.id, payload)}
                        onDownload={onDownloadAttachment}
                        onDelete={onDeleteAttachment}
                        onError={onNotify}
                      />
                    </div>
                    {isAdmin && (
                      <div className="flex items-center gap-2 pt-0.5">
                        <button type="button" onClick={() => openEditDok(d)} className={`${btnAltSm} flex-1`}>
                          Ubah
                        </button>
                        <button type="button" onClick={() => setDeletingDok(d)} className={`${btnDangerSm} flex-1`}>
                          Hapus
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="hidden md:block">
              <TableScroll>
                <table className="w-full min-w-[740px] text-sm text-left tabular-nums">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                      <th className="py-2.5 px-3">Nama Dokumen</th>
                      <th className="py-2.5 px-3">Jenis</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 px-3">Nomor & Tanggal</th>
                      <th className="py-2.5 px-3">Lampiran Berkas</th>
                      <th className="py-2.5 px-3">Catatan</th>
                      {isAdmin && <th className="py-2.5 px-3 text-right">Aksi</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.dok.map((d) => {
                      const atts = data.attachments.filter((a) => a.targetType === 'dok' && a.targetId === d.id);
                      const directUrl = safeHttpUrl(d.tautanBukti);
                      return (
                        <tr key={d.id} className="hover:bg-slate-50">
                          <td className="py-2.5 px-3 font-semibold text-slate-900">{d.nama}</td>
                          <td className="py-2.5 px-3 text-slate-700">{d.jenis}</td>
                          <td className="py-2.5 px-3">
                            <StatusTag label={d.status || 'Belum'} />
                          </td>
                          <td className="py-2.5 px-3 text-xs text-slate-700 whitespace-nowrap">
                            <div>{d.nomor || '–'}</div>
                            <div className="text-slate-500">{d.tanggal || ''}</div>
                          </td>
                          <td className="py-2.5 px-3 space-y-1.5">
                            {directUrl && (
                              <a
                                href={directUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                title={d.keteranganBukti || directUrl}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-blue-50 border border-blue-200 text-xs font-medium text-blue-800 hover:underline max-w-[190px]"
                              >
                                <Link2 className="w-3 h-3 shrink-0" />
                                <span className="truncate">{d.keteranganBukti || 'Tautan Bukti'}</span>
                                <ExternalLink className="w-3 h-3 shrink-0 opacity-70" />
                              </a>
                            )}
                            <AttachmentList
                              attachments={atts}
                              canUpload={isAdmin}
                              canDelete={isAdmin}
                              uploading={uploadingDokId === d.id}
                              onUpload={async (file) => {
                                setUploadingDokId(d.id);
                                try {
                                  await onUploadAttachment('dok', d.id, file);
                                } finally {
                                  setUploadingDokId(null);
                                }
                              }}
                              onAddLink={(payload) => onAddEvidenceLink('dok', d.id, payload)}
                              onDownload={onDownloadAttachment}
                              onDelete={onDeleteAttachment}
                              onError={onNotify}
                            />
                          </td>
                          <td className="py-2.5 px-3 text-slate-600 text-xs">{d.catatan || '–'}</td>
                          {isAdmin && (
                            <td className="py-2.5 px-3 text-right">
                              <div className="inline-flex items-center gap-1.5">
                                <button type="button" onClick={() => openEditDok(d)} className={btnAltSm}>
                                  Ubah
                                </button>
                                <button type="button" onClick={() => setDeletingDok(d)} className={btnDangerSm}>
                                  Hapus
                                </button>
                              </div>
                            </td>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </TableScroll>
            </div>
          </>
        ) : (
          <EmptyState title="Belum ada dokumen tercatat" />
        )}
      </CardPanel>

      {/* Modal Forum */}
      <ModalDialog
        open={forumOpen}
        title={editingForum ? 'Ubah Forum' : 'Tambah Forum'}
        onClose={() => setForumOpen(false)}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={saveForum} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label htmlFor="fr-jenis" className="block text-xs font-semibold text-slate-700 mb-1">
              Jenis forum *
            </label>
            <select
              id="fr-jenis"
              value={forumForm.jenis}
              onChange={(e) => setForumForm({ ...forumForm, jenis: e.target.value })}
              className={selectCls}
            >
              <option value="Operasional (CLO)">Operasional (CLO)</option>
              <option value="Strategis (PPK/Bupati)">Strategis (PPK/Bupati)</option>
            </select>
          </div>
          <div>
            <label htmlFor="fr-status" className="block text-xs font-semibold text-slate-700 mb-1">
              Status
            </label>
            <select
              id="fr-status"
              value={forumForm.status}
              onChange={(e) => setForumForm({ ...forumForm, status: e.target.value })}
              className={selectCls}
            >
              <option value="Direncanakan">Direncanakan</option>
              <option value="Terlaksana">Terlaksana</option>
              <option value="Ditunda">Ditunda</option>
            </select>
          </div>
          <div>
            <label htmlFor="fr-tgl" className="block text-xs font-semibold text-slate-700 mb-1">
              Tanggal
            </label>
            <input
              id="fr-tgl"
              type="date"
              value={forumForm.tanggal}
              onChange={(e) => setForumForm({ ...forumForm, tanggal: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label htmlFor="fr-wkt" className="block text-xs font-semibold text-slate-700 mb-1">
              Waktu
            </label>
            <input
              id="fr-wkt"
              type="text"
              value={forumForm.waktu}
              onChange={(e) => setForumForm({ ...forumForm, waktu: e.target.value })}
              placeholder="09.00 WIB"
              className={inputCls}
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="fr-tmp" className="block text-xs font-semibold text-slate-700 mb-1">
              Tempat
            </label>
            <input
              id="fr-tmp"
              type="text"
              value={forumForm.tempat}
              onChange={(e) => setForumForm({ ...forumForm, tempat: e.target.value })}
              className={inputCls}
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="fr-agd" className="block text-xs font-semibold text-slate-700 mb-1">
              Agenda (satu per baris)
            </label>
            <textarea
              id="fr-agd"
              rows={2}
              value={forumForm.agenda}
              onChange={(e) => setForumForm({ ...forumForm, agenda: e.target.value })}
              className={textareaCls}
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="fr-und" className="block text-xs font-semibold text-slate-700 mb-1">
              Daftar yang diundang (satu per baris)
            </label>
            <textarea
              id="fr-und"
              rows={2}
              value={forumForm.undangan}
              onChange={(e) => setForumForm({ ...forumForm, undangan: e.target.value })}
              className={textareaCls}
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="fr-hdr" className="block text-xs font-semibold text-slate-700 mb-1">
              Daftar hadir (satu orang per baris: Nama – Jabatan/OPD)
            </label>
            <textarea
              id="fr-hdr"
              rows={2}
              value={forumForm.hadir}
              onChange={(e) => setForumForm({ ...forumForm, hadir: e.target.value })}
              className={textareaCls}
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="fr-kep" className="block text-xs font-semibold text-slate-700 mb-1">
              Keputusan forum (satu per baris)
            </label>
            <textarea
              id="fr-kep"
              rows={2}
              value={forumForm.keputusan}
              onChange={(e) => setForumForm({ ...forumForm, keputusan: e.target.value })}
              className={textareaCls}
            />
          </div>
          <div className="sm:col-span-2 flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2">
            <button type="button" onClick={() => setForumOpen(false)} className={btnSecondary}>
              Batal
            </button>
            <button type="submit" disabled={busy} className={btnPrimary}>
              {busy ? 'Menyimpan...' : 'Simpan'}
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Modal Dokumen */}
      <ModalDialog
        open={dokOpen}
        title={editingDok ? 'Ubah Dokumen / SK' : 'Tambah Dokumen / SK'}
        onClose={() => setDokOpen(false)}
      >
        <form onSubmit={saveDok} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div className="sm:col-span-2">
            <label htmlFor="dk-nama" className="block text-xs font-semibold text-slate-700 mb-1">
              Nama Dokumen *
            </label>
            <input
              id="dk-nama"
              type="text"
              required
              value={dokForm.nama}
              onChange={(e) => setDokForm({ ...dokForm, nama: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label htmlFor="dk-jenis" className="block text-xs font-semibold text-slate-700 mb-1">
              Jenis
            </label>
            <select
              id="dk-jenis"
              value={dokForm.jenis}
              onChange={(e) => setDokForm({ ...dokForm, jenis: e.target.value })}
              className={selectCls}
            >
              {['SK', 'Surat', 'Laporan', 'Berita acara', 'Dokumen'].map((j) => (
                <option key={j} value={j}>
                  {j}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="dk-status" className="block text-xs font-semibold text-slate-700 mb-1">
              Status
            </label>
            <select
              id="dk-status"
              value={dokForm.status}
              onChange={(e) => setDokForm({ ...dokForm, status: e.target.value })}
              className={selectCls}
            >
              {['Belum', 'Draf', 'Diajukan', 'Diparaf', 'Terbit'].map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="dk-nomor" className="block text-xs font-semibold text-slate-700 mb-1">
              Nomor Surat / SK
            </label>
            <input
              id="dk-nomor"
              type="text"
              value={dokForm.nomor}
              onChange={(e) => setDokForm({ ...dokForm, nomor: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label htmlFor="dk-tgl" className="block text-xs font-semibold text-slate-700 mb-1">
              Tanggal
            </label>
            <input
              id="dk-tgl"
              type="date"
              value={dokForm.tanggal}
              onChange={(e) => setDokForm({ ...dokForm, tanggal: e.target.value })}
              className={inputCls}
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="dk-link" className="block text-xs font-semibold text-slate-700 mb-1">
              Tautan Bukti Google Drive / URL Resmi (opsional)
            </label>
            <input
              id="dk-link"
              type="url"
              placeholder="https://drive.google.com/..."
              value={dokForm.tautanBukti}
              onChange={(e) => setDokForm({ ...dokForm, tautanBukti: e.target.value })}
              className={inputCls}
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="dk-ket" className="block text-xs font-semibold text-slate-700 mb-1">
              Keterangan Tautan Bukti
            </label>
            <input
              id="dk-ket"
              type="text"
              placeholder="Mis. Salinan SK Bupati bertanda tangan"
              value={dokForm.keteranganBukti}
              onChange={(e) => setDokForm({ ...dokForm, keteranganBukti: e.target.value })}
              className={inputCls}
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="dk-cat" className="block text-xs font-semibold text-slate-700 mb-1">
              Catatan
            </label>
            <textarea
              id="dk-cat"
              rows={2}
              value={dokForm.catatan}
              onChange={(e) => setDokForm({ ...dokForm, catatan: e.target.value })}
              className={textareaCls}
            />
          </div>
          <div className="sm:col-span-2 flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2">
            <button type="button" onClick={() => setDokOpen(false)} className={btnSecondary}>
              Batal
            </button>
            <button type="submit" disabled={busy} className={btnPrimary}>
              {busy ? 'Menyimpan...' : 'Simpan'}
            </button>
          </div>
        </form>
      </ModalDialog>

      <ConfirmModal
        open={Boolean(deletingForum)}
        title="Hapus Forum?"
        message={`Hapus forum "${deletingForum?.jenis}" (${deletingForum?.tanggal || ''})?`}
        busy={busy}
        onCancel={() => setDeletingForum(null)}
        onConfirm={async () => {
          if (!deletingForum) return;
          setBusy(true);
          try {
            await onDeleteForum(deletingForum.id);
            setDeletingForum(null);
            onNotify('Forum dihapus.');
          } finally {
            setBusy(false);
          }
        }}
      />

      <ConfirmModal
        open={Boolean(deletingDok)}
        title="Hapus Dokumen?"
        message={`Hapus dokumen "${deletingDok?.nama}"?`}
        busy={busy}
        onCancel={() => setDeletingDok(null)}
        onConfirm={async () => {
          if (!deletingDok) return;
          setBusy(true);
          try {
            await onDeleteDok(deletingDok.id);
            setDeletingDok(null);
            onNotify('Dokumen dihapus.');
          } finally {
            setBusy(false);
          }
        }}
      />
    </div>
  );
}
