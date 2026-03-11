# Архитектура Avangard — Фаза 1

## Обзор

Avangard — real-time мессенджер (клон Discord). Первая фаза реализует микросервисную аутентификацию с использованием Bun + Elysia.js + Drizzle ORM.

## Стек технологий

| Технология        | Назначение                              |
| :---------------- | :-------------------------------------- |
| Bun 1.2+          | Рантайм, пакетный менеджер, тест-раннер |
| TypeScript 5.x    | Типизация                               |
| Elysia.js 1.4.x   | HTTP-фреймворк                          |
| Drizzle ORM 0.43+ | ORM для PostgreSQL                      |
| PostgreSQL 16     | Основная СУБД                           |
| Redis 7           | Кэш refresh-токенов                     |
| Docker Compose v2 | Локальная инфраструктура                |

## Диаграмма архитектуры

```mermaid
graph TB
    Client["Клиент (браузер/приложение)"]

    subgraph Gateway["API Gateway :3000"]
        ReverseProxy["Reverse Proxy"]
        HealthGW["GET /health"]
    end

    subgraph Auth["Auth Service :3001"]
        Register["POST /auth/register"]
        Login["POST /auth/login"]
        Refresh["POST /auth/refresh"]
        HealthAuth["GET /health"]
    end

    subgraph Infrastructure["Инфраструктура (Docker)"]
        PG["PostgreSQL :5432"]
        RD["Redis :6379"]
    end

    subgraph Packages["Общие пакеты"]
        Types["@avangard/types"]
        DB["@avangard/db"]
    end

    Client -->|"HTTP"| Gateway
    ReverseProxy -->|"/api/v1/auth/*"| Auth
    Auth -->|"Drizzle ORM"| PG
    Auth -->|"ioredis"| RD
    Auth -->|"импорт"| DB
    Auth -->|"импорт"| Types
    Gateway -->|"импорт"| Types
    DB -->|"импорт"| Types
```

## Структура монорепо

```
avangard/
├── apps/
│   ├── api-gateway/              # API Gateway (порт 3000)
│   │   ├── src/
│   │   │   ├── config/           # Конфигурация
│   │   │   ├── proxy/            # Reverse proxy модули
│   │   │   ├── routes/           # Маршруты (health check)
│   │   │   └── index.ts          # Точка входа
│   │   ├── package.json
│   │   └── tsconfig.json
│   └── auth-service/             # Auth Service (порт 3001)
│       ├── src/
│       │   ├── config/           # Конфигурация
│       │   ├── errors/           # Кастомные ошибки
│       │   ├── lib/              # Вспомогательные модули (jwt, redis, password)
│       │   ├── routes/           # Elysia-маршруты
│       │   ├── services/         # Бизнес-логика
│       │   ├── __tests__/        # Тесты
│       │   └── index.ts          # Точка входа
│       ├── package.json
│       └── tsconfig.json
├── packages/
│   ├── db/                       # Пакет работы с БД
│   │   ├── src/
│   │   │   ├── schema/           # Drizzle-схемы таблиц
│   │   │   ├── connection.ts     # Подключение к PostgreSQL
│   │   │   ├── migrate.ts        # Скрипт миграций
│   │   │   └── index.ts          # Barrel export
│   │   ├── drizzle/              # Сгенерированные миграции
│   │   ├── drizzle.config.ts     # Конфигурация drizzle-kit
│   │   ├── package.json
│   │   └── tsconfig.json
│   └── types/                    # Общие типы и DTO
│       ├── src/
│       │   ├── user.ts           # Интерфейсы пользователя
│       │   ├── auth.ts           # DTO аутентификации
│       │   ├── common.ts         # Общие типы, enum-ы
│       │   └── index.ts          # Barrel export
│       ├── package.json
│       └── tsconfig.json
├── docs/                         # Документация
├── docker-compose.yml            # PostgreSQL + Redis
├── .env                          # Переменные окружения
├── .env.example                  # Шаблон переменных
├── .gitignore
├── package.json                  # Bun Workspaces
└── tsconfig.json                 # Базовый TypeScript-конфиг
```

## Связи между компонентами (relations)

| Компонент      | Зависит от        | Описание связи                             |
| :------------- | :---------------- | :----------------------------------------- |
| `api-gateway`  | `@avangard/types` | Использует общие типы для типобезопасности |
| `api-gateway`  | `auth-service`    | Проксирует HTTP-запросы через fetch()      |
| `auth-service` | `@avangard/db`    | Работает с БД через Drizzle ORM            |
| `auth-service` | `@avangard/types` | Использует DTO и типы                      |
| `@avangard/db` | PostgreSQL        | Подключение через драйвер postgres         |
| `auth-service` | Redis             | Хранение refresh-токенов через ioredis     |

## Потоки данных

### Регистрация

1. Клиент → `POST /api/v1/auth/register` → API Gateway
2. API Gateway → проксирование → `POST /auth/register` → Auth Service
3. Auth Service → проверка уникальности email/username → PostgreSQL
4. Auth Service → хэширование пароля (argon2id) → вставка в PostgreSQL
5. Auth Service → генерация access-токена (JWT/HS256) + refresh-токена (hex)
6. Auth Service → сохранение refresh-токена → Redis
7. Auth Service → ответ 201 → API Gateway → Клиент

### Вход

1. Клиент → `POST /api/v1/auth/login` → API Gateway → Auth Service
2. Auth Service → поиск пользователя по email → PostgreSQL
3. Auth Service → верификация пароля (Bun.password.verify)
4. Auth Service → генерация новых токенов → Redis
5. Auth Service → ответ 200 → API Gateway → Клиент

### Обновление токенов

1. Клиент → `POST /api/v1/auth/refresh` → API Gateway → Auth Service
2. Auth Service → проверка refresh-токена → Redis
3. Auth Service → загрузка данных пользователя → PostgreSQL
4. Auth Service → ротация: удаление старого + создание нового refresh-токена → Redis
5. Auth Service → ответ 200 → API Gateway → Клиент
