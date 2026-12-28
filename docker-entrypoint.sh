#!/bin/sh
set -u

attempt=1
max_attempts=30
echo "Menjalankan migrasi database..."
until node backend/database/migrate.mjs; do
  if [ "$attempt" -ge "$max_attempts" ]; then
    echo "Migrasi database gagal setelah $max_attempts percobaan." >&2
    exit 1
  fi
  echo "Database belum siap, mencoba lagi ($attempt/$max_attempts)..." >&2
  attempt=$((attempt + 1))
  sleep 2
done

exec node server.js
