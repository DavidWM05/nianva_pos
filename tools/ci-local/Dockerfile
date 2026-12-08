# Las versiones de Node y pnpm salen de ci.yml y frontend/package.json.
FROM node:22.20.0-bookworm AS node-ci
RUN npm install --global pnpm@11.5.3
ENV PNPM_CONFIG_STORE_DIR=/pnpm-store

# PHP 8.3 y extensiones de los jobs Backend y Concurrencia.
FROM composer:2.9.5 AS composer-bin
FROM php:8.3.30-cli-bookworm AS php-ci
RUN apt-get update && apt-get install -y --no-install-recommends git unzip libicu-dev libonig-dev libzip-dev \
    && docker-php-ext-install bcmath intl mbstring pdo_mysql zip \
    && rm -rf /var/lib/apt/lists/*
# El PHP CLI de CI permite consumir la memoria disponible para PHPUnit.
RUN printf '%s\n' 'memory_limit=-1' > "$PHP_INI_DIR/conf.d/ci-cli.ini"
COPY --from=composer-bin /usr/bin/composer /usr/local/bin/composer

# Playwright se fija a la versión del lockfile, como en los workflows.
FROM mcr.microsoft.com/playwright:v1.64.1-noble AS playwright-ci
COPY --from=node-ci /usr/local/ /opt/node/
ENV PATH=/opt/node/bin:$PATH
ENV PNPM_CONFIG_STORE_DIR=/pnpm-store
RUN apt-get update && apt-get install -y --no-install-recommends git \
    && rm -rf /var/lib/apt/lists/*

# Solo el E2E de POS local añade PHP al entorno navegador.
FROM playwright-ci AS playwright-php-ci
RUN apt-get update && apt-get install -y --no-install-recommends \
    php8.3-cli php8.3-sqlite3 php8.3-bcmath php8.3-intl php8.3-mbstring php8.3-xml php8.3-zip unzip \
    && rm -rf /var/lib/apt/lists/*
COPY --from=composer-bin /usr/bin/composer /usr/local/bin/composer
