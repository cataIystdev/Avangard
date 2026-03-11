/**
 * Схема таблицы серверов
 *
 * Определяет структуру таблицы `servers` в PostgreSQL через Drizzle ORM.
 * Сервер -- основная организационная единица мессенджера Avangard,
 * объединяющая пользователей, категории и каналы.
 *
 * Связи:
 * - owner_id -> users.id (владелец сервера)
 * - Обратные: server_members, categories, channels
 *
 * @module schema/servers
 */

import {
  pgTable,
  uuid,
  varchar,
  text,
  timestamp,
  index,
} from "drizzle-orm/pg-core";
import { users } from "./users";

/**
 * Таблица `servers` -- серверы (гильдии) мессенджера Avangard.
 *
 * | Поле       | Тип           | Ограничения                   | Описание             |
 * |:---------- |:------------- |:----------------------------- |:-------------------- |
 * | id         | uuid          | PK, default gen_random_uuid() | Уникальный ID        |
 * | name       | varchar(100)  | Not Null                      | Название сервера     |
 * | owner_id   | uuid          | FK -> users.id, Not Null      | Владелец сервера     |
 * | icon_url   | text          | Nullable                      | Иконка сервера       |
 * | created_at | timestamp     | Default now(), Not Null       | Дата создания        |
 */
export const servers = pgTable(
  "servers",
  {
    /**
     * Уникальный идентификатор сервера.
     * Генерируется автоматически функцией PostgreSQL `gen_random_uuid()`.
     */
    id: uuid("id").defaultRandom().primaryKey(),

    /**
     * Название сервера.
     * Обязательное поле, ограничено 100 символами.
     */
    name: varchar("name", { length: 100 }).notNull(),

    /**
     * Идентификатор владельца сервера.
     * Внешний ключ на таблицу `users`. Владелец имеет полный контроль
     * над сервером, включая удаление и управление ролями.
     */
    ownerId: uuid("owner_id")
      .references(() => users.id)
      .notNull(),

    /**
     * Ссылка на иконку сервера.
     * Может быть null -- в этом случае используется дефолтная иконка.
     */
    iconUrl: text("icon_url"),

    /**
     * Дата и время создания сервера.
     * Устанавливается автоматически при вставке записи.
     */
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    /**
     * Индекс для быстрого поиска серверов по владельцу.
     * Используется при запросах "все серверы пользователя X".
     */
    index("servers_owner_id_idx").on(table.ownerId),
  ]
);

/**
 * Тип данных для операции INSERT в таблицу `servers`.
 */
export type NewServer = typeof servers.$inferInsert;

/**
 * Тип данных для операции SELECT из таблицы `servers`.
 */
export type Server = typeof servers.$inferSelect;
