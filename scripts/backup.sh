#!/bin/sh
# Backup harian database dan folder uploads. Contoh cron:  0 2 * * * /opt/floknet-link/scripts/backup.sh
set -eu
cd "$(dirname "$0")/.."
mkdir -p backup
tgl=$(date +%Y%m%d)
docker compose exec -T db sh -c 'pg_dump -U "$POSTGRES_USER" "$POSTGRES_DB"' > "backup/db-$tgl.sql"
docker compose exec -T api tar -C /app -czf - uploads > "backup/uploads-$tgl.tgz"
# Simpan 14 hari terakhir.
find backup -type f -mtime +14 -delete
