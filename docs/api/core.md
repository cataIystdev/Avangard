# API Core Service -- документация

## Обзор

Core Service управляет серверами (гильдиями), категориями и каналами мессенджера Avangard.
Все запросы проходят через API Gateway (`/api/v1/core/*`),
который валидирует JWT-токен и добавляет заголовок `X-User-Id`.

## Базовый URL

```
http://localhost:3000/api/v1/core
```

## Аутентификация

Все эндпоинты Core Service требуют JWT-токен в заголовке:

```
Authorization: Bearer <access_token>
```

API Gateway валидирует токен и проксирует запрос на Core Service с заголовком `X-User-Id`.

---

## Эндпоинты

### POST /servers

Создание нового сервера с дефолтной структурой.

**Логика:**

- Создаётся сервер, создатель становится OWNER.
- Автоматически создаётся категория "General".
- Автоматически создаются каналы "general" (TEXT) и "Lounge" (VOICE).

**Запрос:**

```json
{
  "name": "Мой сервер"
}
```

**Ответ (201):**

```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "name": "Мой сервер",
    "ownerId": "uuid",
    "iconUrl": null,
    "createdAt": "2026-03-02T00:00:00.000Z",
    "categories": [
      { "id": "uuid", "serverId": "uuid", "name": "General", "position": 0 }
    ],
    "channels": [
      {
        "id": "uuid",
        "serverId": "uuid",
        "categoryId": "uuid",
        "name": "general",
        "type": "TEXT",
        "position": 0
      },
      {
        "id": "uuid",
        "serverId": "uuid",
        "categoryId": "uuid",
        "name": "Lounge",
        "type": "VOICE",
        "position": 1
      }
    ]
  }
}
```

---

### GET /servers

Получение списка серверов текущего пользователя.

**Ответ (200):**

```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "name": "Мой сервер",
      "ownerId": "uuid",
      "iconUrl": null,
      "createdAt": "2026-03-02T00:00:00.000Z"
    }
  ]
}
```

---

### GET /servers/:serverId

Получение детальной информации о сервере (с категориями и каналами).
Доступен только участникам сервера.

**Ответ (200):**

```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "name": "Мой сервер",
    "ownerId": "uuid",
    "iconUrl": null,
    "createdAt": "2026-03-02T00:00:00.000Z",
    "categories": [...],
    "channels": [...]
  }
}
```

**Ошибки:**

| Код | Описание                                                     |
| :-- | :----------------------------------------------------------- |
| 403 | Пользователь не является участником сервера (`NOT_A_MEMBER`) |
| 404 | Сервер не найден (`SERVER_NOT_FOUND`)                        |

---

### POST /servers/:serverId/channels

Создание нового канала на сервере.
Доступно только пользователям с ролью `OWNER` или `ADMIN`.

**Запрос:**

```json
{
  "name": "Новый канал",
  "type": "TEXT",
  "categoryId": "uuid (необязательный)"
}
```

**Ответ (201):**

```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "serverId": "uuid",
    "categoryId": "uuid",
    "name": "Новый канал",
    "type": "TEXT",
    "position": 2
  }
}
```

**Ошибки:**

| Код | Описание                                           |
| :-- | :------------------------------------------------- |
| 403 | Недостаточно прав (`FORBIDDEN` или `NOT_A_MEMBER`) |
| 404 | Сервер не найден (`SERVER_NOT_FOUND`)              |
| 404 | Категория не найдена (`CATEGORY_NOT_FOUND`)        |

---

## Общие ошибки

| HTTP-код | Код ошибки            | Описание                               |
| :------- | :-------------------- | :------------------------------------- |
| 401      | `UNAUTHORIZED`        | Невалидный или отсутствующий JWT-токен |
| 401      | `MISSING_AUTH`        | Отсутствует заголовок X-User-Id        |
| 403      | `FORBIDDEN`           | Недостаточно прав для операции         |
| 403      | `NOT_A_MEMBER`        | Пользователь не участник сервера       |
| 404      | `SERVER_NOT_FOUND`    | Сервер не существует                   |
| 404      | `CHANNEL_NOT_FOUND`   | Канал не существует                    |
| 404      | `CATEGORY_NOT_FOUND`  | Категория не существует                |
| 502      | `SERVICE_UNAVAILABLE` | Core Service недоступен                |

---

## Пример полного flow (curl)

```bash
# 1. Регистрация
curl -X POST http://localhost:3000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username":"testuser","email":"test@test.com","password":"TestPass123!"}'

# 2. Логин (получение токена)
TOKEN=$(curl -s -X POST http://localhost:3000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@test.com","password":"TestPass123!"}' | jq -r '.data.accessToken')

# 3. Создание сервера
curl -X POST http://localhost:3000/api/v1/core/servers \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"name":"Мой сервер"}'

# 4. Список серверов
curl http://localhost:3000/api/v1/core/servers \
  -H "Authorization: Bearer $TOKEN"

# 5. Детали сервера
curl http://localhost:3000/api/v1/core/servers/<server-id> \
  -H "Authorization: Bearer $TOKEN"

# 6. Создание канала
curl -X POST http://localhost:3000/api/v1/core/servers/<server-id>/channels \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"name":"dev-chat","type":"TEXT"}'
```

---

## Связи между сущностями

```
users (1) --< servers (N)          [owner_id]
users (N) >--< servers (N)         [server_members]
servers (1) --< categories (N)     [server_id, CASCADE]
servers (1) --< channels (N)       [server_id, CASCADE]
categories (1) --< channels (N)    [category_id, SET NULL]
```
