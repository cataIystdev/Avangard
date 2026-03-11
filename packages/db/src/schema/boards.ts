/**
 * Схема таблицы Kanban-досок
 *
 * Определяет структуру таблицы `boards` в PostgreSQL через Drizzle ORM.
 * Доска привязана к серверу и содержит набор колонок с карточками.
 *
 * Связи:
 * - server_id -> servers.id (CASCADE: удаление сервера удаляет все доски)
 *
 * @module schema/boards
 */

import {
  pgTable,
  uuid,
  varchar,
  timestamp,
  index,
} from "drizzle-orm/pg-core";
import { servers } from "./servers";

/**
 * Таблица `boards` -- Kanban-доски на серверах.
 *
 * | Поле       | Тип          | Ограничения                   | Описание           |
 * |:---------- |:------------ |:----------------------------- |:------------------ |
 * | id         | uuid         | PK, default gen_random_uuid() | Уникальный ID      |
 * | server_id  | uuid         | FK -> servers.id CASCADE, NN  | ID сервера         |
 * | name       | varchar(100) | Not Null                      | Название доски     |
 * | created_at | timestamp    | Default now(), Not Null       | Дата создания      |
 */
export const boards = pgTable(
  "boards",
  {
    /**
     * Уникальный идентификатор доски.
     */
    id: uuid("id").defaultRandom().primaryKey(),

    /**
     * Идентификатор сервера, которому принадлежит доска.
     * При удалении сервера все его доски удаляются каскадно.
     */
    serverId: uuid("server_id")
      .references(() => servers.id, { onDelete: "cascade" })
      .notNull(),

    /**
     * Название доски.
     * Отображается в списке досок сервера.
     */
    name: varchar("name", { length: 100 }).notNull(),

    /**
     * Дата и время создания доски.
     */
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    /**
     * Индекс для быстрого получения всех досок конкретного сервера.
     */
    index("boards_server_id_idx").on(table.serverId),
  ]
);

/**
 * Тип данных для операции INSERT в таблицу `boards`.
 */
export type NewBoard = typeof boards.$inferInsert;

/**
 * Тип данных для операции SELECT из таблицы `boards`.
 */
export type Board = typeof boards.$inferSelect;
