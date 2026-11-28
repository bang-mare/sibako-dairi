import assert from 'node:assert/strict';
import http from 'node:http';

// Tetapkan secret uji sebelum mengimpor server.ts agar inisialisasi modul lulus
process.env.SESSION_SECRET =
  process.env.SESSION_SECRET ||
  'sibako-dairi-test-session-secret-minimum-32-chars-2026';
process.env.NODE_ENV = 'test';

const { createApp } = await import('../server.js');
const { MemoryDbRepository } = await import('../server/db/memoryDriver.js');
const { hashPassword } = await import('../server/seed.js');

async function jsonRequest(
  baseUrl: string,
  method: string,
  urlPath: string,
  opts?: { token?: string; body?: unknown; rawBody?: string }
): Promise<{ status: number; json: any; text: string }> {
  const headers: Record<string, string> = {};
  if (opts?.token) headers['Authorization'] = `Bearer ${opts.token}`;
  let payload: string | undefined;
  if (opts?.rawBody !== undefined) {
    payload = opts.rawBody;
    headers['Content-Type'] = 'application/json';
  } else if (opts?.body !== undefined) {
    payload = JSON.stringify(opts.body);
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(`${baseUrl}${urlPath}`, {
    method,
    headers,
    body: payload,
  });
  const text = await res.text();
  let parsed: any = null;
  try {
    parsed = JSON.parse(text);
  } catch {
    parsed = null;
  }
  return { status: res.status, json: parsed, text };
}

async function main(): Promise<void> {
  const repo = new MemoryDbRepository();
  await repo.initialize();

  // Siapkan akun uji per peran: Admin BKPSDM, Admin OPD A, Admin OPD B, ASN 1, ASN 2
  const testPass = 'SandiUjiKuat#2026';
  const seedUsers = [
    {
      id: 'u-test-admin',
      email: 'admin.uji@dairikab.go.id',
      displayName: 'Admin BKPSDM Uji',
      role: 'admin' as const,
      opd: 'BKPSDM Kabupaten Dairi',
      nip: '',
    },
    {
      id: 'u-test-opd-a',
      email: 'opda.uji@dairikab.go.id',
      displayName: 'Admin OPD A',
      role: 'opd' as const,
      opd: 'Dinas Pendidikan',
      nip: '',
    },
    {
      id: 'u-test-opd-b',
      email: 'opdb.uji@dairikab.go.id',
      displayName: 'Admin OPD B',
      role: 'opd' as const,
      opd: 'Dinas Kesehatan',
      nip: '',
    },
    {
      id: 'u-test-asn-1',
      email: 'asn1.uji@dairikab.go.id',
      displayName: 'Pegawai ASN Satu',
      role: 'asn' as const,
      opd: 'Dinas Pendidikan',
      nip: '199001012015011001',
    },
    {
      id: 'u-test-asn-2',
      email: 'asn2.uji@dairikab.go.id',
      displayName: 'Pegawai ASN Dua',
      role: 'asn' as const,
      opd: 'Dinas Kesehatan',
      nip: '199102022016012002',
    },
  ];

  for (const u of seedUsers) {
    const { hash, salt } = hashPassword(testPass);
    await repo.createAkunWithCredential(u, {
      uid: u.id,
      email: u.email,
      passwordHash: hash,
      salt,
    });
  }

  // Pastikan kedua pegawai uji + OPD ada di repositori
  const adminCtx = { id: 'u-test-admin', role: 'admin' as const, opd: '', nip: '' };
  await repo.ensureOpdBatch(adminCtx, [
    { id: 'opd-uji-a', nama: 'Dinas Pendidikan', catatan: 'OPD Uji A' },
    { id: 'opd-uji-b', nama: 'Dinas Kesehatan', catatan: 'OPD Uji B' },
  ]);
  await repo.upsertItem(adminCtx, 'pegawai', {
    id: 'peg-uji-1',
    nama: 'Pegawai ASN Satu',
    nip: '199001012015011001',
    opd: 'Dinas Pendidikan',
    status: 'PNS',
    jabatan: 'Analis SDMA',
    pendidikan: 'S1',
    jpLalu: 20,
    demo: false,
  });
  await repo.upsertItem(adminCtx, 'pegawai', {
    id: 'peg-uji-2',
    nama: 'Pegawai ASN Dua',
    nip: '199102022016012002',
    opd: 'Dinas Kesehatan',
    status: 'PNS',
    jabatan: 'Perawat',
    pendidikan: 'S1',
    jpLalu: 16,
    demo: false,
  });
  await repo.upsertItem(adminCtx, 'profil', {
    id: 'prof-uji-b',
    pegawaiId: 'peg-uji-2',
    nama: 'Pegawai ASN Dua',
    nip: '199102022016012002',
    opd: 'Dinas Kesehatan',
    kebutuhan: 'Manajemen Pelayanan Kesehatan',
    jenis: 'Teknis',
    aspek: 'Pengetahuan',
    skorK: 2,
    skorKinerja: 2,
    level: 'Operasional',
    catatan: '',
    demo: false,
  });

  const { app } = await createApp({ repo, port: 0, withVite: false });
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  const addr = server.address();
  assert(addr && typeof addr === 'object', 'Server gagal mendengarkan port uji');
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  try {
    console.log('1. Menguji pendaftaran tertutup, validasi sandi & pencabutan sesi...');
    // Pendaftaran mandiri tertutup bila allowed_register_domains kosong
    const regClosed = await jsonRequest(baseUrl, 'POST', '/api/auth/register', {
      body: {
        email: 'baru@dairikab.go.id',
        password: 'pendek',
        displayName: 'Uji',
        role: 'asn',
      },
    });
    assert.equal(regClosed.status, 403, 'Pendaftaran mandiri harus tertutup ketika domain kosong');

    // Login masing-masing akun uji
    const loginAs = async (email: string): Promise<string> => {
      const res = await jsonRequest(baseUrl, 'POST', '/api/auth/login', {
        body: { email, password: testPass },
      });
      assert.equal(res.status, 200, `Login gagal untuk ${email}: ${res.text}`);
      assert.ok(res.json.token, 'Token sesi wajib dikembalikan');
      return res.json.token as string;
    };

    const adminToken = await loginAs('admin.uji@dairikab.go.id');
    const opdAToken = await loginAs('opda.uji@dairikab.go.id');
    const opdBToken = await loginAs('opdb.uji@dairikab.go.id');
    const asn1Token = await loginAs('asn1.uji@dairikab.go.id');
    const asn2Token = await loginAs('asn2.uji@dairikab.go.id');

    // Uji validasi kata sandi < 10 karakter saat buat akun oleh Admin
    const shortAcc = await jsonRequest(baseUrl, 'POST', '/api/admin/akun', {
      token: adminToken,
      body: {
        email: 'pendek@dairikab.go.id',
        password: '123456789',
        displayName: 'Sandi Pendek',
        role: 'asn',
      },
    });
    assert.equal(shortAcc.status, 400, 'Kata sandi < 10 karakter wajib ditolak');

    // Uji pencabutan sesi saat logout
    const tempToken = await loginAs('opdb.uji@dairikab.go.id');
    const logoutRes = await jsonRequest(baseUrl, 'POST', '/api/auth/logout', { token: tempToken });
    assert.equal(logoutRes.status, 200);
    const afterLogout = await jsonRequest(baseUrl, 'GET', '/api/data', { token: tempToken });
    assert.equal(afterLogout.status, 401, 'Token yang sudah logout wajib ditolak (401)');

    console.log('2. Menguji isolasi peran Admin OPD A vs Admin OPD B...');
    // Admin OPD A tidak dapat melihat pegawai OPD B lewat paginasi maupun akses langsung
    const opdAPegList = await jsonRequest(baseUrl, 'GET', '/api/pegawai?opd=Dinas%20Kesehatan', {
      token: opdAToken,
    });
    assert.equal(opdAPegList.status, 200);
    assert.ok(
      (opdAPegList.json.items as Array<{ opd: string }>).every((p) => p.opd === 'Dinas Pendidikan'),
      'Admin OPD A hanya boleh menerima pegawai OPD miliknya sendiri'
    );

    const opdAReadOpdBPeg = await jsonRequest(baseUrl, 'GET', '/api/col/pegawai/peg-uji-2', {
      token: opdAToken,
    });
    assert.equal(opdAReadOpdBPeg.status, 403, 'Admin OPD A dilarang membaca pegawai OPD B (403)');

    const opdAReadOpdBProfil = await jsonRequest(baseUrl, 'GET', '/api/col/profil/prof-uji-b', {
      token: opdAToken,
    });
    assert.equal(opdAReadOpdBProfil.status, 403, 'Admin OPD A dilarang membaca profil OPD B (403)');

    const opdADeleteOpdBPeg = await jsonRequest(baseUrl, 'DELETE', '/api/col/pegawai/peg-uji-2', {
      token: opdAToken,
    });
    assert.equal(opdADeleteOpdBPeg.status, 403, 'Admin OPD A dilarang menghapus pegawai OPD B (403)');

    console.log('3. Menguji isolasi peran Pegawai ASN...');
    // ASN 1 buat IDP milik sendiri
    const asn1CreateIdp = await jsonRequest(baseUrl, 'POST', '/api/col/idp', {
      token: asn1Token,
      body: {
        pegawaiId: 'peg-uji-1',
        kompetensi: 'Pelatihan Tata Kelola ASN',
        bentuk: 'Pengetahuan',
        jp: 20,
        triwulan: 'I',
        level: 'Teknis',
        keputusan: 'Disetujui', // mencoba memalsukan keputusan
        tautanBukti: 'https://drive.google.com/file/d/contoh123/view',
        keteranganBukti: 'Sertifikat resmi',
      },
    });
    assert.equal(asn1CreateIdp.status, 201, `ASN gagal membuat IDP sendiri: ${asn1CreateIdp.text}`);
    assert.equal(
      asn1CreateIdp.json.keputusan,
      'Belum',
      'ASN tidak boleh menetapkan status keputusan verifikasi sendiri saat membuat IDP'
    );
    const idp1Id = asn1CreateIdp.json.id as string;

    // ASN 1 tidak boleh mengubah kolom keputusan/catatanV
    const asn1TamperVerif = await jsonRequest(baseUrl, 'PUT', `/api/col/idp/${idp1Id}`, {
      token: asn1Token,
      body: { keputusan: 'Disetujui', catatanV: 'Disetujui sendiri' },
    });
    assert.equal(asn1TamperVerif.status, 403, 'ASN dilarang mengubah hasil verifikasi IDP');

    // ASN 2 tidak boleh membaca atau menghapus IDP milik ASN 1
    const asn2ReadIdp1 = await jsonRequest(baseUrl, 'GET', `/api/col/idp/${idp1Id}`, {
      token: asn2Token,
    });
    assert.equal(asn2ReadIdp1.status, 403, 'ASN lain dilarang membaca IDP pegawai lain');

    const asn2DelIdp1 = await jsonRequest(baseUrl, 'DELETE', `/api/col/idp/${idp1Id}`, {
      token: asn2Token,
    });
    assert.equal(asn2DelIdp1.status, 403, 'ASN lain dilarang menghapus IDP pegawai lain');

    // ASN dilarang membaca koleksi profil / opd
    const asnReadOpd = await jsonRequest(baseUrl, 'GET', '/api/col/opd', { token: asn1Token });
    assert.equal(asnReadOpd.status, 403, 'ASN tidak berwenang membaca daftar OPD');
    const asnReadProfil = await jsonRequest(baseUrl, 'GET', '/api/profil', { token: asn1Token });
    assert.equal(asnReadProfil.status, 403, 'ASN tidak berwenang membaca daftar profil kesenjangan');

    console.log('4. Menguji impor massal 500 baris pegawai, deduplikasi NIP & paginasi server...');
    // Buat 500 baris:
    // - 495 baris valid baru (NIP unik)
    // - 3 baris duplikat NIP (2 memperbarui peg-uji-1 & 1 baris valid sebelumnya, 1 duplikat ke-2 di batch)
    // - 2 baris tidak valid (NIP kosong, dan baris lain tidak punya nama)
    const batchRows: Array<Record<string, unknown>> = [];
    for (let i = 1; i <= 495; i++) {
      const nip = `19880101201001${String(i).padStart(4, '0')}`;
      batchRows.push({
        nama: `Pegawai Impor ${String(i).padStart(3, '0')}`,
        nip,
        opd: 'Dinas Pendidikan',
        status: i % 5 === 0 ? 'PPPK' : 'PNS',
        jabatan: 'Analis SDMA',
        pendidikan: 'S1',
        jpLalu: 20,
      });
    }
    // 2 duplikat dari NIP yang sudah ada di DB / batch
    batchRows.push({
      nama: 'Pegawai ASN Satu Diperbarui',
      nip: '199001012015011001',
      opd: 'Dinas Pendidikan',
      status: 'PNS',
      jabatan: 'Analis SDMA Madya',
      pendidikan: 'S2',
      jpLalu: 24,
    });
    batchRows.push({
      nama: 'Pegawai Impor 001 Revisi',
      nip: '198801012010010001',
      opd: 'Dinas Pendidikan',
      status: 'PNS',
      jabatan: 'Analis SDMA',
      pendidikan: 'S1',
      jpLalu: 22,
    });
    // 3 baris tidak valid (1 salah OPD untuk Admin OPD A, 1 NIP kosong, 1 nama kosong)
    batchRows.push({
      nama: 'Pegawai Lintas OPD',
      nip: '197701012005011099',
      opd: 'Dinas Kesehatan',
      status: 'PNS',
      jabatan: 'Dokter',
      pendidikan: 'S1',
      jpLalu: 20,
    });
    batchRows.push({
      nama: 'Tanpa NIP',
      nip: '',
      opd: 'Dinas Pendidikan',
      status: 'PNS',
      jabatan: 'Staf',
      pendidikan: 'S1',
      jpLalu: 10,
    });
    batchRows.push({
      nama: '',
      nip: '198901012012011888',
      opd: 'Dinas Pendidikan',
      status: 'PNS',
      jabatan: 'Staf',
      pendidikan: 'S1',
      jpLalu: 10,
    });
    assert.equal(batchRows.length, 500, 'Batch uji harus tepat 500 baris');

    const importRes = await jsonRequest(baseUrl, 'POST', '/api/import/pegawai', {
      token: opdAToken,
      body: { rows: batchRows },
    });
    assert.equal(importRes.status, 200, `Impor 500 baris gagal: ${importRes.text}`);
    assert.equal(importRes.json.inserted, 495, 'Harus menyisipkan 495 pegawai unik baru');
    assert.equal(importRes.json.updated, 2, 'Harus memperbarui 2 NIP duplikat tanpa menggandakan baris');
    assert.equal(importRes.json.skipped, 3, 'Harus melewati 3 baris tidak valid / lintas OPD');

    // Pastikan tidak ada duplikat NIP pada seluruh data
    const allPeg = await repo.listCollection(adminCtx, 'pegawai');
    const nipSet = new Set(allPeg.map((p) => String(p.nip)));
    assert.equal(nipSet.size, allPeg.length, 'Tidak boleh ada NIP ganda di basis data setelah impor');

    // Uji paginasi 50 baris/halaman & lookup ringan
    const page2 = await jsonRequest(baseUrl, 'GET', '/api/pegawai?page=2&pageSize=50', {
      token: opdAToken,
    });
    assert.equal(page2.status, 200);
    assert.equal(page2.json.items.length, 50, 'Halaman 2 paginasi pegawai harus berisi tepat 50 baris');
    assert.ok(page2.json.total >= 496, 'Total pegawai OPD A harus >= 496');

    const lookup = await jsonRequest(
      baseUrl,
      'GET',
      '/api/pegawai/lookup?search=198801012010010250&limit=10',
      { token: opdAToken }
    );
    assert.equal(lookup.status, 200);
    assert.ok(Array.isArray(lookup.json), 'Lookup pegawai harus mengembalikan array');
    assert.equal(lookup.json.length, 1);
    assert.equal(lookup.json[0].nip, '198801012010010250');

    console.log('5. Menguji lampiran maks. 1 MB & validasi tautan bukti Google Drive...');
    // Lampiran > 1 MB harus ditolak (400)
    const bigBase64 = Buffer.alloc(1024 * 1024 + 64, 65).toString('base64');
    const bigUpload = await jsonRequest(baseUrl, 'POST', `/api/attachments/idp/${idp1Id}`, {
      token: asn1Token,
      body: {
        fileName: 'berkas-besar.pdf',
        mimeType: 'application/pdf',
        base64Data: bigBase64,
      },
    });
    assert.equal(bigUpload.status, 400, 'Unggahan berkas melebihi 1 MB wajib ditolak (400)');

    // URL berbahaya javascript: / data: harus ditolak
    const badLink = await jsonRequest(baseUrl, 'POST', `/api/attachments/idp/${idp1Id}/link`, {
      token: asn1Token,
      body: {
        tautanBukti: 'javascript:alert(1)',
        keterangan: 'Berbahaya',
      },
    });
    assert.equal(badLink.status, 400, 'Skema URL javascript: wajib ditolak (400)');

    // Tautan Google Drive HTTPS valid diterima (201)
    const goodLink = await jsonRequest(baseUrl, 'POST', `/api/attachments/idp/${idp1Id}/link`, {
      token: asn1Token,
      body: {
        tautanBukti: 'https://drive.google.com/drive/folders/1AbCdEfGhIjK',
        keterangan: 'Folder sertifikat triwulan I',
      },
    });
    assert.equal(goodLink.status, 201, `Tautan bukti valid harus tersimpan (201): ${goodLink.text}`);
    assert.equal(goodLink.json.tautanBukti, 'https://drive.google.com/drive/folders/1AbCdEfGhIjK');

    // Admin OPD B tidak boleh menghapus data yang dibuat oleh Admin BKPSDM di OPD A
    const opdBCheck = await jsonRequest(baseUrl, 'GET', '/api/pegawai/lookup?search=198801012010010250', {
      token: opdBToken,
    });
    assert.equal(opdBCheck.status, 200);
    assert.ok(Array.isArray(opdBCheck.json), 'Lookup Admin OPD B harus mengembalikan array');
    assert.equal(opdBCheck.json.length, 0, 'Lookup Admin OPD B tidak boleh melihat pegawai OPD A');

    console.log('6. Menguji endpoint kesehatan publik /api/health...');
    const healthRes = await jsonRequest(baseUrl, 'GET', '/api/health');
    assert.equal(healthRes.status, 200, `GET /api/health harus mengembalikan 200: ${healthRes.text}`);
    assert.equal(healthRes.json.ok, true);

    console.log('7. Menguji pembuatan akun dengan sandi sementara & gerbang wajib ganti kata sandi...');
    const createTempAcc = await jsonRequest(baseUrl, 'POST', '/api/admin/akun', {
      token: adminToken,
      body: {
        email: 'sementara.uji@dairikab.go.id',
        displayName: 'Pengguna Sandi Sementara',
        role: 'opd',
        opd: 'Dinas Pendidikan',
      },
    });
    assert.equal(createTempAcc.status, 201, `Gagal buat akun sandi sementara: ${createTempAcc.text}`);
    assert.equal(createTempAcc.json.mustChangePassword, true);
    assert.equal(typeof createTempAcc.json.tempPassword, 'string');
    assert.ok(createTempAcc.json.tempPassword.length >= 12, 'Sandi sementara minimal 12 karakter');
    const createdUserId = createTempAcc.json.id as string;
    const initialTempPass = createTempAcc.json.tempPassword as string;

    const tempLogin = await jsonRequest(baseUrl, 'POST', '/api/auth/login', {
      body: { email: 'sementara.uji@dairikab.go.id', password: initialTempPass },
    });
    assert.equal(tempLogin.status, 200, `Login sementara gagal: ${tempLogin.text}`);
    assert.equal(tempLogin.json.user.mustChangePassword, true);
    const tempUserToken = tempLogin.json.token as string;

    const blockedDataRes = await jsonRequest(baseUrl, 'GET', '/api/data', { token: tempUserToken });
    assert.equal(blockedDataRes.status, 403, 'Akses /api/data wajib diblokir sebelum ganti sandi');
    assert.equal(blockedDataRes.json.code, 'MUST_CHANGE_PASSWORD');

    const newPersonalPass = 'SandiBaruKuat#2026';
    const changePassRes = await jsonRequest(baseUrl, 'POST', '/api/auth/change-password', {
      token: tempUserToken,
      body: { currentPassword: initialTempPass, newPassword: newPersonalPass },
    });
    assert.equal(changePassRes.status, 200, `Gagal ganti sandi: ${changePassRes.text}`);
    assert.equal(changePassRes.json.user.mustChangePassword, false);

    const unlockedDataRes = await jsonRequest(baseUrl, 'GET', '/api/data', { token: tempUserToken });
    assert.equal(unlockedDataRes.status, 200, 'Setelah ganti sandi, /api/data harus dapat diakses');

    console.log('8. Menguji atur ulang kata sandi oleh Admin & pencabutan sesi aktif target...');
    const resetRes = await jsonRequest(
      baseUrl,
      'POST',
      `/api/admin/akun/${createdUserId}/reset-password`,
      { token: adminToken }
    );
    assert.equal(resetRes.status, 200, `Gagal reset sandi: ${resetRes.text}`);
    assert.equal(resetRes.json.user.mustChangePassword, true);
    assert.ok(
      typeof resetRes.json.tempPassword === 'string' && resetRes.json.tempPassword.length >= 12
    );

    const oldTokenAfterReset = await jsonRequest(baseUrl, 'GET', '/api/auth/me', {
      token: tempUserToken,
    });
    assert.equal(oldTokenAfterReset.status, 401, 'Sesi lama target harus dicabut setelah reset sandi (401)');

    console.log('9. Menguji impor massal akun Pegawai ASN berdasarkan NIP...');
    const importAkunRes = await jsonRequest(baseUrl, 'POST', '/api/admin/akun/import', {
      token: adminToken,
      body: {
        rows: [
          { nip: '198801012010010002', email: 'asn.impor2@dairikab.go.id' }, // valid dari batch pegawai
          { nip: '199001012015011001', email: 'asn1.ganda@dairikab.go.id' }, // sudah punya akun ASN -> skip
          { nip: '999999999999999999', email: 'tidakada@dairikab.go.id' }, // NIP tidak ada -> skip
        ],
      },
    });
    assert.equal(importAkunRes.status, 200, `Impor akun ASN gagal: ${importAkunRes.text}`);
    assert.equal(importAkunRes.json.inserted, 1);
    assert.equal(importAkunRes.json.skipped, 2);
    assert.equal(importAkunRes.json.createdAccounts.length, 1);
    assert.equal(importAkunRes.json.createdAccounts[0].nip, '198801012010010002');
    assert.ok(importAkunRes.json.createdAccounts[0].tempPassword.length >= 12);

    console.log('10. Menguji cadangan/pemulihan data & notifikasi email opsional...');
    const exportBakRes = await jsonRequest(baseUrl, 'POST', '/api/admin/backup/export', {
      token: adminToken,
      body: { format: 'json', fileName: 'sibako-uji.json' },
    });
    assert.equal(exportBakRes.status, 200, `Ekspor cadangan gagal: ${exportBakRes.text}`);
    assert.ok(exportBakRes.json.collections && Array.isArray(exportBakRes.json.collections.pegawai));

    const historyRes = await jsonRequest(baseUrl, 'GET', '/api/admin/backups', { token: adminToken });
    assert.equal(historyRes.status, 200);
    assert.ok(historyRes.json.history.length >= 1, 'Riwayat cadangan harus tercatat');

    const restoreRes = await jsonRequest(baseUrl, 'POST', '/api/admin/backup/restore', {
      token: adminToken,
      body: { data: { collections: exportBakRes.json.collections }, fileName: 'sibako-uji.json' },
    });
    assert.equal(restoreRes.status, 200, `Pemulihan cadangan gagal: ${restoreRes.text}`);
    assert.ok(restoreRes.json.totalRows > 0);

    // Pastikan akun admin masih dapat mengakses data setelah restore
    const adminAfterRestore = await jsonRequest(baseUrl, 'GET', '/api/auth/me', { token: adminToken });
    assert.equal(adminAfterRestore.status, 200);

    const emailSendRes = await jsonRequest(baseUrl, 'POST', '/api/notifications/send-email', {
      token: adminToken,
    });
    assert.equal(emailSendRes.status, 200);
    assert.equal(emailSendRes.json.sent, false);
    assert.equal(emailSendRes.json.mode, 'in-app-only');

    console.log('11. Menguji pembatasan laju login (5 percobaan gagal -> HTTP 429)...');
    for (let i = 0; i < 5; i++) {
      const fail = await jsonRequest(baseUrl, 'POST', '/api/auth/login', {
        body: { email: 'ratelimit.uji@dairikab.go.id', password: 'SalahPassword123' },
      });
      assert.equal(fail.status, 401);
    }
    const rateLimited = await jsonRequest(baseUrl, 'POST', '/api/auth/login', {
      body: { email: 'ratelimit.uji@dairikab.go.id', password: 'SalahPassword123' },
    });
    assert.equal(rateLimited.status, 429, 'Percobaan ke-6 gagal login harus mengembalikan 429');

    console.log('[SEMUA PENGUJIAN OTOMATIS RBAC, KEAMANAN AKUN, CADANGAN & NOTIFIKASI LULUS]');
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
}

main().catch((err) => {
  console.error('[GALAT PENGUJIAN]', err);
  process.exit(1);
});
