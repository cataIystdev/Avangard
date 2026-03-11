# WebSocket Gateway

## Описание

WebSocket Gateway обеспечивает real-time доставку событий
подключённым клиентам. Клиенты подключаются напрямую
(минуя API Gateway) для минимизации оверхеда.

## Подключение

```
ws://localhost:3004/ws?token=<JWT_ACCESS_TOKEN>
```

**Аутентификация:**

- JWT access-токен передаётся в query parameter `token`
- WebSocket API не поддерживает кастомные HTTP-заголовки при upgrade
- При невалидном токене -- соединение закрывается с кодом 4001

## Поток данных

```
REST POST /channels/:id/messages
  -> Messages Service сохраняет в ScyllaDB
  -> Messages Service публикует в Redis (channel_events:<channelId>)
  -> WS Gateway получает из Redis
  -> WS Gateway рассылает подключённым клиентам
```

## При подключении

1. JWT-валидация (HS256, issuer: avangard-auth)
2. Загрузка списка каналов пользователя через core-service
3. Подписка на Redis-каналы `channel_events:<channelId>`
4. Регистрация соединения в connection manager

## события (Server -> Client)

### MESSAGE_CREATE

Новое сообщение в канале.

```json
{
  "type": "MESSAGE_CREATE",
  "data": {
    "id": "timeuuid",
    "channelId": "uuid",
    "userId": "uuid",
    "content": "Текст сообщения",
    "createdAt": "2026-03-02T10:00:00.000Z"
  }
}
```

### USER_TYPING

Пользователь печатает в канале.

```json
{
  "type": "USER_TYPING",
  "data": {
    "channelId": "uuid",
    "userId": "uuid"
  }
}
```

## События (Client -> Server)

### TYPING_START

```json
{
  "type": "TYPING_START",
  "data": { "channelId": "uuid" }
}
```

### TYPING_STOP

```json
{
  "type": "TYPING_STOP",
  "data": { "channelId": "uuid" }
}
```

## Коды закрытия

| Код  | Описание                              |
| :--- | :------------------------------------ |
| 4001 | Невалидный или просроченный JWT-токен |

## Health Check

```
GET http://localhost:3004/health
```

Ответ:

```json
{
  "status": "ok",
  "service": "ws-gateway",
  "connections": 5,
  "channels": 12
}
```

## Связи

- [Аутентификация](./auth.md) -- JWT-токены
- [Серверы и каналы](./core.md) -- каналы и серверы
- [Сообщения](./messages.md) -- REST API сообщений
