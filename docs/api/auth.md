# API аутентификации

## Базовый URL

- **Через API Gateway**: `http://localhost:3000/api/v1/auth`
- **Напрямую к Auth Service**: `http://localhost:3001/auth`

## Эндпоинты

---

### POST /auth/register — Регистрация

Создаёт нового пользователя, хэширует пароль и возвращает пару токенов.

**Тело запроса:**

| Поле     | Тип    | Обязательное | Описание                        |
| :------- | :----- | :----------- | :------------------------------ |
| username | string | Да           | Имя пользователя (3–32 символа) |
| email    | string | Да           | Email (валидный формат)         |
| password | string | Да           | Пароль (минимум 8 символов)     |

**Успешный ответ: 201 Created**

```json
{
  "success": true,
  "data": {
    "user": {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "username": "testuser",
      "email": "test@test.com",
      "avatarUrl": null,
      "createdAt": "2026-03-02T10:30:00.000Z"
    },
    "accessToken": "eyJhbGciOiJIUzI1NiIs...",
    "refreshToken": "a1b2c3d4e5f6..."
  }
}
```

**Ошибки:**

| Код | code                    | Описание                   |
| :-- | :---------------------- | :------------------------- |
| 409 | EMAIL_ALREADY_EXISTS    | Email уже зарегистрирован  |
| 409 | USERNAME_ALREADY_EXISTS | Username уже занят         |
| 400 | VALIDATION_ERROR        | Некорректный формат данных |

**Пример curl:**

```bash
curl -X POST http://localhost:3000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username":"testuser","email":"test@test.com","password":"TestPass123!"}'
```

---

### POST /auth/login — Вход в систему

Аутентифицирует пользователя по email и паролю.

**Тело запроса:**

| Поле     | Тип    | Обязательное | Описание           |
| :------- | :----- | :----------- | :----------------- |
| email    | string | Да           | Email пользователя |
| password | string | Да           | Пароль             |

**Успешный ответ: 200 OK**

Формат ответа аналогичен регистрации.

**Ошибки:**

| Код | code                | Описание                  |
| :-- | :------------------ | :------------------------ |
| 401 | INVALID_CREDENTIALS | Неверный email или пароль |

**Пример curl:**

```bash
curl -X POST http://localhost:3000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@test.com","password":"TestPass123!"}'
```

---

### POST /auth/refresh — Обновление токенов

Обновляет пару токенов с ротацией refresh-токена.

**Тело запроса:**

| Поле         | Тип    | Обязательное | Описание              |
| :----------- | :----- | :----------- | :-------------------- |
| refreshToken | string | Да           | Текущий refresh-токен |

**Успешный ответ: 200 OK**

Формат ответа аналогичен регистрации (новая пара токенов).

**Ошибки:**

| Код | code                  | Описание                                      |
| :-- | :-------------------- | :-------------------------------------------- |
| 401 | INVALID_REFRESH_TOKEN | Невалидный или истёкший refresh-токен         |
| 401 | USER_NOT_FOUND        | Пользователь, привязанный к токену, не найден |

**Пример curl:**

```bash
curl -X POST http://localhost:3000/api/v1/auth/refresh \
  -H "Content-Type: application/json" \
  -d '{"refreshToken":"a1b2c3d4e5f6..."}'
```

---

## Health Check

### GET /health

Проверка работоспособности сервиса.

**Ответ: 200 OK**

```json
{
  "status": "ok",
  "service": "auth-service",
  "timestamp": "2026-03-02T10:30:00.000Z"
}
```
