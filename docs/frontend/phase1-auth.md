# Frontend Phase 1 -- Setup & Auth

## Обзор

Первая фаза фронтенда проекта Avangard: инициализация React-приложения и реализация системы авторизации.

## Стек технологий

| Технология     | Версия | Назначение                    |
| -------------- | ------ | ----------------------------- |
| React          | 19.2   | UI-фреймворк                  |
| Vite           | 7.3    | Сборщик                       |
| TypeScript     | 5.9    | Типизация                     |
| Tailwind CSS   | 4.2    | Утилитарные стили             |
| Zustand        | 5.0    | State management              |
| TanStack Query | 5.90   | Серверный стейт (подготовлен) |
| React Router   | 7.13   | Роутинг                       |
| Axios          | 1.13   | HTTP-клиент                   |
| Vitest         | 4.0    | Тестирование                  |

## Архитектура

```
apps/frontend/src/
  api/            -- Axios инстанс и API-клиенты
    axios.ts      -- Interceptors (JWT attach, auto-refresh при 401)
    auth.api.ts   -- loginApi, registerApi, refreshApi
  store/          -- Zustand сторы
    useAuthStore  -- user, isAuthenticated, login, register, logout, checkAuth
  types/          -- Типы (User, AuthData, ApiResponse)
  features/auth/  -- Формы авторизации (LoginForm, RegisterForm)
  pages/          -- страницы (LoginPage, RegisterPage, AppLayout)
  routes/         -- Роутер, PublicRoute, PrivateRoute guards
  components/
    ui/           -- Будущие shadcn-компоненты
    animations/   -- Будущие SVG-анимации
```

## Поток авторизации

1. Пользователь заполняет форму на `/login` или `/register`
2. Zustand стор вызывает API-функцию (loginApi / registerApi)
3. Axios отправляет запрос через Vite proxy на API Gateway (`/api/v1/auth/*`)
4. При успехе: accessToken сохраняется в памяти, refreshToken -- в localStorage
5. Стор обновляет `user` и `isAuthenticated` -> роутер перенаправляет на `/channels`

## Обновление токенов

- При 401: Axios interceptor автоматически вызывает `/auth/refresh`
- Очередь запросов: при множественных 401 -- один refresh, остальные ждут
- При невалидном refresh -- clearTokens() + редирект на `/login`

## Восстановление сессии

- При загрузке App.tsx вызывается `checkAuth()`
- Если в localStorage есть refreshToken -- вызывается `/auth/refresh`
- При успехе -- сессия восстановлена, при ошибке -- редирект на логин

## Связанные сервисы

- [auth-service](../api/auth.md) -- бэкенд аутентификации (порт 3001)
- [api-gateway](../api/gateway.md) -- прокси (порт 3000, путь `/api/v1/auth/*`)
