# Phase 3: Real-time Chat

## Обзор

Третья фаза фронтенда реализует чат реального времени:
WebSocket-соединение, загрузка истории сообщений с бесконечной прокруткой,
виртуализированный список (react-virtuoso), отправка через REST API.

Зависимости: react-virtuoso@4.18.3, date-fns@4.1.0.

## Архитектура

```
Client                Backend
------                -------
MessageInput
  | POST /messages/channels/:id/messages
  v
messages.api.ts  ->   API Gateway -> Messages Service -> ScyllaDB
                               |
                         Redis Pub/Sub
                               |
WebSocketProvider <-  WS Gateway (ws://.../ws?token=JWT)
  | queryClient.setQueryData
  v
MessageList (react-virtuoso, useInfiniteQuery)
```

## Структура файлов

### Типы

- `src/types/message.ts` -- Message, SendMessageBody
- `src/types/index.ts` -- реэкспорт

### API и хуки

- `src/api/messages.api.ts` -- fetchMessages (cursor), sendMessageApi
- `src/hooks/useMessages.ts` -- useInfiniteQuery ['messages', channelId]
- `src/hooks/useSendMessage.ts` -- useMutation (без инвалидации)
- `src/hooks/useWebSocket.ts` -- хук доступа к WS-контексту

### WebSocket

- `src/providers/WebSocketContext.ts` -- React Context
- `src/providers/WebSocketProvider.tsx` -- провайдер с реконнектом

### Zustand

- `src/store/useTypingStore.ts` -- Map<channelId, Set<userId>>

### UI компоненты чата

- `src/features/chat/ChatHeader.tsx` -- заголовок канала
- `src/features/chat/MessageItem.tsx` -- сообщение (полный/компактный вид)
- `src/features/chat/MessageList.tsx` -- виртуализированный список
- `src/features/chat/MessageInput.tsx` -- поле ввода (Enter/Shift+Enter)
- `src/features/chat/TypingIndicator.tsx` -- анимированный индикатор
- `src/features/chat/ChatArea.tsx` -- контейнер чата
- `src/features/chat/MainContent.tsx` -- маршрутизация TEXT/VOICE/пусто

## API эндпоинты

| Метод | Путь                                                     | Назначение |
| ----- | -------------------------------------------------------- | ---------- |
| GET   | /messages/channels/:channelId/messages?before=X&limit=50 | История    |
| POST  | /messages/channels/:channelId/messages                   | Отправка   |

## WebSocket протокол

Подключение: `ws://localhost:3004/ws?token=<JWT>` (через Vite proxy `/ws`).

### Входящие события (Server -> Client)

- `MESSAGE_CREATE` -- новое сообщение -> setQueryData в React Query
- `USER_TYPING` -- пользователь печатает -> useTypingStore

### Исходящие события (Client -> Server)

- `TYPING_START` -- начало набора текста
- `TYPING_STOP` -- прекращение набора текста

## Связанные модули

- Бэкенд: `apps/messages-service/` (ScyllaDB, REST API)
- Бэкенд: `apps/ws-gateway/` (WebSocket, Redis Pub/Sub)
- Бэкенд: `apps/api-gateway/src/proxy/messages.proxy.ts`
- Типы: `packages/types/src/message.ts`, `ws-events.ts`
- Фронтенд Phase 2: `docs/frontend/phase2-layout.md`
