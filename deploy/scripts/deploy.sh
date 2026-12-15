#!/usr/bin/env bash
# Deploy one Git ref of Atlas to a release directory and switch to it atomically.
#
#   deploy/scripts/deploy.sh [git-ref]        (default: main)
#
# Layout (docs/deploy.md):
#   /var/www/atlas/releases/<timestamp>/   one checkout per deploy
#   /var/www/atlas/shared/backend.env      backend .env (secrets, not in Git)
#   /var/www/atlas/shared/frontend.env     build variables for frontend_client and frontend_admin
#   /var/www/atlas/shared/storage/         Laravel storage (logs, sessions, media)
#   /var/www/atlas/current -> releases/<timestamp>
set -euo pipefail

REF="${1:-main}"
APP_DIR="${ATLAS_DIR:-/var/www/atlas}"
REPO="${ATLAS_REPO:-https://github.com/dungtienbui/atlas.git}"
PHP_FPM_SERVICE="${PHP_FPM_SERVICE:-php8.3-fpm}"
KEEP_RELEASES="${KEEP_RELEASES:-5}"
BACKUP_SCRIPT="${BACKUP_SCRIPT:-$APP_DIR/bin/backup-mysql.sh}"

RELEASE="$APP_DIR/releases/$(date +%Y%m%d%H%M%S)"
SHARED="$APP_DIR/shared"

log() { printf '\n==> %s\n' "$*"; }

for f in "$SHARED/backend.env" "$SHARED/frontend.env"; do
  [[ -f "$f" ]] || { echo "Missing $f (see deploy/env/*.example)" >&2; exit 1; }
done

log "Checking out $REF into $RELEASE"
git clone --quiet --depth 1 --branch "$REF" "$REPO" "$RELEASE"

log "Linking shared .env and storage"
mkdir -p "$SHARED/storage"/{app/public,framework/{cache/data,sessions,views},logs}
rm -rf "$RELEASE/backend/storage"
ln -s "$SHARED/storage" "$RELEASE/backend/storage"
ln -s "$SHARED/backend.env" "$RELEASE/backend/.env"
cp "$SHARED/frontend.env" "$RELEASE/frontend_client/.env.production"
cp "$SHARED/frontend.env" "$RELEASE/frontend_admin/.env.production"

log "Installing backend dependencies"
(cd "$RELEASE/backend" && composer install --no-dev --no-interaction --prefer-dist --optimize-autoloader)

log "Building frontend apps (public site and CMS)"
for app in frontend_client frontend_admin; do
  (cd "$RELEASE/$app" && npm ci --no-audit --no-fund && npm run build)
done

if [[ -x "$BACKUP_SCRIPT" ]]; then
  log "Backing up MySQL before migrations"
  "$BACKUP_SCRIPT"
else
  echo "Warning: $BACKUP_SCRIPT not found; skipping pre-deploy backup." >&2
fi

log "Migrating and caching configuration"
(
  cd "$RELEASE/backend"
  php artisan migrate --force
  php artisan storage:link --force
  php artisan config:cache
  php artisan route:cache
  php artisan view:cache
)

log "Switching current -> $RELEASE"
ln -sfn "$RELEASE" "$APP_DIR/current.tmp"
mv -Tf "$APP_DIR/current.tmp" "$APP_DIR/current"
${RELOAD_CMD:-sudo systemctl reload "$PHP_FPM_SERVICE"}

log "Removing old releases (keeping $KEEP_RELEASES)"
find "$APP_DIR/releases" -mindepth 1 -maxdepth 1 -type d | sort -r | tail -n +"$((KEEP_RELEASES + 1))" | xargs -r rm -rf

log "Deployed $(git -C "$RELEASE" rev-parse --short HEAD) ($REF)"
