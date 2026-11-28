import type { ConfItem, EmailConfigStatus, KlarItem, TugasItem } from '../src/types/simKompetensi.js';
import { computeJadwalMundur, formatTanggalId } from '../src/utils/calculations.js';

function escapeHtml(text: string): string {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function parseEmailRecipients(raw: string | undefined): string[] {
  if (!raw) return [];
  return Array.from(
    new Set(
      raw
        .split(/[\s,;]+/)
        .map((e) => e.trim().toLowerCase())
        .filter((e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e))
    )
  ).slice(0, 30);
}

export function getEmailConfigStatus(conf?: ConfItem | null): EmailConfigStatus {
  const providerRaw = (process.env.EMAIL_PROVIDER || '').trim().toLowerCase();
  const provider: EmailConfigStatus['provider'] =
    providerRaw === 'resend' || providerRaw === 'brevo' ? providerRaw : 'none';
  const apiKey = (process.env.EMAIL_API_KEY || '').trim();
  const fromEmail = (process.env.EMAIL_FROM || '').trim();
  const recipients = parseEmailRecipients(conf?.notifEmailPenerima);
  const fromConfigured = Boolean(fromEmail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fromEmail));
  const recipientsConfigured = recipients.length > 0;
  return {
    configured: provider !== 'none' && Boolean(apiKey) && fromConfigured,
    provider,
    fromConfigured,
    recipientsConfigured,
  };
}

export async function sendAlertSummaryEmail(params: {
  conf: ConfItem;
  tugas: TugasItem[];
  klar: KlarItem[];
}): Promise<{
  sent: boolean;
  mode: 'email' | 'in-app-only';
  provider: EmailConfigStatus['provider'];
  recipients: number;
  overdueCount: number;
  openKlarCount: number;
  message: string;
}> {
  const { conf, tugas, klar } = params;
  const status = getEmailConfigStatus(conf);
  const recipients = parseEmailRecipients(conf.notifEmailPenerima);
  const jadwal = computeJadwalMundur(tugas, conf);
  const overdueRows = jadwal.rows.filter((r) => r.terlambat);
  const openKlarRows = klar.filter((k) => k.status !== 'Selesai');

  if (!status.configured) {
    return {
      sent: false,
      mode: 'in-app-only',
      provider: status.provider,
      recipients: recipients.length,
      overdueCount: overdueRows.length,
      openKlarCount: openKlarRows.length,
      message:
        'Pengirim email (EMAIL_PROVIDER, EMAIL_API_KEY, EMAIL_FROM) belum dikonfigurasi di server. Aplikasi tetap menampilkan notifikasi di dalam bilah Notifikasi.',
    };
  }

  if (recipients.length === 0) {
    return {
      sent: false,
      mode: 'in-app-only',
      provider: status.provider,
      recipients: 0,
      overdueCount: overdueRows.length,
      openKlarCount: openKlarRows.length,
      message:
        'Belum ada alamat email penerima yang valid pada Pengaturan. Notifikasi tetap tersedia di dalam aplikasi.',
    };
  }

  if (overdueRows.length === 0 && openKlarRows.length === 0) {
    return {
      sent: false,
      mode: status.configured ? 'email' : 'in-app-only',
      provider: status.provider,
      recipients: recipients.length,
      overdueCount: 0,
      openKlarCount: 0,
      message: 'Tidak ada tahapan jadwal terlambat maupun klarifikasi OPD terbuka untuk dikirim.',
    };
  }

  const subject = `[SIBAKO Dairi] Peringatan: ${overdueRows.length} Tahapan Terlambat & ${openKlarRows.length} Klarifikasi Terbuka`;
  const overdueListHtml =
    overdueRows.length > 0
      ? `<ul>${overdueRows
          .slice(0, 15)
          .map(
            (r) =>
              `<li><strong>Langkah ${r.urut}: ${escapeHtml(r.nama)}</strong> — target selesai ${escapeHtml(
                formatTanggalId(r.sel)
              )}, status saat ini: ${escapeHtml(r.status)}</li>`
          )
          .join('')}</ul>`
      : '<p>Tidak ada tahapan jadwal kerja mundur yang terlambat.</p>';

  const klarListHtml =
    openKlarRows.length > 0
      ? `<ul>${openKlarRows
          .slice(0, 15)
          .map(
            (k) =>
              `<li><strong>${escapeHtml(k.opd)}</strong> — ${escapeHtml(k.kebutuhan)} (${escapeHtml(
                k.tanggal || '-'
              )}): ${escapeHtml(k.temuan || 'Perlu tindak lanjut')}</li>`
          )
          .join('')}</ul>`
      : '<p>Tidak ada catatan klarifikasi OPD yang terbuka.</p>';

  const html = `
    <div style="font-family: Arial, sans-serif; color: #0f172a; line-height: 1.5;">
      <h2 style="color: #1e3a8a; margin-bottom: 4px;">SIBAKO Kabupaten Dairi</h2>
      <p style="margin-top: 0; color: #475569; font-size: 13px;">Ringkasan Notifikasi Pengendalian Penyusunan HCDP &amp; IDP</p>
      <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 16px 0;" />
      <h3 style="color: #9f1239; font-size: 15px;">1. Tahapan Jadwal Kerja Mundur Terlambat (${overdueRows.length})</h3>
      ${overdueListHtml}
      <h3 style="color: #92400e; font-size: 15px; margin-top: 18px;">2. Klarifikasi OPD Masih Terbuka (${openKlarRows.length})</h3>
      ${klarListHtml}
      <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 16px 0;" />
      <p style="font-size: 12px; color: #64748b;">Dikirim otomatis dari SIBAKO BKPSDM Kabupaten Dairi.</p>
    </div>
  `;

  const apiKey = (process.env.EMAIL_API_KEY || '').trim();
  const fromEmail = (process.env.EMAIL_FROM || '').trim();

  if (status.provider === 'resend') {
    const resp = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: `SIBAKO Dairi <${fromEmail}>`,
        to: recipients,
        subject,
        html,
      }),
    });
    if (!resp.ok) {
      const errText = await resp.text().catch(() => '');
      throw new Error(`Pengiriman email via Resend gagal (${resp.status}): ${errText.slice(0, 200)}`);
    }
  } else if (status.provider === 'brevo') {
    const resp = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'api-key': apiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        sender: { name: 'SIBAKO Dairi', email: fromEmail },
        to: recipients.map((email) => ({ email })),
        subject,
        htmlContent: html,
      }),
    });
    if (!resp.ok) {
      const errText = await resp.text().catch(() => '');
      throw new Error(`Pengiriman email via Brevo gagal (${resp.status}): ${errText.slice(0, 200)}`);
    }
  }

  return {
    sent: true,
    mode: 'email',
    provider: status.provider,
    recipients: recipients.length,
    overdueCount: overdueRows.length,
    openKlarCount: openKlarRows.length,
    message: `Ringkasan notifikasi berhasil dikirim ke ${recipients.length} alamat email via ${status.provider.toUpperCase()}.`,
  };
}
