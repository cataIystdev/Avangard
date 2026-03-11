/**
 * Схема таблицы invite-ссылок серверов
 *
 * Определяет структуру таблицы `server_invites` в PostgreSQL через Drizzle ORM.
 * Каждый invite -- уникальный короткий код, позволяющий новым пользователям
 * вступить на сервер.
 *
 * Поддерживает:
 * - Ограничение по количеству использований (maxUses)
 * - Срок действия (expiresAt)
 * - Каскадное удаление при удалении сервера
 *
 * @module schema/server-invites
 */

import {
  pgTable,
  uuid,
  varchar,
  integer,
  timestamp,
  index,
} from "drizzle-orm/pg-core";
import { servers } from "./servers";
import { users } from "./users";

/**
 * Таблица `server_invites` -- приглашения на серверы.
 *
 * | Поле       | Тип          | Ограничения                      | Описание                  |
 * |:---------- |:------------ |:-------------------------------- |:------------------------- |
 * | id         | uuid PK      | Default gen_random_uuid()        | Уникальный ID             |
 * | code       | varchar(8)   | UNIQUE, NOT NULL                 | Код приглашения (nanoid)  |
 * | server_id  | uuid         | FK → servers.id CASCADE, NOT NULL| Сервер                    |
 * | creator_id | uuid         | FK → users.id, NOT NULL          | Создатель приглашения     |
 * | max_uses   | integer      | NULL = безлимит                  | Макс. использований       |
 * | uses       | integer      | Default 0, NOT NULL              | Текущее кол-во            |
 * | expires_at | timestamp    | NULL = бессрочно                 | Срок действия             |
 * | created_at | timestamp    | Default now(), NOT NULL          | Дата создания             |
 */
export const serverInvites = pgTable(
  "server_invites",
  {
    /** Уникальный идентификатор приглашения */
    id: uuid("id").defaultRandom().primaryKey(),

    /** Короткий уникальный код приглашения (8 символов, nanoid) */
    code: varchar("code", { length: 8 }).unique().notNull(),

    /** Идентификатор сервера. Каскадное удаление при удалении сервера. */
    serverId: uuid("server_id")
      .references(() => servers.id, { onDelete: "cascade" })
      .notNull(),

    /** Идентификатор создателя приглашения */
    creatorId: uuid("creator_id")
      .references(() => users.id)
      .notNull(),

    /** Максимальное количество использований (null = без ограничений) */
    maxUses: integer("max_uses"),

    /** Текущее количество использований */
    uses: integer("uses").default(0).notNull(),

    /** Срок действия приглашения (null = бессрочно) */
    expiresAt: timestamp("expires_at"),

    /** Дата создания */
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    /** Индекс по коду для быстрого поиска по invite-ссылке */
    index("server_invites_code_idx").on(table.code),

    /** Индекс по серверу для получения всех invite сервера */
    index("server_invites_server_id_idx").on(table.serverId),
  ]
);

/** Тип для INSERT в таблицу server_invites */
export type NewServerInvite = typeof serverInvites.$inferInsert;

/** Тип для SELECT из таблицы server_invites */
export type ServerInvite = typeof serverInvites.$inferSelect;
