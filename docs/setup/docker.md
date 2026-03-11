# Docker — Инфраструктура

## Обзор

Для локальной разработки используется Docker Compose с двумя сервисами:

| Сервис     | Образ                | Порт | Назначение                   |
| :--------- | :------------------- | :--- | :--------------------------- |
| PostgreSQL | `postgres:16-alpine` | 5432 | Основная СУБД (пользователи) |
| Redis      | `redis:7-alpine`     | 6379 | Кэш refresh-токенов          |

## Управление

### Запуск

```bash
docker compose up -d
```

### Остановка

```bash
docker compose down
```

### Остановка с удалением данных

```bash
docker compose down -v
```

### Проверка статуса

```bash
docker compose ps
```

### Просмотр логов

```bash
# Все сервисы
docker compose logs -f

# Только PostgreSQL
docker compose logs -f postgres

# Только Redis
docker compose logs -f redis
```

## Подключение к БД

### Через psql

```bash
docker compose exec postgres psql -U avangard -d avangard_db
```

### Через Drizzle Studio

```bash
cd packages/db && bunx drizzle-kit studio
```

## Подключение к Redis

```bash
docker compose exec redis redis-cli
```

## Параметры подключения

| Параметр            | Значение          |
| :------------------ | :---------------- |
| PostgreSQL host     | `localhost:5432`  |
| PostgreSQL user     | `avangard`        |
| PostgreSQL password | `avangard_secret` |
| PostgreSQL database | `avangard_db`     |
| Redis host          | `localhost:6379`  |

## Healthcheck

Оба контейнера имеют встроенный healthcheck:

- **PostgreSQL**: `pg_isready -U avangard -d avangard_db` (каждые 10 секунд)
- **Redis**: `redis-cli ping` (каждые 10 секунд)

Проверить здоровье:

```bash
docker inspect --format='{{.State.Health.Status}}' avangard-postgres
docker inspect --format='{{.State.Health.Status}}' avangard-redis
```
