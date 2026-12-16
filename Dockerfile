# ===================================================
# Stage 1: Build Frontend Assets (Vite + React)
# ===================================================
FROM node:20-alpine AS frontend-builder
WORKDIR /app

COPY package*.json ./
RUN npm ci --legacy-peer-deps

COPY resources ./resources
COPY vite.config.js postcss.config.js tailwind.config.js ./
RUN mkdir -p public && npm run build

# ===================================================
# Stage 2: Install PHP Composer Dependencies
# ===================================================
FROM composer:2 AS composer-builder
WORKDIR /app

COPY composer*.json ./
COPY app ./app
COPY database ./database
RUN composer install --no-dev --no-interaction --prefer-dist --optimize-autoloader --no-scripts

# ===================================================
# Stage 3: Final Production Runtime (PHP-FPM + Nginx)
# ===================================================
FROM php:8.4-fpm-alpine

# Set working directory
WORKDIR /var/www/html

# Install system dependencies & PostgreSQL client
RUN apk add --no-cache \
    bash \
    curl \
    nginx \
    supervisor \
    postgresql-client

# Install PHP extensions using precompiled extension installer
ADD --chmod=0755 https://github.com/mlocati/docker-php-extension-installer/releases/latest/download/install-php-extensions /usr/local/bin/
RUN install-php-extensions \
    pdo_pgsql \
    pgsql \
    mbstring \
    exif \
    pcntl \
    bcmath \
    gd \
    intl \
    zip \
    opcache

# Configure Nginx & Supervisor
RUN mkdir -p /run/nginx /var/log/supervisor /etc/supervisor/conf.d
COPY docker/nginx.conf /etc/nginx/nginx.conf
COPY docker/supervisord.conf /etc/supervisor/conf.d/supervisord.conf
COPY docker/php.ini /usr/local/etc/php/conf.d/99-lalampah.ini

# Copy project source code
COPY . /var/www/html

# Copy vendor from composer builder
COPY --from=composer-builder /app/vendor /var/www/html/vendor

# Copy compiled frontend assets from frontend builder
COPY --from=frontend-builder /app/public/build /var/www/html/public/build

# Copy and setup entrypoint script
COPY docker/entrypoint.sh /usr/local/bin/entrypoint.sh
RUN chmod +x /usr/local/bin/entrypoint.sh

# Ensure storage & bootstrap permissions
RUN chown -R www-data:www-data /var/www/html \
    && chmod -R 775 /var/www/html/storage /var/www/html/bootstrap/cache

# Expose HTTP port
EXPOSE 80

ENTRYPOINT ["/usr/local/bin/entrypoint.sh"]
CMD ["supervisord", "-c", "/etc/supervisor/conf.d/supervisord.conf"]
