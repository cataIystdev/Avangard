# Установка и настройка

## Требования

- **Bun** >= 1.2 ([bun.sh](https://bun.sh))
- **Docker** и **Docker Compose** v2 ([docker.com](https://docker.com))
- **Git**

## Шаги установки

### 1. Клонирование репозитория

```bash
git clone <url-репозитория>
cd avangard
```

### 2. Настройка переменных окружения

```bash
cp .env.example .env
```

Отредактируйте `.env` при необходимости (по умолчанию все значения подходят для локальной разработки).

### 3. Запуск инфраструктуры

```bash
docker compose up -d
```

Это поднимет PostgreSQL (порт 5432) и Redis (порт 6379).

Проверка:

```bash
docker compose ps
```

### 4. Установка зависимостей

```bash
bun install
```

### 5. Генерация и применение миграций

```bash
bun run db:generate
bun run db:migrate
```

### 6. Запуск сервисов

В отдельных терминалах:

```bash
# Auth Service (порт 3001)
bun run dev:auth

# API Gateway (порт 3000)
bun run dev:gateway
```

Или оба сразу (параллельно):

```bash
bun run dev
```

### 7. Проверка работоспособности

```bash
# Health check Gateway
curl http://localhost:3000/health

# Health check Auth Service
curl http://localhost:3001/health

# Регистрация
curl -X POST http://localhost:3000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username":"testuser","email":"test@test.com","password":"TestPass123!"}'
```

## Доступные скрипты

| Команда               | Описание                                 |
| :-------------------- | :--------------------------------------- |
| `bun run dev`         | Запуск всех сервисов в режиме разработки |
| `bun run dev:auth`    | Запуск auth-service                      |
| `bun run dev:gateway` | Запуск api-gateway                       |
| `bun run db:generate` | Генерация Drizzle-миграций               |
| `bun run db:migrate`  | Применение миграций к БД                 |
| `bun run test`        | Запуск всех тестов                       |
| `bun run lint`        | Проверка TypeScript-типов                |
