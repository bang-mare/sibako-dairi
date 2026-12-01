import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  Inbox,
  Link2,
  MoreHorizontal,
  Paperclip,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { AttachmentMeta } from '../types/simKompetensi.js';

export function safeHttpUrl(raw: string | undefined): string {
  const val = (raw || '').trim();
  if (!val) return '';
  try {
    const parsed = new URL(val);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

export type StatusTone = 'ok' | 'warn' | 'bad' | 'info' | 'neutral';

const TONE_MAP: Record<StatusTone, string> = {
  ok: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  warn: 'bg-amber-50 text-amber-800 border-amber-200',
  bad: 'bg-rose-50 text-rose-800 border-rose-200',
  info: 'bg-blue-50 text-blue-800 border-blue-200',
  neutral: 'bg-slate-100 text-slate-700 border-slate-200',
};

const DOT_MAP: Record<StatusTone, string> = {
  ok: 'bg-emerald-600',
  warn: 'bg-amber-600',
  bad: 'bg-rose-600',
  info: 'bg-blue-700',
  neutral: 'bg-slate-500',
};

export function toneForStatus(val: string | undefined): StatusTone {
  switch (val) {
    case 'Tinggi':
    case 'Ditolak':
    case 'Dicoret':
    case 'Tidak sesuai':
    case 'Terlambat':
      return 'bad';
    case 'Sedang':
    case 'Revisi':
    case 'Ditunda':
    case 'Sebagian':
    case 'Berjalan':
    case 'Terbuka':
    case 'Belum':
    case 'Draf':
    case 'Diajukan':
    case 'Diparaf':
    case 'Belum diperiksa':
      return 'warn';
    case 'Rendah':
    case 'Disetujui':
    case 'Ditetapkan':
    case 'Selesai':
    case 'Sesuai':
    case 'Terbit':
    case 'Terlaksana':
    case 'Baik':
    case 'Ya':
      return 'ok';
    default:
      return 'neutral';
  }
}

export function StatusTag({
  label,
  tone,
}: {
  label: string;
  tone?: StatusTone;
}) {
  const t = tone ?? toneForStatus(label);
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border text-xs font-semibold whitespace-nowrap ${TONE_MAP[t]}`}
    >
      <span className={`w-1.5 h-1.5 rounded-sm shrink-0 ${DOT_MAP[t]}`} aria-hidden="true" />
      {label}
    </span>
  );
}

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between mb-5">
      <div className="min-w-0">
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 leading-tight">{title}</h1>
        {subtitle && <p className="text-sm text-slate-600 mt-1 leading-relaxed">{subtitle}</p>}
      </div>
      {actions && (
        <div className="flex flex-wrap items-center gap-2 shrink-0 w-full md:w-auto">{actions}</div>
      )}
    </div>
  );
}

export interface ActionMenuItem {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  icon?: React.ReactNode;
  dividerBefore?: boolean;
}

export function ActionMenu({
  label = 'Ekspor & Lainnya',
  items,
  align = 'right',
}: {
  label?: string;
  items: ActionMenuItem[];
  align?: 'left' | 'right';
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointer);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointer);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  if (items.length === 0) return null;

  return (
    <div ref={containerRef} className="relative inline-block">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="menu"
        className={btnSecondary}
      >
        <MoreHorizontal className="w-4 h-4 text-slate-600 sm:hidden" />
        <span>{label}</span>
        <ChevronDown className={`w-4 h-4 text-slate-500 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div
          role="menu"
          className={`absolute ${
            align === 'left' ? 'left-0' : 'right-0'
          } mt-1.5 w-60 max-w-[calc(100vw-2rem)] bg-white border border-slate-200 rounded-xl shadow-lg py-1.5 z-40`}
        >
          {items.map((item, idx) => (
            <React.Fragment key={item.label + idx}>
              {item.dividerBefore && <div className="my-1 border-t border-slate-100" />}
              <button
                type="button"
                role="menuitem"
                disabled={item.disabled}
                onClick={() => {
                  setOpen(false);
                  item.onClick();
                }}
                className="w-full flex items-center gap-2.5 px-3.5 py-2.5 min-h-[44px] sm:min-h-[38px] text-left text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 disabled:opacity-40"
              >
                {item.icon && <span className="text-slate-500 shrink-0">{item.icon}</span>}
                <span className="truncate">{item.label}</span>
              </button>
            </React.Fragment>
          ))}
        </div>
      )}
    </div>
  );
}

export function NoticeBox({
  tone = 'warn',
  children,
  action,
}: {
  tone?: 'warn' | 'bad' | 'info' | 'ok';
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  const cls =
    tone === 'bad'
      ? 'bg-rose-50 border-rose-200 text-rose-900'
      : tone === 'info'
      ? 'bg-blue-50 border-blue-200 text-blue-900'
      : tone === 'ok'
      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
      : 'bg-amber-50 border-amber-200 text-amber-900';
  return (
    <div
      className={`rounded-xl border px-3.5 sm:px-4 py-3 text-sm mb-4 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between ${cls}`}
      role={tone === 'bad' ? 'alert' : 'status'}
    >
      <div className="leading-relaxed min-w-0">{children}</div>
      {action && <div className="shrink-0 flex items-center">{action}</div>}
    </div>
  );
}

export function CardPanel({
  title,
  subtitle,
  actions,
  children,
  className = '',
}: {
  title?: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`bg-white border border-slate-200 rounded-xl shadow-xs p-4 sm:p-5 mb-4 min-w-0 ${className}`}
    >
      {(title || actions) && (
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between mb-3.5">
          {title && (
            <div className="min-w-0">
              <h2 className="text-base font-semibold text-slate-900 leading-snug">{title}</h2>
              {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
            </div>
          )}
          {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
        </div>
      )}
      {children}
    </section>
  );
}

export function KpiCard({
  label,
  value,
  hint,
  tone = 'neutral',
}: {
  label: string;
  value: string | number;
  hint: string;
  tone?: StatusTone;
}) {
  const valColor =
    tone === 'bad'
      ? 'text-rose-700'
      : tone === 'ok'
      ? 'text-emerald-700'
      : tone === 'warn'
      ? 'text-amber-700'
      : 'text-slate-900';
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs min-w-0 flex flex-col justify-between">
      <div className="text-xs font-semibold text-slate-500 uppercase tracking-wide leading-snug">{label}</div>
      <div className={`text-xl sm:text-2xl font-bold mt-1.5 tabular-nums break-words ${valColor}`}>{value}</div>
      <div className="text-xs text-slate-600 mt-1.5 leading-relaxed">{hint}</div>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="py-8 px-4 text-center flex flex-col items-center justify-center">
      <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-500 flex items-center justify-center mb-2.5">
        <Inbox className="w-5 h-5" />
      </div>
      <p className="text-sm font-semibold text-slate-800">{title}</p>
      {description && <p className="text-xs text-slate-500 mt-1 max-w-md leading-relaxed">{description}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}

export function TableScroll({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`-mx-4 px-4 sm:mx-0 sm:px-0 overflow-x-auto ${className}`}>
      {children}
    </div>
  );
}

export function TabStrip<T extends string>({
  tabs,
  active,
  onChange,
}: {
  tabs: Array<{ id: T; label: string }>;
  active: T;
  onChange: (id: T) => void;
}) {
  return (
    <div
      role="tablist"
      className="flex items-center gap-2 overflow-x-auto no-scrollbar border-b border-slate-200 pb-3 mb-4 -mx-1 px-1"
    >
      {tabs.map((t) => {
        const isSelected = active === t.id;
        return (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={isSelected}
            onClick={() => onChange(t.id)}
            className={`px-3.5 py-2 min-h-[44px] sm:min-h-[40px] rounded-lg text-sm font-semibold whitespace-nowrap shrink-0 transition-colors ${
              isSelected
                ? 'bg-blue-900 text-white shadow-xs'
                : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {t.label}
          </button>
        );
      })}
    </div>
  );
}

export function HorizontalBars({
  items,
  formatValue,
}: {
  items: Array<{ label: string; value: number }>;
  formatValue?: (val: number) => string;
}) {
  const maxVal = Math.max(1, ...items.map((i) => i.value));
  return (
    <div className="space-y-3 sm:space-y-2.5">
      {items.map((item) => {
        const pct = item.value > 0 ? Math.max(2, (item.value / maxVal) * 100) : 0;
        const formatted = formatValue ? formatValue(item.value) : item.value;
        return (
          <div
            key={item.label}
            className="flex flex-col gap-1 sm:grid sm:grid-cols-[minmax(110px,180px)_1fr_auto] sm:gap-3 sm:items-center text-sm"
          >
            <div className="flex items-center justify-between gap-2 sm:block min-w-0">
              <span className="text-slate-700 truncate font-medium block" title={item.label}>
                {item.label}
              </span>
              <span className="text-slate-800 font-semibold tabular-nums sm:hidden shrink-0">{formatted}</span>
            </div>
            <div className="h-2.5 bg-slate-100 rounded-sm overflow-hidden">
              <div
                className="h-full bg-blue-800 rounded-sm transition-all"
                style={{ width: `${pct}%` }}
              />
            </div>
            <span className="hidden sm:block text-slate-800 font-semibold tabular-nums text-right min-w-[84px]">
              {formatted}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export function PaginationBar({
  total,
  page,
  pageSize,
  onPageChange,
}: {
  total: number;
  page: number;
  pageSize: number;
  onPageChange: (nextPage: number) => void;
}) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  if (total <= pageSize) return null;
  const start = (page - 1) * pageSize + 1;
  const end = Math.min(total, page * pageSize);

  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 pt-3 mt-3 border-t border-slate-200 text-xs text-slate-600">
      <span className="tabular-nums text-center sm:text-left">
        Menampilkan {start}–{end} dari {total} baris
      </span>
      <div className="flex items-center justify-between sm:justify-end gap-2">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="inline-flex items-center gap-1 px-3 py-2 min-h-[40px] sm:min-h-[34px] rounded-lg border border-slate-300 bg-white text-slate-700 font-semibold hover:bg-slate-50 disabled:opacity-40 whitespace-nowrap"
        >
          <ChevronLeft className="w-4 h-4" />
          Sebelumnya
        </button>
        <span className="px-2 tabular-nums font-semibold text-slate-800 whitespace-nowrap">
          Hal. {page} / {totalPages}
        </span>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className="inline-flex items-center gap-1 px-3 py-2 min-h-[40px] sm:min-h-[34px] rounded-lg border border-slate-300 bg-white text-slate-700 font-semibold hover:bg-slate-50 disabled:opacity-40 whitespace-nowrap"
        >
          Berikutnya
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

export function ModalDialog({
  open,
  title,
  onClose,
  children,
  maxWidth = 'max-w-xl',
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  maxWidth?: string;
}) {
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/50 flex items-end sm:items-center justify-center p-0 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        className={`bg-white border border-slate-200 rounded-t-2xl sm:rounded-xl shadow-xl w-full ${maxWidth} max-h-[92dvh] flex flex-col`}
      >
        <div className="sm:hidden flex justify-center pt-2 pb-0.5 shrink-0" aria-hidden="true">
          <span className="w-10 h-1 rounded-full bg-slate-300" />
        </div>
        <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3 border-b border-slate-200 shrink-0">
          <h3 className="text-base sm:text-lg font-bold text-slate-900 leading-snug">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup jendela"
            className="inline-flex items-center justify-center w-10 h-10 -mr-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800 shrink-0"
          >
            <X className="w-5 h-5 sm:w-4 sm:h-4" />
          </button>
        </div>
        <div className="overflow-y-auto px-4 sm:px-5 py-4 pb-safe">{children}</div>
      </div>
    </div>
  );
}

export function ConfirmModal({
  open,
  title,
  message,
  confirmLabel = 'Hapus',
  busy = false,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  busy?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <ModalDialog open={open} title={title} onClose={onCancel} maxWidth="max-w-md">
      <p className="text-sm text-slate-700 leading-relaxed mb-5">{message}</p>
      <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
        <button type="button" onClick={onCancel} disabled={busy} className={btnSecondary}>
          Batal
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={busy}
          className="inline-flex items-center justify-center px-4 py-2.5 sm:py-2 min-h-[44px] sm:min-h-[40px] rounded-lg bg-rose-700 text-white text-sm font-semibold hover:bg-rose-800 disabled:opacity-50"
        >
          {busy ? 'Memproses...' : confirmLabel}
        </button>
      </div>
    </ModalDialog>
  );
}

const MAX_CLIENT_UPLOAD_BYTES = 1 * 1024 * 1024; // 1 MB

export function AttachmentList({
  attachments,
  canUpload,
  canDelete,
  uploading,
  onUpload,
  onAddLink,
  onDownload,
  onDelete,
  onError,
}: {
  attachments: AttachmentMeta[];
  canUpload: boolean;
  canDelete: boolean;
  uploading?: boolean;
  onUpload: (file: File) => void;
  onAddLink?: (payload: { tautanBukti: string; fileName?: string; keterangan?: string }) => Promise<void> | void;
  onDownload: (att: AttachmentMeta) => void;
  onDelete: (id: string) => void;
  onError?: (msg: string) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [linkFormOpen, setLinkFormOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');
  const [linkLabel, setLinkLabel] = useState('');
  const [linkNote, setLinkNote] = useState('');
  const [savingLink, setSavingLink] = useState(false);

  const handleSaveLink = async (e: React.FormEvent) => {
    e.preventDefault();
    const safeUrl = safeHttpUrl(linkUrl);
    if (!safeUrl) {
      onError?.('Masukkan URL tautan bukti Google Drive atau tautan resmi (https://...) yang valid.');
      return;
    }
    if (!onAddLink) return;
    setSavingLink(true);
    try {
      await onAddLink({
        tautanBukti: safeUrl,
        fileName: linkLabel.trim() || 'Tautan Bukti (Google Drive)',
        keterangan: linkNote.trim(),
      });
      setLinkUrl('');
      setLinkLabel('');
      setLinkNote('');
      setLinkFormOpen(false);
    } finally {
      setSavingLink(false);
    }
  };

  return (
    <div className="space-y-1.5 min-w-0">
      {attachments.map((att) => {
        const externalUrl = safeHttpUrl(att.tautanBukti);
        return (
          <div
            key={att.id}
            className="flex items-center justify-between gap-2 text-xs bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 min-h-[38px] md:min-h-[30px]"
          >
            {externalUrl ? (
              <a
                href={externalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-blue-800 hover:underline font-medium truncate text-left min-w-0 flex-1"
                title={att.keterangan ? `${att.fileName} — ${att.keterangan}` : att.tautanBukti}
              >
                <Link2 className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{att.fileName || 'Tautan Bukti'}</span>
                <ExternalLink className="w-3 h-3 shrink-0 opacity-70" />
              </a>
            ) : (
              <button
                type="button"
                onClick={() => onDownload(att)}
                className="inline-flex items-center gap-1.5 text-blue-800 hover:underline font-medium truncate text-left min-w-0 flex-1"
                title={`Unduh ${att.fileName}`}
              >
                <Paperclip className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{att.fileName}</span>
                <Download className="w-3 h-3 shrink-0 opacity-70" />
              </button>
            )}
            {canDelete && (
              <button
                type="button"
                onClick={() => onDelete(att.id)}
                aria-label={`Hapus lampiran ${att.fileName}`}
                className="text-rose-700 hover:text-rose-900 hover:bg-rose-100 rounded p-1.5 md:p-1 shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        );
      })}
      {canUpload && (
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {onAddLink && (
              <button
                type="button"
                disabled={uploading || savingLink}
                onClick={() => setLinkFormOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[38px] md:min-h-[30px] rounded-md border border-blue-200 bg-blue-50 text-blue-900 hover:bg-blue-100 text-xs font-medium whitespace-nowrap disabled:opacity-50"
              >
                <Link2 className="w-3.5 h-3.5" />
                Tautan Drive
              </button>
            )}
            <input
              ref={inputRef}
              type="file"
              accept=".pdf,.png,.jpg,.jpeg,.docx,.xlsx"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) {
                  if (f.size > MAX_CLIENT_UPLOAD_BYTES) {
                    onError?.(
                      'Ukuran berkas melebihi batas 1 MB. Gunakan tombol "Tautan Drive" untuk bukti berukuran lebih besar.'
                    );
                  } else {
                    onUpload(f);
                  }
                }
                e.target.value = '';
              }}
            />
            <button
              type="button"
              disabled={uploading || savingLink}
              onClick={() => inputRef.current?.click()}
              title="Maksimum 1 MB (PDF, JPG, PNG, DOCX, XLSX)"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[38px] md:min-h-[30px] rounded-md border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 text-xs font-medium whitespace-nowrap disabled:opacity-50"
            >
              <Upload className="w-3.5 h-3.5" />
              {uploading ? 'Mengunggah...' : 'Berkas (maks. 1 MB)'}
            </button>
          </div>
          {linkFormOpen && onAddLink && (
            <form
              onSubmit={handleSaveLink}
              className="p-2.5 rounded-lg border border-blue-200 bg-blue-50/50 space-y-2 text-xs"
            >
              <input
                type="url"
                required
                placeholder="https://drive.google.com/..."
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
                className="w-full min-h-[38px] rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm sm:text-xs"
              />
              <input
                type="text"
                placeholder="Label (mis. Sertifikat JP / SK)"
                value={linkLabel}
                onChange={(e) => setLinkLabel(e.target.value)}
                className="w-full min-h-[38px] rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm sm:text-xs"
              />
              <input
                type="text"
                placeholder="Keterangan singkat (opsional)"
                value={linkNote}
                onChange={(e) => setLinkNote(e.target.value)}
                className="w-full min-h-[38px] rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm sm:text-xs"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setLinkFormOpen(false)}
                  className="px-3 py-1.5 min-h-[36px] rounded-md border border-slate-300 bg-white text-slate-700 font-medium"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingLink}
                  className="px-3 py-1.5 min-h-[36px] rounded-md bg-blue-900 text-white font-semibold disabled:opacity-50"
                >
                  {savingLink ? 'Menyimpan...' : 'Simpan'}
                </button>
              </div>
            </form>
          )}
        </div>
      )}
    </div>
  );
}

export const btnPrimary =
  'inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[44px] sm:min-h-[40px] rounded-lg bg-blue-900 text-white text-sm font-semibold hover:bg-blue-950 disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap shrink-0 transition-colors';
export const btnSecondary =
  'inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[44px] sm:min-h-[40px] rounded-lg border border-slate-300 bg-white text-slate-800 text-sm font-semibold hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap shrink-0 transition-colors';
export const btnDangerSm =
  'inline-flex items-center justify-center gap-1 px-3 md:px-2.5 py-2 md:py-1.5 min-h-[44px] md:min-h-[34px] rounded-lg md:rounded-md border border-rose-200 bg-rose-50 text-rose-800 text-xs font-semibold hover:bg-rose-100 disabled:opacity-50 whitespace-nowrap shrink-0 transition-colors';
export const btnAltSm =
  'inline-flex items-center justify-center gap-1 px-3 md:px-2.5 py-2 md:py-1.5 min-h-[44px] md:min-h-[34px] rounded-lg md:rounded-md border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap shrink-0 transition-colors';
export const inputCls =
  'w-full min-h-[44px] sm:min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-base sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-800';
export const textareaCls =
  'w-full min-h-[92px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-base sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-800 resize-y';
export const selectCls =
  'w-full min-h-[44px] sm:min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-base sm:text-sm text-slate-900 focus:border-blue-800';
