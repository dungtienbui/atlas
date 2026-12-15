#!/usr/bin/env bash
# Daily backup of the Atlas MySQL database and uploaded media (docs/deploy.md).
# Credentials come from the MySQL option file (default ~/.my.cnf, mode 600),
# never from this script or Git.
set -euo pipefail

DB_NAME="${DB_NAME:-atlas}"
BACKUP_DIR="${BACKUP_DIR:-/var/backups/atlas}"
MEDIA_DIR="${MEDIA_DIR:-/var/www/atlas/shared/storage/app/public}"
KEEP_DAYS="${KEEP_DAYS:-14}"
MYSQL_DEFAULTS="${MYSQL_DEFAULTS:-$HOME/.my.cnf}"

stamp="$(date +%Y%m%d-%H%M%S)"
umask 077
mkdir -p "$BACKUP_DIR"

db_file="$BACKUP_DIR/atlas-db-$stamp.sql.gz"
mysqldump --defaults-extra-file="$MYSQL_DEFAULTS" \
  --single-transaction --quick --routines --triggers --no-tablespaces \
  --default-character-set=utf8mb4 "$DB_NAME" | gzip -9 > "$db_file.part"
gzip -t "$db_file.part"
mv "$db_file.part" "$db_file"

if [[ -d "$MEDIA_DIR" ]]; then
  tar -czf "$BACKUP_DIR/atlas-media-$stamp.tar.gz" -C "$MEDIA_DIR" .
fi

find "$BACKUP_DIR" -maxdepth 1 -name 'atlas-*' -type f -mtime +"$KEEP_DAYS" -delete

# Optional off-site copy: set OFFSITE_CMD, e.g. "rclone copy /var/backups/atlas remote:atlas-backups".
if [[ -n "${OFFSITE_CMD:-}" ]]; then
  eval "$OFFSITE_CMD"
fi

echo "Backup written: $db_file"
