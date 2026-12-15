#!/usr/bin/env bash
# Restore an Atlas database backup made by backup-mysql.sh (docs/deploy.md).
#
#   deploy/scripts/restore-mysql.sh /var/backups/atlas/atlas-db-<stamp>.sql.gz [database]
#
# Restoring into the live database replaces its tables. To test a backup, pass
# another database name (e.g. atlas_restore_test); it is created if missing.
set -euo pipefail

FILE="${1:?Usage: restore-mysql.sh <backup.sql.gz> [database]}"
DB_NAME="${2:-${DB_NAME:-atlas}}"
MYSQL_DEFAULTS="${MYSQL_DEFAULTS:-$HOME/.my.cnf}"

[[ -f "$FILE" ]] || { echo "No such file: $FILE" >&2; exit 1; }
gzip -t "$FILE"

if [[ "${FORCE:-}" != "1" ]]; then
  read -r -p "Restore $FILE into database '$DB_NAME'? Type the database name to confirm: " answer
  [[ "$answer" == "$DB_NAME" ]] || { echo "Aborted." >&2; exit 1; }
fi

mysql --defaults-extra-file="$MYSQL_DEFAULTS" -e \
  "CREATE DATABASE IF NOT EXISTS \`$DB_NAME\` CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci"
gunzip -c "$FILE" | mysql --defaults-extra-file="$MYSQL_DEFAULTS" "$DB_NAME"

echo "Restored into '$DB_NAME'. Row counts:"
tables="$(mysql --defaults-extra-file="$MYSQL_DEFAULTS" -N -e \
  "SELECT table_name FROM information_schema.tables WHERE table_schema = '$DB_NAME' ORDER BY table_name")"
for t in $tables; do
  printf '%-24s %s\n' "$t" "$(mysql --defaults-extra-file="$MYSQL_DEFAULTS" -N -e "SELECT COUNT(*) FROM \`$DB_NAME\`.\`$t\`")"
done
