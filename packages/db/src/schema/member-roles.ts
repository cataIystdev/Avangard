/**
 * Схема join-таблицы назначений ролей участникам
 *
 * Определяет структуру таблицы `member_roles` в PostgreSQL через Drizzle ORM.
 * Связывает пользователей с ролями на конкретном сервере (many-to-many).
 *
 * Используется Composite Primary Key (user_id, role_id),
 * что гарантирует уникальность пары "пользователь-роль".
 *
 * Связи:
 * - user_id -> users.id
 * - server_id -> servers.id (CASCADE)
 * - role_id -> roles.id (CASCADE)
 *
 * @module schema/member-roles
 */

import {
  pgTable,
  uuid,
  primaryKey,
  index,
} from "drizzle-orm/pg-core";
import { users } from "./users";
import { servers } from "./servers";
import { roles } from "./roles";

/**
 * Таблица `member_roles` -- назначения ролей участникам.
 *
 * | Поле      | Тип  | Ограничения                | Описание     |
 * |:--------- |:---- |:-------------------------- |:------------ |
 * | user_id   | uuid | CPK, FK -> users.id, NN    | Пользователь |
 * | server_id | uuid | FK -> servers.id CASC, NN  | Сервер       |
 * | role_id   | uuid | CPK, FK -> roles.id CASC   | Роль         |
 */
export const memberRoles = pgTable(
  "member_roles",
  {
    /**
     * Идентификатор пользователя.
     * Внешний ключ на таблицу users.
     */
    userId: uuid("user_id")
      .references(() => users.id)
      .notNull(),

    /**
     * Идентификатор сервера.
     * Денормализованное поле для быстрых запросов "все роли юзера на сервере".
     * При удалении сервера все назначения удаляются каскадно.
     */
    serverId: uuid("server_id")
      .references(() => servers.id, { onDelete: "cascade" })
      .notNull(),

    /**
     * Идентификатор роли.
     * При удалении роли все назначения удаляются каскадно.
     */
    roleId: uuid("role_id")
      .references(() => roles.id, { onDelete: "cascade" })
      .notNull(),
  },
  (table) => [
    /**
     * Составной первичный ключ (user_id, role_id).
     * Гарантирует, что одна роль не может быть назначена
     * одному пользователю дважды.
     */
    primaryKey({ columns: [table.userId, table.roleId] }),

    /**
     * Индекс для запроса "все роли пользователя на сервере".
     */
    index("member_roles_user_server_idx").on(table.userId, table.serverId),

    /**
     * Индекс для запроса "все участники с определенной ролью".
     */
    index("member_roles_role_id_idx").on(table.roleId),
  ]
);

/**
 * Тип данных для операции INSERT в таблицу `member_roles`.
 */
export type NewMemberRole = typeof memberRoles.$inferInsert;

/**
 * Тип данных для операции SELECT из таблицы `member_roles`.
 */
export type MemberRole = typeof memberRoles.$inferSelect;
