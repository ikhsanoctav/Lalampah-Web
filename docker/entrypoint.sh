#!/bin/sh
set -e

echo "==> Starting Lalampah Transit Container Initialization..."

# Clear stale host cache files
rm -f /var/www/html/bootstrap/cache/*.php

# Ensure storage directories exist
mkdir -p /var/www/html/storage/app/public \
         /var/www/html/storage/framework/cache/data \
         /var/www/html/storage/framework/sessions \
         /var/www/html/storage/framework/views \
         /var/www/html/storage/logs \
         /var/www/html/bootstrap/cache

# Wait for database if DB_HOST is set
if [ -n "$DB_HOST" ]; then
    echo "==> Waiting for database connection at $DB_HOST:${DB_PORT:-5432}..."
    until pg_isready -h "$DB_HOST" -p "${DB_PORT:-5432}" -U "${DB_USERNAME:-lalampah}" > /dev/null 2>&1; do
        echo "Database is unavailable - sleeping 2 seconds..."
        sleep 2
    done
    echo "==> Database connection established!"
fi

# Ensure APP_KEY exists
if [ -z "$APP_KEY" ]; then
    echo "==> Generating Application Key..."
    php artisan key:generate --force
fi

# Run database migrations
echo "==> Running Database Migrations..."
php artisan migrate --force

# Run database seeds if requested or first run
if [ "$RUN_SEEDERS" = "true" ] || [ ! -f /var/www/html/storage/installed ]; then
    echo "==> Running Database Seeders..."
    php artisan db:seed --force || true
    touch /var/www/html/storage/installed
fi

# Link storage
echo "==> Creating storage symlink..."
php artisan storage:link --force || true

# Clear any residual bootstrap cache files
rm -f /var/www/html/bootstrap/cache/*.php

# Fix storage permissions
chown -R www-data:www-data /var/www/html/storage /var/www/html/bootstrap/cache
chmod -R 775 /var/www/html/storage /var/www/html/bootstrap/cache

echo "==> Lalampah Transit Application is ready! Starting web server..."
exec "$@"

