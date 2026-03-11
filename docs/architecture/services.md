# Архитектура сервисов Avangard

## Обзор

Avangard -- микросервисная платформа для real-time коммуникаций.
Каждый сервис отвечает за свою область ответственности.

## Сервисы

| Сервис           | Порт | Описание                                         | БД                    |
| :--------------- | :--- | :----------------------------------------------- | :-------------------- |
| API Gateway      | 3000 | Единая точка входа, JWT-валидация, маршрутизация | -                     |
| Auth Service     | 3001 | Регистрация, логин, ротация токенов              | PostgreSQL, Redis     |
| Core Service     | 3002 | Серверы, каналы, категории, участники            | PostgreSQL            |
| Messages Service | 3003 | Хранение и получение сообщений                   | ScyllaDB, Redis (pub) |
| WS Gateway       | 3004 | WebSocket-соединения, real-time доставка         | Redis (sub)           |

## Базы данных

| БД            | Порт | Назначение                                         |
| :------------ | :--- | :------------------------------------------------- |
| PostgreSQL 16 | 5434 | Пользователи, серверы, каналы, участники           |
| Redis 7       | 6380 | Refresh-токены, Pub/Sub для real-time              |
| ScyllaDB 6.2  | 9042 | Сообщения (CQL, timeuuid, partition по channel_id) |

## Потоки данных

### Аутентификация

```
Client -> Gateway -> Auth Service -> PostgreSQL + Redis
```

### Управление серверами/каналами

```
Client -> Gateway (JWT) -> Core Service -> PostgreSQL
```

### Отправка сообщений

```
Client -> Gateway (JWT) -> Messages Service -> ScyllaDB + Redis PUBLISH
```

### Real-time доставка

```
Redis PUBLISH -> WS Gateway (SUBSCRIBE) -> WebSocket -> Client
```

## Связи между сервисами

- **Gateway -> Auth/Core/Messages**: reverse proxy с JWT-валидацией
- **Messages -> Redis**: PUBLISH событий канала
- **WS Gateway -> Redis**: SUBSCRIBE событий канала
- **WS Gateway -> Core**: загрузка каналов пользователя при подключении
- **Messages -> PostgreSQL**: проверка доступа к каналу (через @avangard/db)

## Связанная документация

- [Аутентификация](../api/auth.md)
- [Серверы и каналы](../api/core.md)
- [Сообщения](../api/messages.md)
- [WebSocket](../api/websocket.md)
