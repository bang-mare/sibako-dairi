#!/usr/bin/env bash
# ==============================================================================
# SIBAKO DAIRI — Skrip Pemulihan (Restore) Basis Data PostgreSQL 14+
# Memulihkan arsip cadangan (.dump) ke basis data tujuan (Supabase maupun
# server PostgreSQL 14+ Diskominfo Kabupaten Dairi).
# ==============================================================================
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ENV_FILE="${ENV_FILE:-$ROOT_DIR/.env}"

if [[ -f "$ENV_FILE" ]]; then
  set -a
  # shellcheck disable=SC1090
  source "$ENV_FILE"
  set +a
fi

DUMP_FILE="${1:-}"
FORCE_FLAG="${2:-}"

if [[ -z "$DUMP_FILE" ]]; then
  echo "Penggunaan: bash scripts/restore.sh <path/ke/berkas.dump> [--yes]" >&2
  exit 1
fi

if [[ ! -f "$DUMP_FILE" || ! -s "$DUMP_FILE" ]]; then
  echo "[GALAT] Berkas cadangan tidak ditemukan atau kosong: $DUMP_FILE" >&2
  exit 1
fi

if [[ -z "${DATABASE_URL:-}" ]]; then
  echo "[GALAT] Variabel DATABASE_URL belum diatur (periksa .env atau environment)." >&2
  exit 1
fi

if ! command -v pg_restore >/dev/null 2>&1; then
  echo "[GALAT] Perintah pg_restore tidak ditemukan. Pasang paket postgresql-client terlebih dahulu." >&2
  exit 1
fi

if [[ "$FORCE_FLAG" != "--yes" ]]; then
  echo "PERINGATAN: Pemulihan akan menimpa objek skema & isi tabel pada basis data tujuan!"
  read -r -p "Ketik 'PULIHKAN' untuk melanjutkan: " KONFIRMASI
  if [[ "$KONFIRMASI" != "PULIHKAN" ]]; then
    echo "[dibatalkan] Pemulihan dibatalkan oleh pengguna."
    exit 0
  fi
fi

echo "[mulai] Memulihkan $DUMP_FILE ke basis data tujuan ..."
pg_restore \
  --clean \
  --if-exists \
  --no-owner \
  --no-acl \
  --single-transaction \
  --dbname="$DATABASE_URL" \
  "$DUMP_FILE"

echo "[sukses] Pemulihan selesai. Jalankan 'npm run db:verify' untuk memverifikasi integritas data."
