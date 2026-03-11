# Frontend Phase 2 -- Layout & Core Data

## Архитектура

Трехколоночный layout приложения:

- **ServerSidebar** (72px) -- вертикальный список серверов с иконками
- **ChannelSidebar** (240px) -- каналы текущего сервера, сгруппированные по категориям
- **MainContent** -- чат (заглушка) или приглашение выбрать сервер/канал

## Структура файлов

```
src/
  api/core.api.ts           -- API клиент для core-service
  hooks/
    useServers.ts            -- useServers(), useServerDetails()
    useCreateServer.ts       -- useMutation для создания серверов
    useCreateChannel.ts      -- useMutation для создания каналов
  store/useUIStore.ts        -- Zustand стор модальных окон
  types/server.ts            -- Типы Server, Channel, Category
  lib/utils.ts               -- Утилита cn() для shadcn/ui
  components/ui/
    dialog.tsx               -- shadcn/ui Dialog (Radix UI)
    select.tsx               -- shadcn/ui Select
    separator.tsx            -- shadcn/ui Separator
  features/
    server/
      ServerIcon.tsx          -- Иконка сервера (анимация hover)
      AddServerButton.tsx     -- Кнопка "+" с SVG-анимацией
      ServerSidebar.tsx       -- Список серверов
      CreateServerModal.tsx   -- Модальное окно создания сервера
    channel/
      ChannelItem.tsx         -- Элемент канала (Hash/Volume2)
      CategoryGroup.tsx       -- Сворачиваемая группа по категории
      UserPanel.tsx           -- Панель пользователя внизу
      ChannelSidebar.tsx      -- Список каналов сервера
      CreateChannelModal.tsx  -- Модальное окно создания канала
    chat/
      MainContent.tsx         -- Заглушка основного контента
```

## Связи компонентов

```
AppLayout
  +-- ServerSidebar
  |     +-- ServerIcon (x N)
  |     +-- Separator
  |     +-- AddServerButton
  +-- ChannelSidebar
  |     +-- CategoryGroup (x N)
  |     |     +-- ChannelItem (x N)
  |     +-- UserPanel
  +-- MainContent
  +-- CreateServerModal
  +-- CreateChannelModal
```

## API эндпоинты

| Метод | Путь                                | Функция                             |
| ----- | ----------------------------------- | ----------------------------------- |
| GET   | `/api/v1/core/servers`              | Список серверов пользователя        |
| GET   | `/api/v1/core/servers/:id`          | Детали сервера (категории + каналы) |
| POST  | `/api/v1/core/servers`              | Создание сервера                    |
| POST  | `/api/v1/core/servers/:id/channels` | Создание канала                     |

## Data Flow

1. `useServers()` -> кэш `['servers']` -> ServerSidebar
2. `useServerDetails(serverId)` -> кэш `['server', serverId]` -> ChannelSidebar
3. Мутация `useCreateServer` -> инвалидация `['servers']` -> обновление списка
4. Мутация `useCreateChannel` -> инвалидация `['server', serverId]` -> обновление каналов
