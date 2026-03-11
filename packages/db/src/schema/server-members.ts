/**
 * Схема таблицы участников серверов
 *
 * Определяет структуру таблицы `server_members` в PostgreSQL через Drizzle ORM.
 * Таблица связывает пользователей с серверами (отношение many-to-many)
 * и хранит роль каждого участника.
 *
 * Используется Composite Primary Key (user_id, server_id),
 * что гарантирует уникальность пары "пользователь-сервер".
 *
 * Связи:
 * - user_id -> users.id
 * - server_id -> servers.id (CASCADE)
 *
 * @module schema/server-members
 */

import {
  pgTable,
  uuid,
  varchar,
  timestamp,
  primaryKey,
  index,
} from "drizzle-orm/pg-core";
import { users } from "./users";
import { servers } from "./servers";

/**
 * Допустимые роли участника сервера.
 *
 * - OWNER -- создатель сервера, полный контроль
 * - ADMIN -- администратор, управление каналами и участниками
 * - MEMBER -- обычный участник, базовые права
 */
export const SERVER_ROLES = ["OWNER", "ADMIN", "MEMBER"] as const;

/**
 * Таблица `server_members` -- участники серверов.
 *
 * | Поле      | Тип          | Ограничения                      | Описание           |
 * |:--------- |:------------ |:-------------------------------- |:------------------ |
 * | user_id   | uuid         | CPK, FK -> users.id              | ID пользователя    |
 * | server_id | uuid         | CPK, FK -> servers.id CASCADE    | ID сервера         |
 * | role      | varchar(20)  | Default 'MEMBER', Not Null       | Роль участника     |
 * | joined_at | timestamp    | Default now(), Not Null          | Дата вступления    |
 */
export const serverMembers = pgTable(
  "server_members",
  {
    /**
     * Идентификатор пользователя.
     * Внешний ключ на таблицу `users`. Часть составного первичного ключа.
     */
    userId: uuid("user_id")
      .references(() => users.id)
      .notNull(),

    /**
     * Идентификатор сервера.
     * Внешний ключ на таблицу `servers` с каскадным удалением:
     * при удалении сервера все записи участников удаляются автоматически.
     */
    serverId: uuid("server_id")
      .references(() => servers.id, { onDelete: "cascade" })
      .notNull(),

    /**
     * Роль участника на сервере.
     * Допустимые значения: OWNER, ADMIN, MEMBER.
     * По умолчанию -- MEMBER.
     */
    role: varchar("role", { length: 20 }).default("MEMBER").notNull(),

    /**
     * Дата и время вступления пользователя на сервер.
     * Устанавливается автоматически при вставке записи.
     */
    joinedAt: timestamp("joined_at").defaultNow().notNull(),
  },
  (table) => [
    /**
     * Составной первичный ключ (user_id, server_id).
     * Гарантирует, что пользователь не может быть добавлен
     * на один и тот же сервер дважды.
     */
    primaryKey({ columns: [table.userId, table.serverId] }),

    /**
     * Индекс для быстрого поиска всех участников конкретного сервера.
     */
    index("server_members_server_id_idx").on(table.serverId),

    /**
     * Индекс для быстрого поиска всех серверов конкретного пользователя.
     */
    index("server_members_user_id_idx").on(table.userId),
  ]
);

/**
 * Тип данных для операции INSERT в таблицу `server_members`.
 */
export type NewServerMember = typeof serverMembers.$inferInsert;

/**
 * Тип данных для операции SELECT из таблицы `server_members`.
 */
export type ServerMember = typeof serverMembers.$inferSelect;
