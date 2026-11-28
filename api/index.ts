import { createApp } from '../server/app.js';

/**
 * Entry point Vercel Function. Semua permintaan /api/* diarahkan ke sini oleh vercel.json
 * (path asli dipertahankan, sehingga rute Express seperti /api/auth/login tetap cocok).
 */
const app = createApp();

export default app;
