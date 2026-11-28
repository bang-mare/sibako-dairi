#!/usr/bin/env bash
# ==============================================================================
# SIBAKO DAIRI — Skrip Pencadangan (Backup) Basis Data PostgreSQL 14+
# Menghasilkan arsip format kustom pg_dump (.dump) yang portabel antara
# Supabase PostgreSQL dan server PostgreSQL mandiri Diskominfo Kabupaten Dairi.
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

if [[ -z "${DATABASE_URL:-}" ]]; then
  echo "[GALAT] Variabel DATABASE_URL belum diatur (periksa .env atau environment)." >&2
  exit 1
fi

if ! command -v pg_dump >/dev/null 2>&1; then
  echo "[GALAT] Perintah pg_dump tidak ditemukan. Pasang paket postgresql-client terlebih dahulu." >&2
  exit 1
fi

BACKUP_DIR="${1:-$ROOT_DIR/backups}"
mkdir -p "$BACKUP_DIR"

TIMESTAMP="$(date +%Y%m%d_%H%M%S)"
OUT_FILE="$BACKUP_DIR/sibako_dairi_${TIMESTAMP}.dump"

echo "[mulai] Mencadangkan basis data ke $OUT_FILE ..."
pg_dump \
  --format=custom \
  --no-owner \
  --no-acl \
  --verbose \
  --file="$OUT_FILE" \
  "$DATABASE_URL"

if [[ ! -s "$OUT_FILE" ]]; then
  echo "[GALAT] Berkas cadangan kosong atau gagal dibuat: $OUT_FILE" >&2
  exit 1
fi

SIZE_BYTES="$(wc -c < "$OUT_FILE" | tr -d ' ')"
echo "[sukses] Cadangan selesai: $OUT_FILE (${SIZE_BYTES} byte)."
