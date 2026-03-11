/**
 * Схема таблицы ролей
 *
 * Определяет структуру таблицы `roles` в PostgreSQL через Drizzle ORM.
 * Роль -- набор прав доступа, назначаемый участникам сервера.
 * Права хранятся как битовая маска в поле `permissions` (bigint).
 *
 * Связи:
 * - server_id -> servers.id (CASCADE: удаление сервера удаляет все роли)
 * - Обратные: member_roles (назначения ролей участникам)
 *
 * @module schema/roles
 */

import {
  pgTable,
  uuid,
  varchar,
  integer,
  bigint,
  boolean,
  index,
} from "drizzle-orm/pg-core";
import { servers } from "./servers";

/**
 * Таблица `roles` -- роли на сервере.
 *
 * | Поле        | Тип          | Ограничения                  | Описание                     |
 * |:----------- |:------------ |:---------------------------- |:---------------------------- |
 * | id          | uuid         | PK, gen_random_uuid()        | Уникальный ID                |
 * | server_id   | uuid         | FK -> servers.id CASCADE, NN | Сервер                       |
 * | name        | varchar(100) | NN                           | Название роли                |
 * | color       | varchar(7)   | Default '#99aab5'            | HEX-цвет                    |
 * | position    | integer      | Default 0, NN                | Иерархия (0 = @everyone)     |
 * | permissions | bigint       | Default '0', NN              | Битовая маска прав           |
 * | is_hoisted  | boolean      | Default false, NN            | Отображать отдельно в списке |
 */
export const roles = pgTable(
  "roles",
  {
    /**
     * Уникальный идентификатор роли.
     * Генерируется автоматически функцией PostgreSQL gen_random_uuid().
     */
    id: uuid("id").defaultRandom().primaryKey(),

    /**
     * Идентификатор сервера, которому принадлежит роль.
     * При удалении сервера все его роли удаляются каскадно.
     */
    serverId: uuid("server_id")
      .references(() => servers.id, { onDelete: "cascade" })
      .notNull(),

    /**
     * Название роли.
     * Роль с position=0 всегда имеет имя "@everyone".
     */
    name: varchar("name", { length: 100 }).notNull(),

    /**
     * HEX-цвет роли для визуального отображения.
     * Формат: #RRGGBB. По умолчанию -- серый (#99aab5).
     */
    color: varchar("color", { length: 7 }).default("#99aab5").notNull(),

    /**
     * Позиция роли в иерархии.
     * 0 -- самая низкая (роль @everyone).
     * Чем выше значение, тем больше приоритет роли.
     * Пользователь не может редактировать роли с position >= своей.
     */
    position: integer("position").default(0).notNull(),

    /**
     * Битовая маска прав доступа.
     * Хранится как PostgreSQL bigint (64 бита).
     * Drizzle возвращает значение как string, для арифметики
     * необходимо конвертировать через BigInt().
     */
    permissions: bigint("permissions", { mode: "number" }).default(0).notNull(),

    /**
     * Флаг визуального разделения участников с этой ролью.
     * Если true, участники с этой ролью отображаются в отдельной группе
     * в списке участников сервера.
     */
    isHoisted: boolean("is_hoisted").default(false).notNull(),
  },
  (table) => [
    /**
     * Индекс для быстрого получения всех ролей конкретного сервера.
     */
    index("roles_server_id_idx").on(table.serverId),
  ]
);

/**
 * Тип данных для операции INSERT в таблицу `roles`.
 */
export type NewRole = typeof roles.$inferInsert;

/**
 * Тип данных для операции SELECT из таблицы `roles`.
 */
export type Role = typeof roles.$inferSelect;
