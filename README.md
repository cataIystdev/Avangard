# Avangard

Мессенджер реального времени с голосовыми/видео каналами, Kanban-досками и AI-ботом. По архитектуре -- Discord-клон, построенный на микросервисах. Весь бэкенд работает на Bun runtime, фронтенд -- React 19 + Vite.

---

## Содержание

- [Архитектура](#архитектура)
- [Стек технологий](#стек-технологий)
- [Структура монорепозитория](#структура-монорепозитория)
- [Инфраструктура](#инфраструктура)
- [Бэкенд-сервисы](#бэкенд-сервисы)
- [Shared-пакеты](#shared-пакеты)
- [Фронтенд](#фронтенд)
- [RBAC (система прав)](#rbac-система-прав)
- [Запуск](#запуск)
- [Команды разработки](#команды-разработки)
- [Переменные окружения](#переменные-окружения)

---

## Архитектура

```
                          +------------------+
                          |   Frontend       |
                          |   React + Vite   |
                          |   :5173          |
                          +--------+---------+
                                   |
                          +--------v---------+
                          |   API Gateway    |
                          |   Elysia.js      |
                          |   :3000          |
                          +--------+---------+
                                   |
         +-------------------------+---------------------------+
         |           |         |        |        |       |     |
   +-----v---+ +----v----+ +--v---+ +--v---+ +--v--+ +--v-+ +-v------+
   |  Auth   | |  Core   | | Msg  | | WS   | |Store| |Srch| | Voice  |
   |  :3001  | |  :3002  | |:3003 | |:3004 | |:3005| |:3006| | :3007 |
   +---------+ +---------+ +------+ +------+ +-----+ +----+ +--------+
         |           |         |        |        |       |        |
   +-----v-----------v---------v--------v--------v-------v--------v---+
   |                    Инфраструктура                                 |
   |  PostgreSQL  |  Redis  |  ScyllaDB  |  MinIO  |  ES  |  LiveKit  |
   +----------------------------------------------------------------------+
```

16 Docker-контейнеров: 6 инфраструктурных + 10 бэкенд-сервисов. Каждый сервис -- изолированный процесс со своей зоной ответственности. Межсервисная коммуникация идёт через HTTP (синхронные запросы) и Redis Pub/Sub (асинхронные события). API Gateway проксирует все запросы от фронтенда, добавляя JWT-валидацию и маршрутизацию.

---

## Стек технологий

### Runtime и язык

| Компонент       | Технология                                                               |
| --------------- | ------------------------------------------------------------------------ |
| Runtime         | **Bun 1.3** -- JS/TS runtime, быстрее Node.js в 3-5 раз на I/O операциях |
| Язык            | **TypeScript** -- строгая типизация, shared types между сервисами        |
| Монорепозиторий | **Bun Workspaces** -- нативная поддержка, без Turborepo/Nx overhead      |

### Бэкенд

| Компонент            | Технология             | Зачем                                                                                           |
| -------------------- | ---------------------- | ----------------------------------------------------------------------------------------------- |
| HTTP-фреймворк       | **Elysia.js**          | Type-safe routing, валидация на уровне типов, быстрее Express в 10+ раз                         |
| ORM                  | **Drizzle ORM**        | SQL-first, zero overhead, type-safe queries, миграции через drizzle-kit                         |
| Основная БД          | **PostgreSQL 16**      | Серверы, каналы, роли, участники, доски, карточки                                               |
| Хранилище сообщений  | **ScyllaDB 6.2**       | Cassandra-совместимая, оптимизирована под write-heavy нагрузку, партиционирование по channel_id |
| Кэш / Pub-Sub        | **Redis 7**            | Токены refresh, сессии, Pub/Sub для real-time событий между сервисами                           |
| Object Storage       | **MinIO**              | S3-совместимое, хранение файлов-вложений, аватаров                                              |
| Полнотекстовый поиск | **Elasticsearch 8.15** | Поиск по сообщениям, серверам, участникам                                                       |
| WebRTC SFU           | **LiveKit**            | Голосовые и видео каналы, SFU-архитектура (no peer-to-peer mesh)                                |
| JWT                  | **jose**               | Подпись/верификация токенов, алгоритм HS256                                                     |

### Фронтенд

| Компонент        | Технология                                                        | Зачем                                                               |
| ---------------- | ----------------------------------------------------------------- | ------------------------------------------------------------------- |
| UI-библиотека    | **React 19**                                                      | Concurrent rendering, Server Components support                     |
| Сборщик          | **Vite 7**                                                        | HMR за миллисекунды, ESBuild для трансформации                      |
| Стили            | **Tailwind CSS 4**                                                | Utility-first, CSS-in-JS без runtime overhead                       |
| Стейт-менеджмент | **Zustand**                                                       | Минималистичный, без boilerplate, 4 store (auth, ui, voice, typing) |
| Серверный стейт  | **TanStack Query (React Query) v5**                               | Кэширование, ревалидация, мутации, optimistic updates               |
| Роутинг          | **React Router v7**                                               | Вложенные маршруты, защищённые роуты                                |
| WebSocket        | **native WebSocket**                                              | Подключение к WS Gateway, real-time события                         |
| Голос/Видео      | **LiveKit Client + @livekit/components-react**                    | Подключение к LiveKit SFU, UI-компоненты для voice/video            |
| Drag-and-Drop    | **@dnd-kit/core**                                                 | Перетаскивание каналов, категорий, ролей, Kanban-карточек           |
| UI-примитивы     | **Radix UI**                                                      | Dialog, Popover, Select, Switch, Separator -- headless, accessible  |
| Markdown         | **react-markdown + remark-gfm + rehype-highlight + rehype-katex** | Рендер Markdown в чате с подсветкой кода, формулами, GFM-таблицами  |
| Виртуализация    | **react-virtuoso**                                                | Виртуализированный скролл чата для списков в тысячи сообщений       |
| Иконки           | **Lucide React**                                                  | 1000+ SVG-иконок, tree-shakeable                                    |
| Загрузка файлов  | **react-dropzone**                                                | Drag-and-drop загрузка файлов в чат                                 |

---

## Структура монорепозитория

```
avangard/
  apps/
    auth-service/        -- Регистрация, логин, JWT
    api-gateway/         -- Единая точка входа, проксирование и JWT-валидация
    core-service/        -- Серверы, каналы, категории, роли, участники, инвайты
    messages-service/    -- CRUD сообщений (ScyllaDB), вложения
    ws-gateway/          -- WebSocket-сервер, Redis Pub/Sub подписка
    storage-service/     -- Загрузка/скачивание файлов (MinIO/S3)
    search-service/      -- Полнотекстовый поиск (Elasticsearch)
    voice-service/       -- Управление голосовыми комнатами (LiveKit)
    board-service/       -- Kanban-доски: boards, columns, cards
    ai-bot-service/      -- AI-ассистент на OnlySq API
    frontend/            -- SPA на React 19 + Vite
  packages/
    db/                  -- Drizzle ORM: схемы, миграции, connection pool
    types/               -- Shared TypeScript типы: permissions, events, DTOs
  docker-compose.yml     -- Оркестрация всех 16 контейнеров
  Dockerfile             -- Универсальный Dockerfile для всех бэкенд-сервисов
  .env.example           -- Шаблон переменных окружения
```

---

## Инфраструктура

### PostgreSQL 16

Основная реляционная БД. Хранит всё, кроме сообщений: пользователи, серверы, каналы, категории, роли, участники, пермишены-оверрайты, доски, колонки, карточки, инвайты. Схема описана через Drizzle ORM в `packages/db/src/schema/`. Порт наружу: `5434`.

### ScyllaDB 6.2

Cassandra-совместимая колоночная БД для сообщений. Партиционирование: `(channel_id, bucket)`, где `bucket` -- YYYY-MM для time-series партиций. Write-optimized: append-only записи, нет UPDATE. Порт: `9042`.

### Redis 7

Два применения: (1) хранение refresh-токенов с TTL, (2) Redis Pub/Sub для доставки real-time событий между WS Gateway и другими сервисами. Когда messages-service записывает сообщение, он публикует событие в Redis, WS Gateway подбирает его и рассылает подключённым клиентам. Порт: `6380`.

### MinIO

S3-совместимое объектное хранилище. Файлы-вложения в чате, аватары серверов, пользовательские загрузки. Storage Service использует `@aws-sdk/client-s3` для общения с MinIO через стандартный S3 протокол. Порт API: `9000`, Console: `9001`.

### Elasticsearch 8.15

Полнотекстовый поиск. Индексирует сообщения и метаданные серверов. Search Service проксирует запросы, формируя Elasticsearch DSL-запросы. Single-node mode, security отключена для dev. Порт: `9200`.

### LiveKit

WebRTC Selective Forwarding Unit. Каждый голосовой/видео канал -- отдельная LiveKit Room. Voice Service генерирует токены участников через `livekit-server-sdk`, фронтенд подключается к LiveKit напрямую через `livekit-client`. Dev-mode, нет TLS. Порт: `7880`, UDP: `7882-7892`.

---

## Бэкенд-сервисы

### Auth Service (`:3001`)

Регистрация, логин, обновление JWT. Пара access + refresh токенов. Access -- short-lived (15m), refresh -- long-lived (7d), хранится в Redis с TTL. Пароли хэшируются через `Bun.password.hash()` (Argon2). Зависимости: `elysia`, `jose`, `ioredis`, `@avangard/db`.

Эндпоинты:

- `POST /auth/register` -- регистрация
- `POST /auth/login` -- логин, возвращает access + refresh
- `POST /auth/refresh` -- обновление access по refresh
- `POST /auth/logout` -- инвалидация refresh в Redis
- `GET /auth/me` -- текущий пользователь по access-токену

### API Gateway (`:3000`)

Единая точка входа для фронтенда. Все запросы идут через `http://localhost:3000/api/*`. Gateway парсит JWT из заголовка `Authorization: Bearer <token>`, извлекает `userId` и прокидывает его в заголовке `X-User-Id` к downstream-сервисам. 10 proxy-модулей: auth, core, messages, storage, search, voice, board, invite, users, download.

### Core Service (`:3002`)

Ядро бизнес-логики. CRUD для серверов, каналов, категорий, ролей, участников. Manages RBAC -- проверяет пермишены при каждом запросе через standalone permission calculator (собирает роли пользователя, базовые пермишены, channel/category overwrites, вычисляет итоговую битовую маску). Зависимости: `elysia`, `@avangard/db`, `@avangard/types`.

Ключевые маршруты:

- `/servers/*` -- CRUD серверов, join/leave
- `/channels/*` -- CRUD каналов, перемещение между категориями
- `/categories/*` -- CRUD категорий, reorder, overwrites
- `/roles/*` -- CRUD ролей, назначение участникам
- `/members/*` -- управление участниками, назначение ролей
- `/invites/*` -- создание и использование invite-ссылок

### Messages Service (`:3003`)

CRUD сообщений в ScyllaDB. Write path: запись в ScyllaDB + публикация события в Redis Pub/Sub. Поддержка вложений (attachment URL из storage-service). RBAC: проверяет `SEND_MESSAGES`, `VIEW_CHANNEL` через обращение к core-service. Зависимости: `elysia`, `cassandra-driver`, `ioredis`.

### WS Gateway (`:3004`)

WebSocket-сервер на нативном Bun WebSocket API (не Socket.io). При подключении клиент отправляет JWT, Gateway верифицирует через `jose`. Подписывается на Redis Pub/Sub каналы серверов пользователя. При получении события из Redis -- рассылает подключённым клиентам. Типизированные события через `@avangard/types/ws-events`.

Обработанные события:

- `MESSAGE_CREATE`, `MESSAGE_UPDATE`, `MESSAGE_DELETE` -- чат
- `CHANNEL_CREATE`, `CHANNEL_UPDATE`, `CHANNEL_DELETE` -- каналы
- `TYPING_START` -- индикатор набора текста
- `VOICE_STATE_UPDATE` -- вход/выход голосового канала

### Storage Service (`:3005`)

Файловый сервер. Принимает multipart upload, загружает в MinIO через `@aws-sdk/client-s3`. Поддерживает SVG-санитизацию через `dompurify` + `jsdom` (предотвращение XSS через SVG). Скачивание файлов через pre-signed URL. Зависимости: `elysia`, `@aws-sdk/client-s3`, `dompurify`, `jsdom`.

### Search Service (`:3006`)

Полнотекстовый поиск через Elasticsearch. Индексирует сообщения при создании (получает событие из Redis). Поиск по содержимому сообщений, фильтрация по серверу/каналу/автору. Swagger-документация через `@elysiajs/swagger`. Зависимости: `elysia`, `@elastic/elasticsearch`, `ioredis`.

### Voice Service (`:3007`)

Управление голосовыми и видео каналами через LiveKit SFU. При входе в голосовой канал -- создаёт LiveKit Room (если нет) и генерирует participant token через `livekit-server-sdk`. Проверяет RBAC-права `CONNECT` и `SPEAK`. Публикует `VOICE_STATE_UPDATE` в Redis для рассылки через WS Gateway. Зависимости: `elysia`, `livekit-server-sdk`, `ioredis`.

### Board Service (`:3008`)

Kanban-доски. Каждый канал может иметь привязанную доску. Board -> Columns -> Cards. CRUD для всех трёх сущностей. Drag-and-drop карточек между колонками (reorder через position field). RBAC: `MANAGE_CHANNELS` для создания/удаления досок, `SEND_MESSAGES` для создания карточек. Зависимости: `elysia`, `ioredis`, `@avangard/db`.

### AI Bot Service (`:3009`)

AI-ассистент на базе OnlySq API (OpenAI-совместимый интерфейс). Регистрируется как серверный бот-участник. Слушает Redis Pub/Sub на новые сообщения, если упомянут -- генерирует ответ через LLM и отправляет в канал. Зависимости: `elysia`, `openai`, `cassandra-driver`, `ioredis`.

---

## Shared-пакеты

### `@avangard/db`

Drizzle ORM конфигурация, схемы и миграции. 15 таблиц:

| Таблица               | Назначение                                          |
| --------------------- | --------------------------------------------------- |
| `users`               | Пользователи, хэши паролей, аватары                 |
| `servers`             | Серверы с именем, иконкой, owner_id                 |
| `server_members`      | Связь пользователь-сервер, дата вступления          |
| `roles`               | Роли с именем, цветом, position, permissions BigInt |
| `member_roles`        | Связь участник-роль (many-to-many)                  |
| `categories`          | Группировка каналов, position для сортировки        |
| `channels`            | Текстовые и голосовые каналы, привязка к категории  |
| `channel_overwrites`  | Переопределение прав для канала (allow/deny BigInt) |
| `category_overwrites` | Переопределение прав для категории                  |
| `server_invites`      | Invite-ссылки с TTL и max uses                      |
| `boards`              | Kanban-доски, привязка к каналу                     |
| `board_columns`       | Колонки доски, position                             |
| `cards`               | Карточки Kanban, привязка к колонке, position       |

Миграции управляются через `drizzle-kit`:

```bash
bun run db:generate   # генерация SQL-миграций из схемы
bun run db:migrate    # применение миграций к БД
```

### `@avangard/types`

Shared TypeScript типы, используемые всеми сервисами и фронтендом:

- `permissions.ts` -- BigInt bitfield RBAC (30 бит прав, маски для text/voice каналов)
- `ws-events.ts` -- типизированные WebSocket-события
- `server.ts`, `auth.ts`, `message.ts`, `board.ts`, `voice.ts` и др. -- DTO-интерфейсы

---

## Фронтенд

SPA на React 19 + Vite 7 + Tailwind 4. Тёмная тема в стиле Discord. Структура:

```
frontend/src/
  api/          -- Axios-обёртки для всех API endpoints (12 файлов)
  components/   -- Переиспользуемые UI-компоненты (13 файлов)
  features/     -- Feature-модули:
    auth/       -- Формы логина, регистрации
    channel/    -- Sidebar с каналами, DnD, settings модалки
    chat/       -- Чат: реальное время, markdown, вложения, typing indicator
    kanban/     -- Kanban-доски: drag-and-drop карточек и колонок
    search/     -- Полнотекстовый поиск по сообщениям
    server/     -- Создание серверов, settings (роли, участники, обзор)
    user/       -- Профиль пользователя
    voice/      -- Голосовые каналы: подключение, участники, mute/unmute
  hooks/        -- React Query хуки и кастомные хуки (9 файлов)
  store/        -- Zustand stores:
    useAuthStore    -- JWT, текущий пользователь, login/logout
    useVoiceStore   -- Подключение к LiveKit, состояние микрофона/камеры
    useUIStore      -- Модалки, sidebar state, settings overlays
    useTypingStore  -- Индикаторы набора текста
  pages/        -- Страницы приложения (4 файла)
  routes/       -- React Router конфигурация, protected routes
  providers/    -- QueryClient, глобальные провайдеры
  types/        -- Фронтенд-специфичные типы и re-exports из @avangard/types
```

### Ключевые решения

**State management**: Zustand для клиентского стейта (auth, UI, voice), TanStack Query для серверного стейта (серверы, каналы, роли, сообщения). Нет Redux -- Zustand проще и легче.

**Real-time**: Нативный WebSocket с reconnect-логикой и heartbeat. При потере соединения -- экспоненциальный backoff. Events через Redis Pub/Sub -> WS Gateway -> клиент.

**RBAC на фронтенде**: Хук `useHasPermission(serverId, permission)` вычисляет итоговую маску прав в реальном времени. UI элементы скрываются/блокируются через "Lock Pattern" -- если нет прав, кнопка не рендерится вообще (не disabled, а отсутствует).

**Drag-and-Drop**: `@dnd-kit/core` с `PointerSensor` + `MouseSensor` (distance constraint: 8px для разделения click/drag). Используется для: перетаскивания каналов между категориями, reorder ролей, reorder колонок/карточек Kanban.

**Chat rendering**: `react-markdown` с плагинами: `remark-gfm` (таблицы, strikethrough), `rehype-highlight` (подсветка 50+ языков), `rehype-katex` (LaTeX-формулы). `react-virtuoso` для виртуализации длинных чатов.

---

## RBAC (система прав)

Реализована на BigInt bitfield. Каждое право -- один бит. 30 определённых прав, сгруппированных по функциональным блокам:

```
Биты 0-5:   Административные    (invite, kick, ban, admin, manage_guild, manage_channels)
Биты 6-7:   Категории            (manage_categories, view_categories)
Биты 10-15: Текстовые каналы     (view, send, embed, attach, manage_messages, read_history)
Биты 20-21: Голосовые каналы     (connect, speak)
Бит  28:    Управление ролями    (manage_roles)
```

### Алгоритм вычисления прав

1. Собрать все роли пользователя на сервере
2. Объединить permissions через OR (`role1.permissions | role2.permissions | ...`)
3. Если `ADMINISTRATOR` установлен -- дать все права (ALL_PERMISSIONS mask)
4. Если есть channel overwrites -- применить: `(base & ~deny) | allow`
5. Если есть category overwrites -- применить аналогично (категория наследуется каналами)

Права проверяются на каждом уровне: API Gateway (JWT валидация), бэкенд-сервис (RBAC calculation), фронтенд (UI locking).

---

## Запуск

### Требования

- **Docker** и **Docker Compose** (v2+)
- **Bun** >= 1.3 (для локальной разработки фронтенда)
- ~4 GB свободной RAM (ScyllaDB + Elasticsearch требовательны)

### Быстрый старт

1. Клонировать репозиторий:

```bash
git clone <repo-url> avangard
cd avangard
```

2. Создать `.env` из шаблона:

```bash
cp .env.example .env
```

Заполнить обязательные значения:

- `JWT_SECRET` -- любая длинная строка для подписи токенов
- `JWT_REFRESH_SECRET` -- другая строка для refresh-токенов
- `ONLYSQ_API_KEY` -- ключ OnlySq API (если нужен AI-бот)

3. Поднять всю инфраструктуру и бэкенд:

```bash
docker compose up -d
```

Первый запуск занимает 3-5 минут: сборка образов, healthcheck инфраструктуры. Следить за статусом:

```bash
docker compose ps          # статус контейнеров
docker compose logs -f     # полный лог
docker compose logs -f core-service  # логи конкретного сервиса
```

4. Дождаться, пока все контейнеры перейдут в `healthy`/`running`:

```bash
watch docker compose ps
```

5. Применить миграции БД:

```bash
bun install               # установить зависимости для packages/db
bun run db:migrate        # применить Drizzle миграции
```

6. Запустить фронтенд (локально, вне Docker):

```bash
cd apps/frontend
bun install
bun run dev
```

Фронтенд доступен на `http://localhost:5173`. API Gateway -- на `http://localhost:3000`.

### Пересборка отдельного сервиса

```bash
docker compose up -d --build core-service
```

### Остановка

```bash
docker compose down        # остановить, сохранить volumes
docker compose down -v     # остановить и удалить volumes (БД будет стёрта)
```

---

## Команды разработки

Все команды запускаются из корня монорепозитория.

```bash
# Запуск отдельных сервисов
bun run dev:auth          # Auth Service
bun run dev:gateway       # API Gateway
bun run dev:core          # Core Service
bun run dev:messages      # Messages Service
bun run dev:ws            # WS Gateway
bun run dev:storage       # Storage Service
bun run dev:search        # Search Service
bun run dev:voice         # Voice Service
bun run dev:board         # Board Service
bun run dev:ai-bot        # AI Bot Service
bun run dev:frontend      # Frontend

# База данных
bun run db:generate       # сгенерировать миграцию из изменений в schema
bun run db:migrate        # применить миграции

# Тесты
bun run test              # запустить все тесты
bun run test:auth         # тесты auth-service
bun run test:core         # тесты core-service
bun run test:frontend     # тесты frontend (vitest)

# Линтинг
bun run lint              # проверка типов (tsc --noEmit)
```

---

## Переменные окружения

| Переменная            | Описание                           | Default                   |
| --------------------- | ---------------------------------- | ------------------------- |
| `DATABASE_URL`        | PostgreSQL connection string       | --                        |
| `REDIS_URL`           | Redis connection string            | --                        |
| `JWT_SECRET`          | Секрет для подписи access-токенов  | --                        |
| `JWT_REFRESH_SECRET`  | Секрет для подписи refresh-токенов | --                        |
| `ACCESS_TOKEN_TTL`    | Время жизни access-токена          | `15m`                     |
| `REFRESH_TOKEN_TTL`   | Время жизни refresh-токена         | `7d`                      |
| `SCYLLA_HOSTS`        | ScyllaDB contact points            | `localhost:9042`          |
| `SCYLLA_KEYSPACE`     | ScyllaDB keyspace для сообщений    | `avangard_messages`       |
| `MINIO_ROOT_USER`     | MinIO admin login                  | `avangard_minio_admin`    |
| `MINIO_ROOT_PASSWORD` | MinIO admin password               | `avangard_minio_password` |
| `LIVEKIT_API_KEY`     | LiveKit API Key                    | `devkey`                  |
| `LIVEKIT_API_SECRET`  | LiveKit API Secret                 | `secret`                  |
| `ONLYSQ_API_KEY`      | Ключ OnlySq API для AI-бота        | --                        |

### Порты

| Порт   | Сервис              |
| ------ | ------------------- |
| `3000` | API Gateway         |
| `3001` | Auth Service        |
| `3002` | Core Service        |
| `3003` | Messages Service    |
| `3004` | WS Gateway          |
| `3005` | Storage Service     |
| `3006` | Search Service      |
| `3007` | Voice Service       |
| `3008` | Board Service       |
| `3009` | AI Bot Service      |
| `5173` | Frontend (Vite dev) |
| `5434` | PostgreSQL          |
| `6380` | Redis               |
| `9000` | MinIO API           |
| `9001` | MinIO Console       |
| `9042` | ScyllaDB            |
| `9200` | Elasticsearch       |
| `7880` | LiveKit             |
