/**
 * Схема таблицы каналов
 *
 * Определяет структуру таблицы `channels` в PostgreSQL через Drizzle ORM.
 * Канал -- конечная единица коммуникации на сервере (текстовый или голосовой).
 *
 * Связи:
 * - server_id -> servers.id (CASCADE: удаление сервера удаляет все каналы)
 * - category_id -> categories.id (SET NULL: удаление категории оставляет канал без группы)
 *
 * @module schema/channels
 */

import {
  pgTable,
  uuid,
  varchar,
  integer,
  index,
} from "drizzle-orm/pg-core";
import { servers } from "./servers";
import { categories } from "./categories";

/**
 * Допустимые типы каналов.
 *
 * - TEXT -- текстовый канал для обмена сообщениями
 * - VOICE -- голосовой канал для аудио/видео связи
 */
export const CHANNEL_TYPES = ["TEXT", "VOICE"] as const;

/**
 * Таблица `channels` -- каналы на сервере.
 *
 * | Поле        | Тип          | Ограничения                        | Описание            |
 * |:----------- |:------------ |:---------------------------------- |:------------------- |
 * | id          | uuid         | PK, default gen_random_uuid()      | Уникальный ID       |
 * | server_id   | uuid         | FK -> servers.id CASCADE, NN       | ID сервера          |
 * | category_id | uuid         | FK -> categories.id SET NULL, Null | ID категории        |
 * | name        | varchar(100) | Not Null                           | Название канала     |
 * | type        | varchar(10)  | Not Null                           | Тип (TEXT/VOICE)    |
 * | position    | integer      | Default 0, Not Null                | Порядковый номер    |
 */
export const channels = pgTable(
  "channels",
  {
    /**
     * Уникальный идентификатор канала.
     */
    id: uuid("id").defaultRandom().primaryKey(),

    /**
     * Идентификатор сервера, которому принадлежит канал.
     * При удалении сервера все его каналы удаляются каскадно.
     */
    serverId: uuid("server_id")
      .references(() => servers.id, { onDelete: "cascade" })
      .notNull(),

    /**
     * Идентификатор категории, в которую входит канал.
     * Nullable: канал может существовать без категории.
     * При удалении категории значение устанавливается в NULL (SET NULL).
     */
    categoryId: uuid("category_id").references(() => categories.id, {
      onDelete: "set null",
    }),

    /**
     * Название канала.
     * Отображается в списке каналов сервера.
     */
    name: varchar("name", { length: 100 }).notNull(),

    /**
     * Тип канала: TEXT (текстовый) или VOICE (голосовой).
     */
    type: varchar("type", { length: 10 }).notNull(),

    /**
     * Порядковый номер для сортировки каналов внутри категории.
     * Каналы с меньшим значением отображаются выше.
     */
    position: integer("position").default(0).notNull(),
  },
  (table) => [
    /**
     * Индекс для быстрого получения всех каналов конкретного сервера.
     */
    index("channels_server_id_idx").on(table.serverId),

    /**
     * Индекс для быстрого получения каналов конкретной категории.
     */
    index("channels_category_id_idx").on(table.categoryId),
  ]
);

/**
 * Тип данных для операции INSERT в таблицу `channels`.
 */
export type NewChannel = typeof channels.$inferInsert;

/**
 * Тип данных для операции SELECT из таблицы `channels`.
 */
export type Channel = typeof channels.$inferSelect;
