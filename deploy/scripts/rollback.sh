#!/usr/bin/env bash
# Point `current` back to the previous release (docs/deploy.md, "Rollback").
# Code only: database migrations are not reverted. If the failed release ran a
# migration, restore the pre-deploy backup with restore-mysql.sh.
set -euo pipefail

APP_DIR="${ATLAS_DIR:-/var/www/atlas}"
PHP_FPM_SERVICE="${PHP_FPM_SERVICE:-php8.3-fpm}"

current="$(readlink -f "$APP_DIR/current")"
# Release directories are named by timestamp, so name order is deploy order.
previous="$(find "$APP_DIR/releases" -mindepth 1 -maxdepth 1 -type d | grep -v '\.failed$' | sort -r \
  | grep -vxF "$current" | awk -v cur="$current" '$0 < cur' | head -n 1 || true)"

[[ -n "$previous" ]] || { echo "No previous release to roll back to." >&2; exit 1; }

echo "Rolling back: $current -> $previous"
ln -sfn "$previous" "$APP_DIR/current.tmp"
mv -Tf "$APP_DIR/current.tmp" "$APP_DIR/current"
(cd "$APP_DIR/current/backend" && php artisan config:cache && php artisan route:cache)
${RELOAD_CMD:-sudo systemctl reload "$PHP_FPM_SERVICE"}
# Keep the failed release out of the next rollback.
mv "$current" "$current.failed"
echo "Done. Failed release kept at $current.failed"
