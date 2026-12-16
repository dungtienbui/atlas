#!/bin/sh
# Container entrypoint on Render. The free plan has no pre-deploy command and
# no shell, so migrations run here on every start (already-run ones are skipped).
set -e

php artisan storage:link --force >/dev/null 2>&1 || true
php artisan config:cache
php artisan route:cache
php artisan view:cache
php artisan migrate --force

# Region + Category reference data (production skips the local content seeders).
# Set RUN_SEED=true for the first deploy only, then remove it.
if [ "${RUN_SEED:-false}" = "true" ]; then
  php artisan db:seed --force
fi

exec apache2-foreground
