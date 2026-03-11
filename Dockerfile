# Avangard — Универсальный Dockerfile для бэкенд-сервисов
# Использует Bun runtime, поддерживает монорепозиторий.
#
# Аргумент SERVICE определяет, какой сервис запускать.
# Пример: docker build --build-arg SERVICE=auth-service .
#
# Все сервисы запускаются командой: bun run --watch src/index.ts
# в dev-режиме для hot-reload внутри контейнера.

FROM oven/bun:1.3-alpine

ARG SERVICE

WORKDIR /app

# Копируем конфигурацию монорепозитория
COPY package.json bun.lock ./
COPY .env .env

# Копируем общие пакеты (db, types)
COPY packages/ packages/

# Копируем целевой сервис
COPY apps/${SERVICE}/ apps/${SERVICE}/

# Устанавливаем зависимости
RUN bun install

# При необходимости генерируем Drizzle-клиент
RUN if [ -d "packages/db/drizzle" ]; then cd packages/db && bun run generate 2>/dev/null || true; fi

WORKDIR /app/apps/${SERVICE}

# Запускаем сервис в watch-режиме
CMD ["bun", "run", "--watch", "src/index.ts"]
