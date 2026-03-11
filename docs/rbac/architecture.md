# RBAC & Permissions -- Архитектура

## Обзор

Система контроля доступа на основе ролей (Role-Based Access Control) с битовыми масками (Bitwise Permissions), иерархией ролей и переопределениями прав на уровне каналов и категорий.

## Компоненты

### Битовые маски (`packages/types/src/permissions.ts`)

Каждое право представлено отдельным битом в 64-битном числе:

| Бит | Право                 | Описание                             |
| :-- | :-------------------- | :----------------------------------- |
| 0   | CREATE_INSTANT_INVITE | Создание приглашений                 |
| 1   | KICK_MEMBERS          | Кик участников                       |
| 2   | BAN_MEMBERS           | Бан участников                       |
| 3   | ADMINISTRATOR         | Полный доступ (обходит все проверки) |
| 4   | MANAGE_CHANNELS       | Управление каналами                  |
| 5   | MANAGE_GUILD          | Управление сервером                  |
| 10  | VIEW_CHANNEL          | Просмотр канала                      |
| 11  | SEND_MESSAGES         | Отправка сообщений                   |
| 14  | EMBED_LINKS           | Встраивание ссылок                   |
| 15  | ATTACH_FILES          | Прикрепление файлов                  |
| 20  | CONNECT               | Подключение к голосовому каналу      |
| 21  | SPEAK                 | Разговор в голосовом канале          |
| 28  | MANAGE_ROLES          | Управление ролями                    |

### База данных (`packages/db/src/schema/`)

```mermaid
erDiagram
    servers ||--o{ roles : has
    roles ||--o{ member_roles : assigned_to
    users ||--o{ member_roles : has
    channels ||--o{ channel_overwrites : has
    categories ||--o{ category_overwrites : has

    roles {
        uuid id PK
        uuid server_id FK
        varchar name
        varchar color
        integer position
        bigint permissions
        boolean is_hoisted
    }

    member_roles {
        uuid user_id PK_FK
        uuid server_id FK
        uuid role_id PK_FK
    }

    channel_overwrites {
        uuid id PK
        uuid channel_id FK
        uuid subject_id
        varchar subject_type
        bigint allow
        bigint deny
    }

    category_overwrites {
        uuid id PK
        uuid category_id FK
        uuid subject_id
        varchar subject_type
        bigint allow
        bigint deny
    }
```

### Алгоритм вычисления прав

```
1. Владелец сервера => ALL_PERMISSIONS
2. Base = everyone.permissions | role1.permissions | role2.permissions | ...
3. Если ADMINISTRATOR бит => ALL_PERMISSIONS
4. Category Overwrites:
   a. Агрегация ролевых deny/allow
   b. Применение member deny/allow
5. Channel Overwrites:
   a. Агрегация ролевых deny/allow
   b. Применение member deny/allow
6. Итог: финальная маска
```

### REST API

| Метод  | Путь                                             | Описание           | Права           |
| :----- | :----------------------------------------------- | :----------------- | :-------------- |
| GET    | /servers/:serverId/roles                         | Список ролей       | Участник        |
| POST   | /servers/:serverId/roles                         | Создание роли      | MANAGE_ROLES    |
| PATCH  | /servers/:serverId/roles/:roleId                 | Обновление роли    | MANAGE_ROLES    |
| DELETE | /servers/:serverId/roles/:roleId                 | Удаление роли      | MANAGE_ROLES    |
| PUT    | /servers/:serverId/members/:userId/roles/:roleId | Назначение роли    | MANAGE_ROLES    |
| DELETE | /servers/:serverId/members/:userId/roles/:roleId | Снятие роли        | MANAGE_ROLES    |
| GET    | /channels/:channelId/overwrites                  | Список оверрайтов  | Участник        |
| PUT    | /channels/:channelId/overwrites                  | UPSERT оверрайт    | MANAGE_CHANNELS |
| DELETE | /channels/:channelId/overwrites/:subjectId       | Удаление оверрайта | MANAGE_CHANNELS |

### Связи между файлами

```
packages/types/src/permissions.ts
  -> packages/types/src/index.ts (реэкспорт)
  -> apps/core-service/src/utils/permission-calculator.ts (использование констант)
  -> apps/core-service/src/middleware/permission.middleware.ts (проверка прав)
  -> apps/core-service/src/routes/role.routes.ts (проверка MANAGE_ROLES)
  -> apps/core-service/src/routes/overwrite.routes.ts (проверка MANAGE_CHANNELS)

packages/db/src/schema/roles.ts
  -> packages/db/src/schema/relations.ts (rolesRelations)
  -> apps/core-service/src/services/role.service.ts (CRUD)
  -> apps/core-service/src/utils/permission-helpers.ts (SQL запросы)

packages/db/src/schema/member-roles.ts
  -> packages/db/src/schema/relations.ts (memberRolesRelations)
  -> apps/core-service/src/services/role.service.ts (назначение/снятие)

packages/db/src/schema/channel-overwrites.ts
  -> packages/db/src/schema/relations.ts (channelOverwritesRelations)
  -> apps/core-service/src/services/overwrite.service.ts (UPSERT/DELETE)

packages/db/src/schema/category-overwrites.ts
  -> packages/db/src/schema/relations.ts (categoryOverwritesRelations)
  -> apps/core-service/src/services/overwrite.service.ts (UPSERT/DELETE)
```
